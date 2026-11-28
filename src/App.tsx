import { useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { Toaster } from './components/ui';
import { queryClient } from './lib/queryClient';
import { AppRouter } from './routes';
import { onSyncChange } from './services/mock/storage';
import { useAuthStore, useCartStore, useWishlistStore } from './stores';

export function App() {
  const loadCustomerProfile = useAuthStore((s) => s.loadCustomerProfile);
  const loadAdminProfile = useAuthStore((s) => s.loadAdminProfile);
  const loadCart = useCartStore((s) => s.loadCart);
  const loadWishlist = useWishlistStore((s) => s.loadWishlist);

  useEffect(() => {
    void loadCustomerProfile();
    if (window.location.pathname.startsWith('/admin')) {
      void loadAdminProfile();
    }
    void loadCart();
    void loadWishlist();
  }, [loadCustomerProfile, loadAdminProfile, loadCart, loadWishlist]);

  // Same-origin cross-tab synchronization for mock demonstration mode
  useEffect(() => {
    const syncHandler = (type: string) => {
      switch (type) {
        case 'products':
          void queryClient.invalidateQueries({ queryKey: ['products'] });
          void queryClient.invalidateQueries({ queryKey: ['product'] });
          void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
          void loadCart();
          break;
        case 'categories':
          void queryClient.invalidateQueries({ queryKey: ['categories'] });
          void queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });
          break;
        case 'banners':
          void queryClient.invalidateQueries({ queryKey: ['banners'] });
          void queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] });
          break;
        case 'orders':
          void queryClient.invalidateQueries({ queryKey: ['orders'] });
          void queryClient.invalidateQueries({ queryKey: ['order'] });
          void queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
          void queryClient.invalidateQueries({ queryKey: ['admin', 'order'] });
          void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
          break;
        case 'coupons':
          void queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
          break;
        case 'content':
          void queryClient.invalidateQueries({ queryKey: ['content'] });
          void queryClient.invalidateQueries({ queryKey: ['admin'] });
          break;
        case 'settings':
          void queryClient.invalidateQueries({ queryKey: ['settings'] });
          void loadCart();
          break;
        case 'cart':
          void loadCart();
          break;
        case 'wishlist':
          void loadWishlist();
          break;
      }
    };

    const unsubBroadcast = onSyncChange(syncHandler);
    const onStorage = (e: StorageEvent) => {
      if (!e.key?.startsWith('yh_')) return;
      const key = e.key.replace(/^yh_/, '');
      if (key.startsWith('cart')) syncHandler('cart');
      else if (
        key === 'announcements' ||
        key === 'homepage_sections' ||
        key === 'faqs' ||
        key === 'policies' ||
        key === 'brand_content'
      ) {
        syncHandler('content');
      } else {
        syncHandler(key);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      unsubBroadcast();
      window.removeEventListener('storage', onStorage);
    };
  }, [loadCart, loadWishlist]);

  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <AppRouter />
        <Toaster />
      </QueryClientProvider>
    </MotionConfig>
  );
}

export default App;
