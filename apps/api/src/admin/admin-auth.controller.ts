import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { RateLimit, RateLimitGuard } from '../common/rate-limit.guard';
import { AdminAuthService } from './admin-auth.service';
import { AdminLoginDto } from './dto/admin-login.dto';

@Controller('admin/auth')
export class AdminAuthController {
  constructor(private readonly adminAuth: AdminAuthService) {}

  // Захист від перебору пароля суперадміна: 5 спроб за 15 хв з IP.
  @Post('login')
  @UseGuards(RateLimitGuard)
  @RateLimit({ by: 'ip', limit: 5, windowSeconds: 15 * 60 })
  login(@Body() dto: AdminLoginDto) {
    return this.adminAuth.login(dto);
  }
}
