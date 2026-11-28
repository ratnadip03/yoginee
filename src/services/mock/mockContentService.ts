import type {
  AnnouncementBar, BrandContent, FAQ, HomepageSection, PolicyPage,
} from '../../types';
import { delay, generateId } from '../../utils';
import type { IAdminContentService, IContentService } from '../contracts';
import { logAdminActivity } from './mockActivityLog';
import {
  seedAnnouncements, seedBrandContent, seedFAQs, seedHomepageSections, seedPolicies,
} from './seedData';
import { broadcastChange, getStored, setStored } from './storage';

const ANN_KEY = 'announcements';
const SEC_KEY = 'homepage_sections';
const FAQ_KEY = 'faqs';
const POL_KEY = 'policies';
const BRAND_KEY = 'brand_content';

export class MockContentService implements IContentService, IAdminContentService {
  async getAnnouncements(): Promise<AnnouncementBar[]> {
    await delay(80);
    return getStored<AnnouncementBar[]>(ANN_KEY, seedAnnouncements)
      .filter((a) => a.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async getAllAnnouncements(): Promise<AnnouncementBar[]> {
    await delay(80);
    return getStored<AnnouncementBar[]>(ANN_KEY, seedAnnouncements).sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );
  }

  async createAnnouncement(data: Omit<AnnouncementBar, 'id'>): Promise<AnnouncementBar> {
    await delay(120);
    const all = await this.getAllAnnouncements();
    const item: AnnouncementBar = { ...data, id: `ann-${generateId().slice(0, 8)}` };
    setStored(ANN_KEY, [...all, item]);
    broadcastChange('content');
    logAdminActivity('Announcement Added', item.text);
    return item;
  }

  async updateAnnouncement(id: string, data: Partial<AnnouncementBar>): Promise<AnnouncementBar> {
    await delay(120);
    const all = await this.getAllAnnouncements();
    const idx = all.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Announcement not found');
    all[idx] = { ...all[idx], ...data };
    setStored(ANN_KEY, all);
    broadcastChange('content');
    logAdminActivity('Announcement Updated', all[idx].text);
    return all[idx];
  }

  async deleteAnnouncement(id: string): Promise<void> {
    await delay(120);
    const all = await this.getAllAnnouncements();
    setStored(
      ANN_KEY,
      all.filter((a) => a.id !== id),
    );
    broadcastChange('content');
    logAdminActivity('Announcement Deleted', `Removed announcement ${id}`);
  }

  async getHomepageSections(): Promise<HomepageSection[]> {
    await delay(80);
    return getStored<HomepageSection[]>(SEC_KEY, seedHomepageSections).sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );
  }

  async updateHomepageSection(id: string, data: Partial<HomepageSection>): Promise<HomepageSection> {
    await delay(120);
    const all = await this.getHomepageSections();
    const idx = all.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Section not found');
    all[idx] = { ...all[idx], ...data };
    setStored(SEC_KEY, all);
    broadcastChange('content');
    logAdminActivity('Homepage Section Updated', `Updated "${all[idx].title}"`);
    return all[idx];
  }

  async reorderHomepageSections(ids: string[]): Promise<void> {
    await delay(120);
    const all = await this.getHomepageSections();
    const map = new Map(all.map((s) => [s.id, s]));
    const next: HomepageSection[] = [];
    ids.forEach((id, idx) => {
      const s = map.get(id);
      if (s) {
        next.push({ ...s, sortOrder: idx + 1 });
        map.delete(id);
      }
    });
    for (const rem of map.values()) next.push({ ...rem, sortOrder: next.length + 1 });
    setStored(SEC_KEY, next);
    broadcastChange('content');
    logAdminActivity('Homepage Reordered', 'Updated homepage section order');
  }

  async getFAQs(): Promise<FAQ[]> {
    await delay(80);
    return getStored<FAQ[]>(FAQ_KEY, seedFAQs)
      .filter((f) => f.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async getAllFAQs(): Promise<FAQ[]> {
    await delay(80);
    return getStored<FAQ[]>(FAQ_KEY, seedFAQs).sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async createFAQ(data: Omit<FAQ, 'id'>): Promise<FAQ> {
    await delay(120);
    const all = await this.getAllFAQs();
    const faq: FAQ = { ...data, id: `faq-${generateId().slice(0, 8)}` };
    setStored(FAQ_KEY, [...all, faq]);
    broadcastChange('content');
    logAdminActivity('FAQ Created', faq.question);
    return faq;
  }

  async updateFAQ(id: string, data: Partial<FAQ>): Promise<FAQ> {
    await delay(120);
    const all = await this.getAllFAQs();
    const idx = all.findIndex((f) => f.id === id);
    if (idx === -1) throw new Error('FAQ not found');
    all[idx] = { ...all[idx], ...data };
    setStored(FAQ_KEY, all);
    broadcastChange('content');
    logAdminActivity('FAQ Updated', all[idx].question);
    return all[idx];
  }

  async deleteFAQ(id: string): Promise<void> {
    await delay(120);
    const all = await this.getAllFAQs();
    setStored(
      FAQ_KEY,
      all.filter((f) => f.id !== id),
    );
    broadcastChange('content');
    logAdminActivity('FAQ Deleted', `Deleted FAQ ${id}`);
  }

  async getAllPolicies(): Promise<PolicyPage[]> {
    await delay(80);
    return getStored<PolicyPage[]>(POL_KEY, seedPolicies);
  }

  async getPolicy(slug: string): Promise<PolicyPage | null> {
    await delay(80);
    const all = getStored<PolicyPage[]>(POL_KEY, seedPolicies);
    return all.find((p) => p.slug === slug) ?? null;
  }

  async updatePolicy(slug: string, data: Partial<PolicyPage>): Promise<PolicyPage> {
    await delay(150);
    const all = getStored<PolicyPage[]>(POL_KEY, seedPolicies);
    const idx = all.findIndex((p) => p.slug === slug);
    if (idx === -1) throw new Error('Policy not found');
    all[idx] = {
      ...all[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    setStored(POL_KEY, all);
    broadcastChange('content');
    logAdminActivity('Policy Updated', `Updated "${all[idx].title}"`);
    return all[idx];
  }

  async getBrandContent(): Promise<BrandContent> {
    await delay(80);
    return getStored<BrandContent>(BRAND_KEY, seedBrandContent);
  }

  async updateBrandContent(data: Partial<BrandContent>): Promise<BrandContent> {
    await delay(150);
    const current = getStored<BrandContent>(BRAND_KEY, seedBrandContent);
    const next = { ...current, ...data };
    setStored(BRAND_KEY, next);
    broadcastChange('content');
    logAdminActivity('Brand Content Updated', 'Updated About Us / Promotional cards');
    return next;
  }
}
