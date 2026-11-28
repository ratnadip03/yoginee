import type { Banner, BannerPlacement } from '../../types';
import { delay, generateId } from '../../utils';
import type { IAdminBannerService, IBannerService } from '../contracts';
import { logAdminActivity } from './mockActivityLog';
import { seedBanners } from './seedData';
import { broadcastChange, getStored, setStored } from './storage';

const KEY = 'banners';

function loadBanners(): Banner[] {
  return getStored<Banner[]>(KEY, seedBanners).sort((a, b) => a.sortOrder - b.sortOrder);
}

function saveBanners(list: Banner[]): void {
  setStored(KEY, list);
  broadcastChange('banners');
}

export class MockBannerService implements IBannerService, IAdminBannerService {
  async getActive(placement?: BannerPlacement): Promise<Banner[]> {
    await delay(100);
    return loadBanners().filter((b) => b.isActive && (!placement || b.placement === placement));
  }

  async getAll(placement?: BannerPlacement): Promise<Banner[]> {
    await delay(100);
    return loadBanners().filter((b) => !placement || b.placement === placement);
  }

  async create(data: Omit<Banner, 'id' | 'createdAt' | 'updatedAt'>): Promise<Banner> {
    await delay(180);
    const all = loadBanners();
    const now = new Date().toISOString();
    const banner: Banner = {
      ...data,
      id: `ban-${generateId().slice(0, 8)}`,
      sortOrder: data.sortOrder ?? all.length + 1,
      createdAt: now,
      updatedAt: now,
    };
    saveBanners([...all, banner]);
    logAdminActivity('Banner Created', `Created banner "${banner.title}"`);
    return banner;
  }

  async update(id: string, data: Partial<Banner>): Promise<Banner> {
    await delay(180);
    const all = loadBanners();
    const idx = all.findIndex((b) => b.id === id);
    if (idx === -1) throw new Error('Banner not found');
    const updated: Banner = {
      ...all[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    all[idx] = updated;
    saveBanners(all);
    logAdminActivity('Banner Updated', `Updated banner "${updated.title}"`);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await delay(150);
    const all = loadBanners();
    const target = all.find((b) => b.id === id);
    saveBanners(all.filter((b) => b.id !== id));
    if (target) logAdminActivity('Banner Deleted', `Deleted banner "${target.title}"`);
  }

  async reorder(ids: string[]): Promise<void> {
    await delay(150);
    const all = loadBanners();
    const map = new Map(all.map((b) => [b.id, b]));
    const reordered: Banner[] = [];
    ids.forEach((id, i) => {
      const b = map.get(id);
      if (b) {
        reordered.push({ ...b, sortOrder: i + 1, updatedAt: new Date().toISOString() });
        map.delete(id);
      }
    });
    for (const rem of map.values()) {
      reordered.push({ ...rem, sortOrder: reordered.length + 1 });
    }
    saveBanners(reordered);
    logAdminActivity('Banners Reordered', 'Updated homepage banner order');
  }
}
