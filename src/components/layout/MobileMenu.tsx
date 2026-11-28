import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Heart, Package, User } from 'lucide-react';
import { useCategories } from '../../hooks';
import { useAuthStore, useUIStore } from '../../stores';
import { cn } from '../../utils';
import { Logo } from '../common';
import { Drawer } from '../ui';

export const MobileMenu: React.FC = () => {
  const isOpen = useUIStore((s) => s.isMobileMenuOpen);
  const close = useUIStore((s) => s.closeMobileMenu);
  const { data: categories = [] } = useCategories();
  const { customer, isAuthenticated, logoutCustomer } = useAuthStore();
  const [catsExpanded, setCatsExpanded] = useState(true);

  return (
    <Drawer isOpen={isOpen} onClose={close} side="left" widthClass="w-[85vw] max-w-sm">
      <div className="flex flex-col h-full">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between bg-cream/60">
          <Logo size="sm" />
          <button
            type="button"
            onClick={close}
            className="text-xs font-medium text-text-secondary hover:text-primary cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-1">
          <Link
            to="/"
            onClick={close}
            className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-text-primary hover:bg-cream"
          >
            Home
          </Link>
          <Link
            to="/products"
            onClick={close}
            className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-text-primary hover:bg-cream"
          >
            Shop All Products
          </Link>

          <div>
            <button
              type="button"
              onClick={() => setCatsExpanded((e) => !e)}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-semibold text-text-primary hover:bg-cream cursor-pointer"
            >
              <span>Categories</span>
              <ChevronDown
                className={cn('h-4 w-4 transition-transform', catsExpanded && 'rotate-180')}
              />
            </button>
            {catsExpanded && (
              <div className="pl-4 space-y-1 mt-1">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/products?category=${cat.id}`}
                    onClick={close}
                    className="block px-3 py-2 rounded-lg text-sm text-text-secondary hover:text-primary hover:bg-cream/50"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link
            to="/products?sort=popular"
            onClick={close}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-text-primary hover:bg-cream"
          >
            Best Sellers
          </Link>
          <Link
            to="/products?sort=newest"
            onClick={close}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-text-primary hover:bg-cream"
          >
            New Arrivals
          </Link>
          <Link
            to="/products?discount=true"
            onClick={close}
            className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-gold hover:bg-cream"
          >
            Offers & Deals
          </Link>
          <Link
            to="/about"
            onClick={close}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-text-primary hover:bg-cream"
          >
            About Us
          </Link>
          <Link
            to="/contact"
            onClick={close}
            className="block px-3 py-2.5 rounded-lg text-sm font-medium text-text-primary hover:bg-cream"
          >
            Contact Us
          </Link>

          <div className="my-3 border-t border-border pt-3 space-y-1">
            {isAuthenticated && customer ? (
              <>
                <div className="px-3 py-1.5 text-xs text-text-secondary">
                  Signed in as <strong className="text-text-primary">{customer.name}</strong>
                </div>
                <Link
                  to="/account"
                  onClick={close}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-text-primary hover:bg-cream"
                >
                  <User className="h-4 w-4 text-primary" /> My Account
                </Link>
                <Link
                  to="/account/orders"
                  onClick={close}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-text-primary hover:bg-cream"
                >
                  <Package className="h-4 w-4 text-primary" /> My Orders
                </Link>
                <Link
                  to="/account/wishlist"
                  onClick={close}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-text-primary hover:bg-cream"
                >
                  <Heart className="h-4 w-4 text-primary" /> Wishlist
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    void logoutCustomer();
                    close();
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-error hover:bg-red-50 cursor-pointer"
                >
                  Logout
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 px-2">
                <Link
                  to="/login"
                  onClick={close}
                  className="text-center py-2 rounded-lg bg-primary text-white text-sm font-medium"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={close}
                  className="text-center py-2 rounded-lg border border-primary text-primary text-sm font-medium"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </Drawer>
  );
};
