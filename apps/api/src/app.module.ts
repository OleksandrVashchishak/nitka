import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { SentryGlobalFilter, SentryModule } from '@sentry/nestjs/setup';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { RolesGuard } from './auth/roles.guard';
import { PrismaModule } from './prisma/prisma.module';
import { WeddingsModule } from './weddings/weddings.module';
import { GuestsModule } from './guests/guests.module';
import { BudgetModule } from './budget/budget.module';
import { NotificationsModule } from './notifications/notifications.module';
import { UploadsModule } from './uploads/uploads.module';
import { ContentModule } from './content/content.module';
import { WebsiteModule } from './website/website.module';
import { InvitationsModule } from './invitations/invitations.module';
import { EmailModule } from './email/email.module';
import { VendorsModule } from './vendors/vendors.module';
import { SeatingModule } from './seating/seating.module';
import { DayPlanModule } from './day-plan/day-plan.module';
import { AdminModule } from './admin/admin.module';
import { ContactModule } from './contact/contact.module';
import { AppVersionModule } from './app-version/app-version.module';

@Module({
  imports: [
    SentryModule.forRoot(),
    PrismaModule,
    EmailModule,
    AuthModule,
    AdminModule,
    ContactModule,
    WeddingsModule,
    VendorsModule,
    GuestsModule,
    BudgetModule,
    NotificationsModule,
    UploadsModule,
    ContentModule,
    WebsiteModule,
    InvitationsModule,
    SeatingModule,
    DayPlanModule,
    AppVersionModule,
  ],
  controllers: [AppController],
  providers: [
    // Непередбачені помилки (не HttpException) → Sentry; відповідь клієнту як і була
    { provide: APP_FILTER, useClass: SentryGlobalFilter },
    AppService,
    RolesGuard,
  ],
})
export class AppModule {}
