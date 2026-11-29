/**
 * Версії мобільної апки (docs/mobileApp/API.md, розділ 4).
 * Запуск: `npm test` в apps/api (node:test + ts-node).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readAppVersionInfo } from './app-version.logic';

describe('readAppVersionInfo', () => {
  it('без env віддає безпечні дефолти', () => {
    assert.deepEqual(readAppVersionInfo({}), {
      ios: { minSupported: '1.0.0', latest: '1.0.0', storeUrl: '' },
      android: { minSupported: '1.0.0', latest: '1.0.0', storeUrl: '' },
    });
  });

  it('читає значення з env', () => {
    const info = readAppVersionInfo({
      APP_IOS_MIN: '1.2.0',
      APP_IOS_LATEST: '1.3.1',
      APP_IOS_STORE_URL: 'https://apps.apple.com/app/id1',
      APP_ANDROID_MIN: ' 1.1.0 ',
      APP_ANDROID_LATEST: '1.3.0',
    });
    assert.deepEqual(info.ios, {
      minSupported: '1.2.0',
      latest: '1.3.1',
      storeUrl: 'https://apps.apple.com/app/id1',
    });
    assert.equal(info.android.minSupported, '1.1.0');
    assert.equal(info.android.storeUrl, '');
  });

  it('некоректну версію замінює дефолтом, а не ламає апку', () => {
    const info = readAppVersionInfo({ APP_IOS_MIN: 'v2', APP_ANDROID_LATEST: '1.2' });
    assert.equal(info.ios.minSupported, '1.0.0');
    assert.equal(info.android.latest, '1.0.0');
  });
});
