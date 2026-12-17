import { IsOptional, IsString, MinLength } from 'class-validator';

export class ChangePasswordDto {
  /** Необовʼязковий для акаунта з Google без пароля (сервіс перевіряє). */
  @IsOptional()
  @IsString()
  currentPassword?: string;

  @IsString()
  @MinLength(8)
  newPassword!: string;
}
