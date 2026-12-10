import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { slugify } from '../common/slug';
import { DATE_TBD_LABEL, readDateUndecided } from '../common/wedding-date';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { requireWeddingForUser } from '../weddings/wedding-access';
import { UpsertWeddingWebsiteDto } from './dto/website.dto';

export type WebsiteScheduleItem = {
  time: string;
  title: string;
  detail: string;
};

export type WebsiteQaItem = {
  question: string;
  answer: string;
};

export type WebsiteTravelItem = {
  title: string;
  detail: string;
};

export type WebsiteRegistryItem = {
  title: string;
  url: string;
  detail: string;
};

export type WebsiteSections = {
  story: boolean;
  schedule: boolean;
  dressCode: boolean;
  gallery: boolean;
  qa: boolean;
  travel: boolean;
  registry: boolean;
  rsvp: boolean;
};

export type WebsiteContent = {
  headline: string;
  subheadline: string;
  dateLabel: string;
  cityLabel: string;
  dateFormat: 'uk' | 'en';
  accentColor: string;
  heroImageUrl: string;
  coupleImageUrl: string;
  storyTitle: string;
  storyBody: string;
  storyImageUrl: string;
  brideImageUrl: string;
  scheduleTitle: string;
  scheduleItems: WebsiteScheduleItem[];
  dressCodeTitle: string;
  dressCodeBody: string;
  galleryTitle: string;
  galleryImages: string[];
  qaTitle: string;
  qaItems: WebsiteQaItem[];
  travelTitle: string;
  travelBody: string;
  travelItems: WebsiteTravelItem[];
  registryTitle: string;
  registryBody: string;
  registryItems: WebsiteRegistryItem[];
  rsvpTitle: string;
  rsvpBody: string;
  rsvpUrl: string;
  rsvpDeadline: string;
  footerNote: string;
  sections: WebsiteSections;
  introEnabled: boolean;
  introTitle: string;
  musicUrl: string;
  timerEnabled: boolean;
  shareDescription: string;
  groomBio: string;
  proposalBody: string;
  /** «Кастомний дизайн»: пара обрала його замість теми й/або лишила заявку (ISO-дата або ""). */
  customDesign: WebsiteCustomDesign;
};

export type WebsiteCustomDesign = { chosen: boolean; requestedAt: string };

/** Шаблонні тексти, якими раніше заповнювали новий сайт. Тепер поля порожні з підказкою «Наприклад: …»,
 *  а старі збережені шаблони прибираємо при читанні, щоб гості не бачили їх на сайті. */
const LEGACY_TEMPLATE_TEXTS = new Set([
  'Запрошуємо розділити наш день',
  'Коротко розкажіть, як усе почалось — кілька теплих речень буде достатньо.',
  'Елегантний / cocktail. Відтінки зелені та крему вітаються.',
  'Буде няня та ігрова зона.',
  'Додаткові деталі для гостей.',
  'Телефон координатора: +380…',
  'Якщо хочете зробити подарунок — ось кілька ідей.',
  'Будь ласка, підтвердіть участь до 1 червня.',
  'Місце церемонії',
  'Локація святкування',
]);

/** Пункт «Інше» на сайті — перший qaItem; його заголовок у редакторі не змінюється. */
const OTHER_TITLE = 'Інше';

function userText(value: unknown, fallback: string) {
  const text = String(value ?? fallback);
  return LEGACY_TEMPLATE_TEXTS.has(text.trim()) ? '' : text;
}

function asCustomDesign(value: unknown): WebsiteCustomDesign {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { chosen: false, requestedAt: '' };
  }
  const raw = value as Record<string, unknown>;
  return {
    chosen: raw.chosen === true,
    requestedAt: typeof raw.requestedAt === 'string' ? raw.requestedAt : '',
  };
}

const TEMPLATE_IDS = new Set([
  'classic',
  'classic-white',
  'navy-gold',
  'dark-botanical',
  'botanical',
  'gentle',
  'fashion',
]);

