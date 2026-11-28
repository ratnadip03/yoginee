import { create } from 'zustand';

interface UIState {
  isCartDrawerOpen: boolean;
  isMobileMenuOpen: boolean;
  isSearchOpen: boolean;
  isMobileFilterOpen: boolean;

  openCartDrawer: () => void;
  closeCartDrawer: () => void;
  toggleCartDrawer: () => void;
  toggleMobileMenu: () => void;
  closeMobileMenu: () => void;
  toggleSearch: () => void;
  toggleMobileFilter: () => void;
  closeMobileFilter: () => void;
  closeAll: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  isCartDrawerOpen: false,
  isMobileMenuOpen: false,
  isSearchOpen: false,
  isMobileFilterOpen: false,

  openCartDrawer: () => set({ isCartDrawerOpen: true }),
  closeCartDrawer: () => set({ isCartDrawerOpen: false }),
  toggleCartDrawer: () => set((s) => ({ isCartDrawerOpen: !s.isCartDrawerOpen })),
  toggleMobileMenu: () => set((s) => ({ isMobileMenuOpen: !s.isMobileMenuOpen })),
  closeMobileMenu: () => set({ isMobileMenuOpen: false }),
  toggleSearch: () => set((s) => ({ isSearchOpen: !s.isSearchOpen })),
  toggleMobileFilter: () => set((s) => ({ isMobileFilterOpen: !s.isMobileFilterOpen })),
  closeMobileFilter: () => set({ isMobileFilterOpen: false }),
  closeAll: () =>
    set({
      isCartDrawerOpen: false,
      isMobileMenuOpen: false,
      isSearchOpen: false,
      isMobileFilterOpen: false,
    }),
}));
