import { create } from 'zustand';
import { getWishlistService } from '../services';

interface WishlistState {
  productIds: string[];
  isLoading: boolean;
  loadWishlist: () => Promise<void>;
  toggleItem: (productId: string) => Promise<boolean>;
  isInWishlist: (productId: string) => boolean;
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  productIds: [],
  isLoading: false,

  loadWishlist: async () => {
    set({ isLoading: true });
    try {
      const ids = await getWishlistService().getIds();
      set({ productIds: ids, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  toggleItem: async (productId) => {
    const current = get().productIds;
    const exists = current.includes(productId);
    if (exists) {
      await getWishlistService().remove(productId);
      set({ productIds: current.filter((id) => id !== productId) });
      return false;
    } else {
      await getWishlistService().add(productId);
      set({ productIds: [...current, productId] });
      return true;
    }
  },

  isInWishlist: (productId) => get().productIds.includes(productId),
}));
