import { IsOptional, IsString, MaxLength } from 'class-validator';

/** Вхід через Google: `code` з popup-флоу вебу або `idToken` (нативні клієнти). */
export class GoogleAuthDto {
  @IsOptional()
  @IsString()
  @MaxLength(4096)
  code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(8192)
  idToken?: string;

  /** Імʼя для нового акаунта (онбординг: «Олена і Тарас»). Інакше — з профілю Google. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;
}
