import type { Product } from '../../types';
import { delay } from '../../utils';
import type { IWishlistService } from '../contracts';
import { seedProducts } from './seedData';
import { broadcastChange, getStored, setStored } from './storage';

const KEY = 'wishlist';

export class MockWishlistService implements IWishlistService {
  async getIds(): Promise<string[]> {
    return getStored<string[]>(KEY, []);
  }

  async getAll(): Promise<Product[]> {
    await delay(100);
    const ids = await this.getIds();
    const products = getStored<Product[]>('products', seedProducts);
    return products.filter((p) => p.status === 'published' && ids.includes(p.id));
  }

  async add(productId: string): Promise<void> {
    const ids = await this.getIds();
    if (!ids.includes(productId)) {
      setStored(KEY, [...ids, productId]);
      broadcastChange('wishlist');
    }
  }

  async remove(productId: string): Promise<void> {
    const ids = await this.getIds();
    setStored(
      KEY,
      ids.filter((id) => id !== productId),
    );
    broadcastChange('wishlist');
  }

  async isInWishlist(productId: string): Promise<boolean> {
    const ids = await this.getIds();
    return ids.includes(productId);
  }
}
