import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { OAuth2Client } from 'google-auth-library';
import { EmailService } from '../email/email.service';
import { PrismaService } from '../prisma/prisma.service';
import { deleteStoredUploads } from '../uploads/upload-storage';
import { deleteUserAccount } from './account-deletion';
import {
  appleClientIds,
  appleKeyConfig,
  exchangeAppleCode,
  revokeAppleToken,
  verifyAppleIdentityToken,
  type AppleProfile,
} from './apple-auth';
import { LoginDto } from './dto/login.dto';
import { AppleAuthDto } from './dto/apple-auth.dto';
import { GoogleAuthDto } from './dto/google-auth.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload } from './jwt.strategy';

const ACCESS_TTL = '15m';
const REFRESH_TTL = '7d';
const RESET_TTL = '1h';
const VERIFY_TTL = '24h';

/** Акаунт без пароля (створено через Google): bcrypt.compare з '' завжди false. */
const NO_PASSWORD = '';

function googleClientIds() {
  return (process.env.GOOGLE_CLIENT_IDS ?? process.env.GOOGLE_CLIENT_ID ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly email: EmailService,
  ) {}

  async checkEmail(emailRaw: string) {
    const email = emailRaw.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    return { available: !existing, email };
  }

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Користувач з таким email вже існує');
    }

    const role = this.resolveRegisterRole(dto.role);
    const password = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email,
        name: dto.name.trim(),
        password,
        role,
        // Підтвердження пошти немає (рішення 2026-12-11): акаунт одразу активний.
        emailVerifiedAt: new Date(),
      },
    });
    await this.touchActivityDay(user.id);
    void this.sendWelcomeEmail(user.email, user.name);

    return {
      ...(await this.issueTokens(user)),
      // Клієнти (веб, апка) ще читають це поле — завжди false.
      verificationRequired: false,
    };
  }

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException('Невірний email або пароль');
    }

    if (user.password === NO_PASSWORD) {
      throw new UnauthorizedException(
        'Цей акаунт створено через Google — увійдіть через Google',
      );
    }
    const ok = await bcrypt.compare(dto.password, user.password);
    if (!ok) {
      throw new UnauthorizedException('Невірний email або пароль');
    }

    if (user.blocked) {
      throw new UnauthorizedException('Акаунт заблоковано');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });
    await this.touchActivityDay(user.id);

    return this.issueTokens(user);
  }

  /**
   * Вхід / реєстрація через Google. Шукаємо за google_id, далі за підтвердженою
   * поштою (привʼязуємо Google до наявного акаунта), інакше створюємо новий.
   * `created` — новий акаунт (клієнт веде в онбординг).
   */
  async google(dto: GoogleAuthDto) {
    const profile = await this.verifyGoogle(dto);
    return this.socialSignIn({
      provider: 'googleId',
      sub: profile.sub,
      email: profile.email.trim().toLowerCase(),
      name: dto.name?.trim() || profile.name?.trim(),
    });
  }

  /**
   * Sign in with Apple (апка, iOS). Пошта може бути прихованою адресою
   * `@privaterelay.appleid.com` — тоді це просто окремий акаунт. Якщо налаштовано
   * ключ .p8, міняємо authorization code на refresh token (для відкликання).
   */
  async apple(dto: AppleAuthDto) {
    const audiences = appleClientIds();
    if (!audiences.length) {
      throw new BadRequestException('Вхід через Apple не налаштовано');
    }
    let profile: AppleProfile;
    try {
      profile = await verifyAppleIdentityToken(
        this.jwt,
        dto.identityToken,
        audiences,
      );
    } catch {
      throw new UnauthorizedException(
        'Не вдалось увійти через Apple. Спробуйте ще раз',
      );
    }

    let refreshToken: string | null = null;
    const keyConfig = appleKeyConfig();
    if (keyConfig && dto.authorizationCode) {
      refreshToken = await exchangeAppleCode(
        this.jwt,
        keyConfig,
        audiences[0],
        dto.authorizationCode,
      ).catch(() => null);
    }

    return this.socialSignIn({
      provider: 'appleId',
      sub: profile.sub,
      email: profile.email,
      name: dto.name?.trim(),
      extra: refreshToken ? { appleRefreshToken: refreshToken } : undefined,
    });
  }

  /**
   * Спільне для Google і Apple: шукаємо за id провайдера, далі за поштою (привʼязуємо
   * до наявного акаунта), інакше створюємо акаунт без пароля. `created` — новий акаунт.
   */
  private async socialSignIn(input: {
    provider: 'googleId' | 'appleId';
    sub: string;
    email: string | null;
    name?: string;
    extra?: { appleRefreshToken?: string };
  }) {
    const { provider, sub, email } = input;
    let user =
      (await this.prisma.user.findFirst({ where: { [provider]: sub } })) ??
      (email ? await this.prisma.user.findUnique({ where: { email } }) : null);
    let created = false;

    if (user) {
      if (user.blocked) {
        throw new UnauthorizedException('Акаунт заблоковано');
      }
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          [provider]: sub,
          ...input.extra,
          lastLoginAt: new Date(),
          emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
        },
      });
    } else {
      if (!email) {
        throw new UnauthorizedException(
          'Не отримали пошту від Apple. Спробуйте ще раз',
        );
      }
      const name = input.name || email.split('@')[0];
      user = await this.prisma.user.create({
        data: {
          email,
          name: name.slice(0, 200),
          password: NO_PASSWORD,
          [provider]: sub,
          ...input.extra,
          role: Role.COUPLE,
          emailVerifiedAt: new Date(),
          lastLoginAt: new Date(),
        },
      });
      created = true;
      void this.sendWelcomeEmail(user.email, user.name);
    }

    await this.touchActivityDay(user.id);
    return { ...(await this.issueTokens(user)), created };
  }

  private async verifyGoogle(dto: GoogleAuthDto) {
    const clientIds = googleClientIds();
    const clientId = clientIds[0];
    if (!clientId) {
      throw new BadRequestException('Вхід через Google не налаштовано');
    }
    const invalid = new UnauthorizedException(
      'Не вдалось увійти через Google. Спробуйте ще раз',
    );

    let idToken = dto.idToken;
    if (!idToken && dto.code) {
      const secret = process.env.GOOGLE_CLIENT_SECRET;
      if (!secret) {
        throw new BadRequestException('Вхід через Google не налаштовано');
      }
      // redirect_uri 'postmessage' — код із popup Google Identity Services.
      const client = new OAuth2Client(clientId, secret, 'postmessage');
      try {
        const { tokens } = await client.getToken(dto.code);
        idToken = tokens.id_token ?? undefined;
      } catch {
        throw invalid;
      }
    }
    if (!idToken) {
      throw new BadRequestException('Потрібен code або idToken');
    }

    try {
      const ticket = await new OAuth2Client(clientId).verifyIdToken({
        idToken,
        audience: clientIds,
      });
      const payload = ticket.getPayload();
      if (!payload?.sub || !payload.email || payload.email_verified === false) {
        throw invalid;
      }
      return { sub: payload.sub, email: payload.email, name: payload.name };
    } catch {
      throw invalid;
    }
  }

  async verifyEmail(token: string) {
    const invalid = new BadRequestException(
      'Посилання недійсне або застаріло. Запроси нове',
    );
    let payload: { sub?: string; purpose?: string };
    try {
      payload = await this.jwt.verifyAsync(token, {
        secret: this.verifySecret,
      });
    } catch {
      throw invalid;
    }
    if (!payload.sub || payload.purpose !== 'verify') throw invalid;

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (!user) throw invalid;

    if (!user.emailVerifiedAt) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { emailVerifiedAt: new Date() },
      });
    }
    return { ok: true };
  }

  /** Завжди відповідає ok — не розкриваємо, чи є такий email. */
  async resendVerification(emailRaw: string) {
    const email = emailRaw.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user && !user.blocked && !user.emailVerifiedAt) {
      await this.sendVerificationEmail(user);
    }
    return { ok: true };
  }

  private get verifySecret() {
    return `${process.env.JWT_SECRET ?? 'dev-jwt-secret-change-me'}:verify-email`;
  }

  private async sendVerificationEmail(user: {
    id: string;
    email: string;
    name: string;
  }) {
    const token = await this.jwt.signAsync(
      { sub: user.id, purpose: 'verify' },
      { secret: this.verifySecret, expiresIn: VERIFY_TTL },
    );
    const rendered = this.email.renderSimple({
      title: 'Підтвердьте електронну пошту',
      body: 'Натисніть кнопку, щоб підтвердити email і завершити реєстрацію у fata.studio. Посилання діє 24 години.',
      ctaLabel: 'Підтвердити email',
      ctaUrl: `${this.email.webUrl}/verify-email?flow=register&email=${encodeURIComponent(user.email)}&token=${encodeURIComponent(token)}`,
    });
    await this.email.send({
      to: user.email,
      subject: 'Підтвердіть email — fata.studio',
      text: rendered.text,
      html: rendered.html,
    });
  }

  /** Завжди відповідає ok — не розкриваємо, чи є такий email. */
  async forgotPassword(emailRaw: string) {
    const email = emailRaw.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user && !user.blocked) {
      // Секрет залежить від поточного хешу пароля — після зміни токен недійсний.
      const token = await this.jwt.signAsync(
        { sub: user.id, purpose: 'reset' },
        { secret: this.resetSecret(user.password), expiresIn: RESET_TTL },
      );
      const rendered = this.email.renderSimple({
        title: 'Відновлення пароля',
        body: 'Ми отримали запит на зміну пароля. Посилання діє 1 годину. Якщо це були не ви — просто проігноруйте цей лист.',
        ctaLabel: 'Створити новий пароль',
        ctaUrl: `${this.email.webUrl}/reset-password?token=${encodeURIComponent(token)}`,
      });
      await this.email.send({
        to: user.email,
        subject: 'Відновлення пароля — fata.studio',
        text: rendered.text,
        html: rendered.html,
      });
    }
    return { ok: true };
  }

  async resetPassword(token: string, password: string) {
    const invalid = new BadRequestException(
      'Посилання недійсне або застаріло. Запросіть нове',
    );
    const decoded = this.jwt.decode(token) as {
      sub?: string;
      purpose?: string;
    } | null;
    if (!decoded?.sub || decoded.purpose !== 'reset') throw invalid;

    const user = await this.prisma.user.findUnique({
      where: { id: decoded.sub },
    });
    if (!user) throw invalid;

    try {
      await this.jwt.verifyAsync(token, {
        secret: this.resetSecret(user.password),
      });
    } catch {
      throw invalid;
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        password: await bcrypt.hash(password, 10),
        refreshTokenHash: null,
      },
    });
    return { ok: true };
  }

  private resetSecret(passwordHash: string) {
    return `${process.env.JWT_SECRET ?? 'dev-jwt-secret-change-me'}:reset:${passwordHash}`;
  }

  private async sendWelcomeEmail(to: string, name: string) {
    const rendered = this.email.renderSimple({
      title: `Вітаємо, ${name}!`,
      body: 'Акаунт у fata.studio створено. Плануйте весілля: чекліст, гості, бюджет, розсадка та сайт — усе в одному кабінеті.',
      ctaLabel: 'Відкрити кабінет',
      ctaUrl: `${this.email.webUrl}/dashboard`,
    });
    await this.email
      .send({
        to,
        subject: 'Вітаємо у fata.studio',
        text: rendered.text,
        html: rendered.html,
      })
      .catch(() => undefined);
  }

  private async touchActivityDay(userId: string) {
    try {
      await this.prisma.$executeRaw`
        INSERT INTO user_activity_days (user_id, day)
        VALUES (${userId}, CURRENT_DATE)
        ON CONFLICT DO NOTHING
      `;
    } catch {
      // Table may be missing until ensure-schema runs; never block auth.
    }
  }

  async refresh(refreshToken: string) {
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.refreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Refresh token недійсний');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (!user?.refreshTokenHash) {
      throw new UnauthorizedException('Сесію завершено');
    }

    const match = await bcrypt.compare(refreshToken, user.refreshTokenHash);
    if (!match) {
      throw new UnauthorizedException('Refresh token недійсний');
    }

    await this.touchActivityDay(user.id);
    return this.issueTokens(user);
  }

  async logout(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: null },
    });
    return { ok: true };
  }

  async deleteAccount(userId: string, password?: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException();
    }

    // Без пароля (Google) — достатньо чинної сесії.
    if (user.password !== NO_PASSWORD) {
      const ok = await bcrypt.compare(password ?? '', user.password);
      if (!ok) {
        throw new BadRequestException('Невірний пароль');
      }
    }

    // Apple вимагає відкликати доступ апки до Apple ID при видаленні акаунта.
    const keyConfig = appleKeyConfig();
    const appleClientId = appleClientIds()[0];
    if (user.appleRefreshToken && keyConfig && appleClientId) {
      await revokeAppleToken(
        this.jwt,
        keyConfig,
        appleClientId,
        user.appleRefreshToken,
      ).catch(() => false);
    }

    const result = await deleteUserAccount(this.prisma, userId);
    // Файли — після коміту: якщо сховище недоступне, акаунт однаково видалено.
    if (result.uploadUrls.length) {
      void deleteStoredUploads(result.uploadUrls).catch(() => undefined);
    }
    return { ok: true, weddingTransferred: Boolean(result.transferredTo) };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        password: true,
      },
    });
    if (!user) {
      throw new UnauthorizedException();
    }
    const { password, ...rest } = user;
    return {
      ...rest,
      /** false — акаунт з Google без пароля (пароль задається без поточного). */
      hasPassword: password !== NO_PASSWORD,
      gender: await this.readGender(userId),
    };
  }

  async updateMe(userId: string, patch: { gender?: 'female' | 'male' | null }) {
    if (patch.gender !== undefined) {
      await this.prisma.$executeRaw`
        UPDATE users SET gender = ${patch.gender} WHERE id = ${userId}
      `;
    }
    return this.me(userId);
  }

  /** gender — raw SQL (вендорений Prisma client може відставати від схеми). */
  private async readGender(userId: string): Promise<'female' | 'male' | null> {
    try {
      const rows = await this.prisma.$queryRaw<Array<{ gender: string | null }>>`
        SELECT gender FROM users WHERE id = ${userId}
      `;
      const g = rows[0]?.gender;
      return g === 'female' || g === 'male' ? g : null;
    } catch {
      return null;
    }
  }

  async changePassword(
    userId: string,
    currentPassword: string | undefined,
    newPassword: string,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException();
    }

    // Акаунт з Google без пароля: перший пароль задається без поточного.
    if (user.password !== NO_PASSWORD) {
      const ok = await bcrypt.compare(currentPassword ?? '', user.password);
      if (!ok) {
        throw new BadRequestException('Невірний поточний пароль');
      }
    }

    if (currentPassword === newPassword) {
      throw new BadRequestException(
        'Новий пароль має відрізнятися від поточного',
      );
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        password: await bcrypt.hash(newPassword, 10),
      },
    });

    // Перевипускаємо токени — інші сесії з старим refresh відваляться
    return this.issueTokens(user);
  }

  private resolveRegisterRole(role?: Role): Role {
    if (!role || role === Role.GUEST || role === Role.COUPLE) {
      return Role.COUPLE;
    }
    throw new BadRequestException('Невірна роль');
  }

  private get refreshSecret() {
    return (
      process.env.JWT_REFRESH_SECRET ??
      process.env.JWT_SECRET ??
      'dev-jwt-refresh-secret'
    );
  }

  private async issueTokens(user: {
    id: string;
    email: string;
    name: string;
    role: Role;
  }) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, {
        secret: process.env.JWT_SECRET ?? 'dev-jwt-secret-change-me',
        expiresIn: ACCESS_TTL,
      }),
      this.jwt.signAsync(payload, {
        secret: this.refreshSecret,
        expiresIn: REFRESH_TTL,
      }),
    ]);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash: await bcrypt.hash(refreshToken, 10) },
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }
}
