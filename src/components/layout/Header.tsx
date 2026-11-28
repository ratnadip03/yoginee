import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Heart, Leaf, LogOut, Menu, Package, Search, ShoppingBag, User, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAnnouncements, useSettings } from '../../hooks';
import { useAuthStore, useCartStore } from '../../stores';

/**
 * Exact visual port of Horizons `apps/web/src/components/site-header.tsx`
 * wired to Antigravity's dynamic announcements, cart count, customer session menu, and Home navigation.
 */
export const Header: React.FC = () => {
  const navigate = useNavigate();
  const { data: announcements = [] } = useAnnouncements();
  const { data: settings } = useSettings();
  const itemCount = useCartStore((s) => s.itemCount);
  const isLoading = useCartStore((s) => s.isLoading);
  const { customer, isAuthenticated, logoutCustomer } = useAuthStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const announcementText =
    announcements[0]?.text || 'Rooted in Ayurveda. Crafted for your everyday.';
  const showAnnouncement = settings?.announcementEnabled ?? true;

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    const onDocClick = (event: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleLogout = async () => {
    setAccountMenuOpen(false);
    setMenuOpen(false);
    await logoutCustomer();
    toast.success('Signed out successfully.');
    navigate('/', { replace: true });
  };

  return (
    <>
      {showAnnouncement && <div className="announcement">{announcementText}</div>}
      <header className="site-header">
        <Link className="brand" to="/" onClick={closeMenu}>
          <Leaf size={29} strokeWidth={1} />
          <span>
            YOGINEE<small>HEALTHCARE</small>
          </span>
        </Link>

        <nav className="desktop-nav">
          <NavLink to="/" end>
            Home
          </NavLink>
          <NavLink to="/shop">Shop all</NavLink>
          <Link to="/shop?category=hair">Hair rituals</Link>
          <Link to="/shop?category=wellness">Wellness</Link>
          <Link to="/#philosophy">Our philosophy</Link>
        </nav>

        <div className="header-actions">
          <Link to="/wishlist" aria-label="Wishlist">
            <Heart size={20} />
          </Link>

          {isAuthenticated && customer ? (
            <div className="relative flex items-center" ref={accountMenuRef}>
              <button
                type="button"
                aria-label="Customer account menu"
                aria-expanded={accountMenuOpen}
                onClick={() => setAccountMenuOpen((o) => !o)}
                className="inline-flex items-center gap-1"
              >
                <User size={20} />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%+14px)] w-56 bg-[#faf9f5] border border-[#1d1916]/15 shadow-lg py-2 z-50 text-[12px] text-[#1d1916]"
                >
                  <div className="px-4 py-2 border-b border-[#1d1916]/10">
                    <p className="font-medium truncate">{customer.name}</p>
                    <p className="text-[11px] text-[#7f7468] truncate">{customer.email}</p>
                  </div>
                  <Link
                    to="/account"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 hover:bg-[#1d1916]/5"
                  >
                    <User size={14} /> My Account
                  </Link>
                  <Link
                    to="/account/orders"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 hover:bg-[#1d1916]/5"
                  >
                    <Package size={14} /> My Orders
                  </Link>
                  <Link
                    to="/wishlist"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 hover:bg-[#1d1916]/5"
                  >
                    <Heart size={14} /> Wishlist
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="w-full flex items-center gap-2 px-4 py-2 text-left text-[#8b2f24] hover:bg-[#8b2f24]/5 border-t border-[#1d1916]/10 mt-1"
                  >
                    <LogOut size={14} /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" aria-label="Sign in">
              <User size={20} />
            </Link>
          )}

          <Link to="/shop?search=1" aria-label="Search products">
            <Search size={20} />
          </Link>
          <Link to="/cart" className="bag" aria-label="Shopping bag">
            <ShoppingBag size={20} />
            <span>{isLoading && itemCount === 0 ? '–' : itemCount}</span>
          </Link>
          <button
            type="button"
            className="mobile-toggle"
            aria-expanded={menuOpen}
            aria-label="Toggle navigation"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {menuOpen && (
          <nav className="mobile-nav">
            <Link onClick={closeMenu} to="/">
              Home
            </Link>
            <Link onClick={closeMenu} to="/shop">
              Shop all
            </Link>
            <Link onClick={closeMenu} to="/shop?category=hair">
              Hair rituals
            </Link>
            <Link onClick={closeMenu} to="/shop?category=wellness">
              Wellness
            </Link>
            <Link onClick={closeMenu} to="/#philosophy">
              Our philosophy
            </Link>
            {isAuthenticated && customer ? (
              <>
                <Link onClick={closeMenu} to="/account">
                  My account
                </Link>
                <Link onClick={closeMenu} to="/account/orders">
                  My orders
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="text-left text-[#8b2f24]"
                >
                  Sign out ({customer.name.split(' ')[0]})
                </button>
              </>
            ) : (
              <>
                <Link onClick={closeMenu} to="/login">
                  Sign in
                </Link>
                <Link onClick={closeMenu} to="/signup">
                  Create account
                </Link>
              </>
            )}
          </nav>
        )}
      </header>
    </>
  );
};
