import { Controller, Get } from '@nestjs/common';
import { AppVersionService } from './app-version.service';

/** Публічний: апка питає його на старті, ще до входу. */
@Controller('app')
export class AppVersionController {
  constructor(private readonly appVersion: AppVersionService) {}

  @Get('version')
  version() {
    return this.appVersion.getInfo();
  }
}
