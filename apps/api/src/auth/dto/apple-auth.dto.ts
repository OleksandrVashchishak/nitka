import { IsOptional, IsString, MaxLength } from 'class-validator';

/** Sign in with Apple з апки (iOS): identity token і одноразовий authorization code. */
export class AppleAuthDto {
  @IsString()
  @MaxLength(8192)
  identityToken!: string;

  /** Для обміну на refresh token (відкликання при видаленні акаунта). */
  @IsOptional()
  @IsString()
  @MaxLength(4096)
  authorizationCode?: string;

  /** Імʼя: Apple дає його лише при першому вході, або з онбордингу («Олена і Тарас»). */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;
}