const TEMPLATES_LIST = [
  {
    id: 'classic-white',
    name: 'Classic White',
    description: 'Типографіка + білий мінімалізм',
  },
  {
    id: 'navy-gold',
    name: 'Navy & Gold',
    description: 'Photo hero, navy і золото',
  },
  {
    id: 'dark-botanical',
    name: 'Dark Botanical',
    description: 'Чорний frame з флоральним декором',
  },
  {
    id: 'botanical',
    name: 'Ботанічний',
    description: 'Органічні лінії листя, арки та мінімалізм',
  },
  {
    id: 'gentle',
    name: 'Ніжний',
    description: "М'які тони та рукописні акценти",
  },
  {
    id: 'fashion',
    name: 'Фешенабельний',
    description: 'Редакційний дизайн у червоному кольорі',
  },
];

const DEFAULT_SECTIONS: WebsiteSections = {
  story: true,
  schedule: true,
  dressCode: true,
  gallery: false,
  qa: false,
  travel: false,
  registry: false,
  rsvp: true,
};

function formatDate(date: Date, format: 'uk' | 'en') {
  if (format === 'en') {
    return new Intl.DateTimeFormat('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
      .format(date)
      .toUpperCase();
  }
  return new Intl.DateTimeFormat('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

function defaultContent(wedding: {
  partnerOneName: string;
  partnerTwoName: string;
  date: Date;
  dateUndecided: boolean;
  city: string;
}): WebsiteContent {
  const one = wedding.partnerOneName.trim() || 'Наречена';
  const two = wedding.partnerTwoName.trim() || 'Наречений';
  return {
    headline: `${one} і ${two}`,
    subheadline: '',
    dateFormat: 'uk',
    dateLabel: wedding.dateUndecided
      ? DATE_TBD_LABEL
      : formatDate(wedding.date, 'uk'),
    cityLabel: wedding.city.trim() || 'Місто уточнюється',
    accentColor: '',
    heroImageUrl: '',
    coupleImageUrl: '',
    storyTitle: 'Наша історія',
    storyBody: '',
    storyImageUrl: '',
    brideImageUrl: '',
    scheduleTitle: 'Деталі нашого свята',
    scheduleItems: [
      { time: '15:00', title: 'Церемонія', detail: '' },
      { time: '17:00', title: 'Банкет', detail: '' },
    ],
    dressCodeTitle: 'Дрес-код',
    dressCodeBody: '',
    galleryTitle: '',
    galleryImages: [],
    qaTitle: 'Q + A',
    qaItems: [
      { question: OTHER_TITLE, answer: '' },
    ],
    travelTitle: 'Контакти організаторів',
    travelBody: '',
    travelItems: [
      { title: 'Готель', detail: 'Назва готелю / адреса' },
      { title: 'Парковка', detail: 'Де зручно залишити авто' },
    ],
    registryTitle: 'Побажання щодо подарунків',
    registryBody: '',
    registryItems: [{ title: 'Наша банка мрій', url: '', detail: '' }],
    rsvpTitle: 'Підтвердіть свою присутність',
    rsvpBody: '',
    rsvpUrl: '',
    rsvpDeadline: '',
    footerNote: 'З любовʼю, ми',
    sections: { ...DEFAULT_SECTIONS },
    introEnabled: false,
    introTitle: 'Відкрити запрошення',
    musicUrl: '',
    timerEnabled: true,
    shareDescription: '',
    groomBio: '',
    proposalBody: '',
    customDesign: { chosen: false, requestedAt: '' },
  };
}

function asStringArray(value: unknown, fallback: string[]) {
  if (!Array.isArray(value)) return fallback;
  return value.map((item) => String(item ?? '')).filter(Boolean);
}

/** Old shipped defaults → current template labels. */
const TITLE_ALIASES: Record<string, string> = {
  Registry: 'Побажання щодо подарунків',
  'Що дарувати': 'Побажання щодо подарунків',
  'Як дістатися': 'Контакти організаторів',
  'Будеш з нами?': 'Підтвердіть свою присутність',
  'Коли треба дати відповідь': 'Підтвердіть свою присутність',
  'Програма дня': 'Деталі нашого свята',
  'День нашого весілля': 'Деталі нашого свята',
  'Чи можна з дітьми?': OTHER_TITLE,
  Квіти: OTHER_TITLE,
  Інша: OTHER_TITLE,
};

function canonicalTitle(value: unknown, fallback: string) {
  const raw = String(value ?? '').trim();
  if (!raw) return fallback;
  return TITLE_ALIASES[raw] ?? raw;
}

function asSections(value: unknown, fallback: WebsiteSections): WebsiteSections {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ...fallback };
  }
  const raw = value as Record<string, unknown>;
  return {
    story: Boolean(raw.story ?? fallback.story),
    schedule: Boolean(raw.schedule ?? fallback.schedule),
    dressCode: Boolean(raw.dressCode ?? fallback.dressCode),
    gallery: Boolean(raw.gallery ?? fallback.gallery),
    qa: Boolean(raw.qa ?? fallback.qa),
    travel: Boolean(raw.travel ?? fallback.travel),
    registry: Boolean(raw.registry ?? fallback.registry),
    rsvp: Boolean(raw.rsvp ?? fallback.rsvp),
  };
}

function asContent(value: unknown, fallback: WebsiteContent): WebsiteContent {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return fallback;
  }
  const raw = value as Record<string, unknown>;
  const scheduleItems = Array.isArray(raw.scheduleItems)
    ? raw.scheduleItems
        .filter((item): item is Record<string, unknown> =>
          Boolean(item && typeof item === 'object'),
        )
        .map((item) => ({
          time: String(item.time ?? ''),
          title: String(item.title ?? ''),
          detail: userText(item.detail, ''),
        }))
    : fallback.scheduleItems;

  const qaItems = Array.isArray(raw.qaItems)
    ? raw.qaItems
        .filter((item): item is Record<string, unknown> =>
          Boolean(item && typeof item === 'object'),
        )
        .map((item) => ({
          question: canonicalTitle(item.question, OTHER_TITLE),
          answer: userText(item.answer, ''),
        }))
    : fallback.qaItems;

  const travelItems = Array.isArray(raw.travelItems)
    ? raw.travelItems
        .filter((item): item is Record<string, unknown> =>
          Boolean(item && typeof item === 'object'),
        )
        .map((item) => ({
          title: String(item.title ?? ''),
          detail: String(item.detail ?? ''),
        }))
    : fallback.travelItems;

  const registryItems = Array.isArray(raw.registryItems)
    ? raw.registryItems
        .filter((item): item is Record<string, unknown> =>
          Boolean(item && typeof item === 'object'),
        )
        .map((item) => ({
          title: String(item.title ?? ''),
          url: String(item.url ?? ''),
          detail: String(item.detail ?? ''),
        }))
    : fallback.registryItems;

  const dateFormat = raw.dateFormat === 'en' ? 'en' : 'uk';
  const galleryTitleRaw = userText(raw.galleryTitle, fallback.galleryTitle);
  const galleryTitle = galleryTitleRaw === 'Фото' ? '' : galleryTitleRaw;

  return {
    headline: String(raw.headline ?? fallback.headline),
    subheadline: userText(raw.subheadline, fallback.subheadline),
    dateFormat,
    // Збережений «Дату ще уточнимо» не тримаємо: щойно дату оберуть, покажемо її.
    dateLabel: String(
      raw.dateLabel === DATE_TBD_LABEL
        ? fallback.dateLabel
        : (raw.dateLabel ?? fallback.dateLabel),
    ),
    cityLabel: String(raw.cityLabel ?? fallback.cityLabel),
    accentColor: String(raw.accentColor ?? fallback.accentColor ?? ''),
    heroImageUrl: String(raw.heroImageUrl ?? fallback.heroImageUrl ?? ''),
    coupleImageUrl: String(raw.coupleImageUrl ?? fallback.coupleImageUrl ?? ''),
    storyTitle: String(raw.storyTitle ?? fallback.storyTitle),
    storyBody: userText(raw.storyBody, fallback.storyBody),
    storyImageUrl: String(raw.storyImageUrl ?? fallback.storyImageUrl ?? ''),
    brideImageUrl: String(raw.brideImageUrl ?? fallback.brideImageUrl ?? ''),
    scheduleTitle: canonicalTitle(
      raw.scheduleTitle ?? fallback.scheduleTitle,
      'Деталі нашого свята',
    ),
    scheduleItems,
    dressCodeTitle: canonicalTitle(
      raw.dressCodeTitle ?? fallback.dressCodeTitle,
      'Дрес-код',
    ),
    dressCodeBody: userText(raw.dressCodeBody, fallback.dressCodeBody),
    galleryTitle,
    galleryImages: asStringArray(raw.galleryImages, fallback.galleryImages),
    qaTitle: String(raw.qaTitle ?? fallback.qaTitle),
    qaItems: qaItems.length ? qaItems : fallback.qaItems,
    travelTitle: canonicalTitle(
      raw.travelTitle ?? fallback.travelTitle,
      'Контакти організаторів',
    ),
    travelBody: userText(raw.travelBody, fallback.travelBody),
    travelItems: travelItems.length ? travelItems : fallback.travelItems,
    registryTitle: canonicalTitle(
      raw.registryTitle ?? fallback.registryTitle,
      'Побажання щодо подарунків',
    ),
    registryBody: userText(raw.registryBody, fallback.registryBody),
    registryItems: registryItems.length
      ? registryItems
      : fallback.registryItems,
    rsvpTitle: canonicalTitle(
      raw.rsvpTitle ?? fallback.rsvpTitle,
      'Підтвердіть свою присутність',
    ),
    rsvpBody: userText(raw.rsvpBody, fallback.rsvpBody),
    rsvpUrl: String(raw.rsvpUrl ?? fallback.rsvpUrl ?? ''),
    rsvpDeadline: String(raw.rsvpDeadline ?? fallback.rsvpDeadline ?? ''),
    footerNote: String(raw.footerNote ?? fallback.footerNote),
    sections: asSections(raw.sections, fallback.sections),
    introEnabled: Boolean(raw.introEnabled ?? fallback.introEnabled),
    introTitle: String(raw.introTitle ?? fallback.introTitle),
    musicUrl: String(raw.musicUrl ?? fallback.musicUrl ?? ''),
    timerEnabled: Boolean(raw.timerEnabled ?? fallback.timerEnabled),
    shareDescription: String(
      raw.shareDescription ?? fallback.shareDescription ?? '',
    ),
    groomBio: String(raw.groomBio ?? fallback.groomBio ?? ''),
    proposalBody: String(raw.proposalBody ?? fallback.proposalBody ?? ''),
    customDesign: asCustomDesign(raw.customDesign),
  };
}

