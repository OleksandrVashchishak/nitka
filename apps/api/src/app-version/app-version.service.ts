import { Injectable } from '@nestjs/common';
import { readAppVersionInfo } from './app-version.logic';

@Injectable()
export class AppVersionService {
  getInfo() {
    return readAppVersionInfo(process.env);
  }
}
