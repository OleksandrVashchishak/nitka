import { IsOptional, IsString } from 'class-validator';

export class DeleteAccountDto {
  /** Необовʼязковий для акаунта з Google без пароля (сервіс перевіряє). */
  @IsOptional()
  @IsString()
  password?: string;
}