function serialize(
  site: {
    id: string;
    slug: string;
    templateId: string;
    published: boolean;
    publishedAt?: Date | null;
    content: Prisma.JsonValue;
    updatedAt: Date;
  },
  wedding: {
    partnerOneName: string;
    partnerTwoName: string;
    date: Date;
    dateUndecided: boolean;
    city: string;
  },
) {
  const fallback = defaultContent(wedding);
  return {
    id: site.id,
    slug: site.slug,
    templateId: site.templateId,
    published: site.published,
    publishedAt: site.publishedAt ?? null,
    content: asContent(site.content, fallback),
    updatedAt: site.updatedAt,
    publicPath: `/w/${site.slug}`,
    wedding: {
      partnerOneName: wedding.partnerOneName,
      partnerTwoName: wedding.partnerTwoName,
      date: wedding.date,
      dateUndecided: wedding.dateUndecided,
      city: wedding.city,
    },
  };
}

@Injectable()
export class WebsiteService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  private async withDateFlag<T extends { id: string }>(wedding: T) {
    return {
      ...wedding,
      dateUndecided: await readDateUndecided(this.prisma, wedding.id),
    };
  }

  private async getPublishedAt(siteId: string): Promise<Date | null> {
    try {
      const rows = await this.prisma.$queryRaw<
        Array<{ published_at: Date | null }>
      >`SELECT published_at FROM wedding_websites WHERE id = ${siteId}`;
      return rows[0]?.published_at ?? null;
    } catch {
      return null;
    }
  }

  private async touchPublishedAt(siteId: string, force = false) {
    try {
      if (force) {
        await this.prisma.$executeRaw`
          UPDATE wedding_websites
          SET published_at = COALESCE(published_at, NOW())
          WHERE id = ${siteId}
        `;
      } else {
        await this.prisma.$executeRaw`
          UPDATE wedding_websites
          SET published_at = NOW()
          WHERE id = ${siteId} AND published_at IS NULL
        `;
      }
    } catch {
      // Column may be missing until ensure-schema runs.
    }
  }

  async getMine(userId: string) {
    const access = await requireWeddingForUser(this.prisma, userId);
    const wedding = await this.withDateFlag(access.wedding);
    const site = await this.prisma.weddingWebsite.findUnique({
      where: { weddingId: wedding.id },
    });
    if (!site) {
      return {
        site: null,
        suggestedSlug: this.suggestSlug(wedding),
        defaults: defaultContent(wedding),
        templates: TEMPLATES_LIST,
      };
    }
    const publishedAt = await this.getPublishedAt(site.id);
    if (site.published && !publishedAt) {
      await this.touchPublishedAt(site.id);
    }
    return {
      site: serialize(
        {
          ...site,
          publishedAt: publishedAt ?? (site.published ? new Date() : null),
        },
        wedding,
      ),
      suggestedSlug: site.slug,
      defaults: defaultContent(wedding),
      templates: TEMPLATES_LIST,
    };
  }

  async upsertMine(userId: string, dto: UpsertWeddingWebsiteDto) {
    const access = await requireWeddingForUser(this.prisma, userId);
    const wedding = await this.withDateFlag(access.wedding);
    const existing = await this.prisma.weddingWebsite.findUnique({
      where: { weddingId: wedding.id },
    });

    const templateId = dto.templateId ?? existing?.templateId ?? 'classic-white';
    if (!TEMPLATE_IDS.has(templateId)) {
      throw new BadRequestException('Невідомий темплейт');
    }

    const fallback = defaultContent(wedding);
    const content = asContent(
      dto.content ?? existing?.content ?? fallback,
      fallback,
    );

    let slug = (dto.slug ?? existing?.slug ?? this.suggestSlug(wedding))
      .trim()
      .toLowerCase();
    slug = slugify(slug);
    if (slug.length < 2) {
      throw new BadRequestException('Slug занадто короткий');
    }

    const clash = await this.prisma.weddingWebsite.findFirst({
      where: {
        slug,
        ...(existing ? { NOT: { id: existing.id } } : {}),
      },
    });
    if (clash) {
      throw new ConflictException('Цей адрес уже зайнятий');
    }

    const wasPublished = existing?.published ?? false;
    const published = dto.published ?? wasPublished;
    const existingPublishedAt = existing
      ? await this.getPublishedAt(existing.id)
      : null;
    const becomingUnpublished = !published && wasPublished;

    const site = existing
      ? await this.prisma.weddingWebsite.update({
          where: { id: existing.id },
          data: {
            slug,
            templateId,
            published,
            content: content as unknown as Prisma.InputJsonValue,
          },
        })
      : await this.prisma.weddingWebsite.create({
          data: {
            weddingId: wedding.id,
            slug,
            templateId,
            published,
            content: content as unknown as Prisma.InputJsonValue,
          },
        });

    // Remember first publish forever — needed to tell draft vs unpublish.
    if (published || becomingUnpublished) {
      await this.touchPublishedAt(
        site.id,
        becomingUnpublished && !existingPublishedAt,
      );
    }

    const publishedAt =
      (await this.getPublishedAt(site.id)) ??
      (published || becomingUnpublished ? new Date() : existingPublishedAt);

    if (published && !wasPublished) {
      void this.notifications.partnerEvent(wedding.id, userId, 'partner_site_published', {
        siteUrl: `/w/${site.slug}`,
      });
      void this.notifications.resolveTypes(wedding.id, ['invitation_unpublished']);
    }

    return serialize({ ...site, publishedAt }, wedding);
  }

  async getPublicBySlug(slugRaw: string) {
    const slug = slugRaw.trim().toLowerCase();
    const site = await this.prisma.weddingWebsite.findUnique({
      where: { slug },
      include: { wedding: true },
    });
    if (!site || !site.published || site.adminHidden) {
      throw new NotFoundException('Сайт не знайдено');
    }
    const publishedAt = await this.getPublishedAt(site.id);
    return serialize(
      { ...site, publishedAt },
      await this.withDateFlag(site.wedding),
    );
  }

  private suggestSlug(wedding: {
    partnerOneName: string;
    partnerTwoName: string;
  }) {
    const base = slugify(
      `${wedding.partnerOneName}-${wedding.partnerTwoName}`,
    );
    return base.length >= 2 ? base : `wedding-${Date.now().toString(36)}`;
  }
}
