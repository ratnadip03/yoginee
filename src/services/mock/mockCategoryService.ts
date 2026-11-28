import type { Category, Product } from '../../types';
import { delay, generateId, slugify } from '../../utils';
import type { IAdminCategoryService } from '../contracts';
import { logAdminActivity } from './mockActivityLog';
import { seedCategories, seedProducts } from './seedData';
import { broadcastChange, getStored, setStored } from './storage';

const KEY = 'categories';

function loadCategories(): Category[] {
  const cats = getStored<Category[]>(KEY, seedCategories);
  const products = getStored<Product[]>('products', seedProducts);
  return cats
    .map((c) => ({
      ...c,
      productCount: products.filter((p) => p.categoryId === c.id && p.status === 'published').length,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

function saveCategories(list: Category[]): void {
  setStored(KEY, list);
  broadcastChange('categories');
}

export class MockCategoryService implements IAdminCategoryService {
  async getAll(): Promise<Category[]> {
    await delay(100);
    return loadCategories().filter((c) => c.isActive);
  }

  async getAllAdmin(): Promise<Category[]> {
    await delay(100);
    return loadCategories();
  }

  async getBySlug(slug: string): Promise<Category | null> {
    await delay(100);
    return loadCategories().find((c) => c.slug === slug && c.isActive) ?? null;
  }

  async create(
    data: Omit<Category, 'id' | 'createdAt' | 'updatedAt' | 'productCount'>,
  ): Promise<Category> {
    await delay(180);
    const all = getStored<Category[]>(KEY, seedCategories);
    const now = new Date().toISOString();
    const category: Category = {
      ...data,
      id: `cat-${generateId().slice(0, 8)}`,
      slug: slugify(data.slug || data.name),
      sortOrder: data.sortOrder ?? all.length + 1,
      createdAt: now,
      updatedAt: now,
    };
    saveCategories([...all, category]);
    logAdminActivity('Category Created', `Added category "${category.name}"`);
    return category;
  }

  async update(id: string, data: Partial<Category>): Promise<Category> {
    await delay(180);
    const all = getStored<Category[]>(KEY, seedCategories);
    const idx = all.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Category not found');
    const updated: Category = {
      ...all[idx],
      ...data,
      slug: data.name && !data.slug ? slugify(data.name) : (data.slug ?? all[idx].slug),
      updatedAt: new Date().toISOString(),
    };
    all[idx] = updated;
    saveCategories(all);
    logAdminActivity('Category Updated', `Updated category "${updated.name}"`);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await delay(180);
    const all = getStored<Category[]>(KEY, seedCategories);
    const target = all.find((c) => c.id === id);
    saveCategories(all.filter((c) => c.id !== id));
    if (target) logAdminActivity('Category Deleted', `Deleted category "${target.name}"`);
  }

  async reorder(ids: string[]): Promise<void> {
    await delay(150);
    const all = getStored<Category[]>(KEY, seedCategories);
    const map = new Map(all.map((c) => [c.id, c]));
    const reordered: Category[] = [];
    ids.forEach((id, i) => {
      const cat = map.get(id);
      if (cat) {
        reordered.push({ ...cat, sortOrder: i + 1, updatedAt: new Date().toISOString() });
        map.delete(id);
      }
    });
    for (const remaining of map.values()) {
      reordered.push({ ...remaining, sortOrder: reordered.length + 1 });
    }
    saveCategories(reordered);
    logAdminActivity('Categories Reordered', 'Updated category display order');
  }
}
