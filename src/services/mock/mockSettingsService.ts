import type { SiteSettings } from '../../types';
import { delay } from '../../utils';
import type { IAdminSettingsService, ISettingsService } from '../contracts';
import { logAdminActivity } from './mockActivityLog';
import { seedSettings } from './seedData';
import { broadcastChange, getStored, setStored } from './storage';

const KEY = 'settings';

export class MockSettingsService implements ISettingsService, IAdminSettingsService {
  async getPublic(): Promise<SiteSettings> {
    await delay(80);
    return getStored<SiteSettings>(KEY, seedSettings);
  }

  async update(data: Partial<SiteSettings>): Promise<SiteSettings> {
    await delay(180);
    const current = getStored<SiteSettings>(KEY, seedSettings);
    const updated: SiteSettings = { ...current, ...data };
    setStored(KEY, updated);
    broadcastChange('settings');
    logAdminActivity('Settings Updated', 'Updated website store settings');
    return updated;
  }
}
