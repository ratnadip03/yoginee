import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useCategories } from '../../hooks';
import { cn } from '../../utils';

export const Navigation: React.FC = () => {
  const { data: categories = [] } = useCategories();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    cn(
      'text-sm font-medium transition-colors py-2.5 inline-flex items-center gap-1 whitespace-nowrap',
      isActive ? 'text-primary font-semibold' : 'text-text-primary hover:text-primary',
    );

  return (
    <nav className="hidden lg:block bg-cream/60 border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <NavLink to="/products" end className={linkCls}>
            Shop All
          </NavLink>

          <div
            className="relative"
            onMouseEnter={() => setDropdownOpen(true)}
            onMouseLeave={() => setDropdownOpen(false)}
          >
            <button
              type="button"
              onClick={() => setDropdownOpen((o) => !o)}
              className="text-sm font-medium text-text-primary hover:text-primary py-2.5 inline-flex items-center gap-1 cursor-pointer"
            >
              Product Categories
              <ChevronDown
                className={cn('h-4 w-4 transition-transform', dropdownOpen && 'rotate-180')}
              />
            </button>

            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 top-full w-72 bg-white border border-border rounded-xl shadow-lg p-2 z-40"
                >
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/products?category=${cat.id}`}
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-cream/60 transition-colors"
                    >
                      <div>
                        <p className="text-sm font-semibold text-text-primary">{cat.name}</p>
                        <p className="text-xs text-text-secondary line-clamp-1">
                          {cat.description}
                        </p>
                      </div>
                      {typeof cat.productCount === 'number' && (
                        <span className="text-xs text-text-secondary bg-gray-100 px-2 py-0.5 rounded-full ml-2">
                          {cat.productCount}
                        </span>
                      )}
                    </Link>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {categories.slice(0, 3).map((cat) => (
            <Link
              key={cat.id}
              to={`/products?category=${cat.id}`}
              className="text-sm font-medium text-text-primary hover:text-primary py-2.5 whitespace-nowrap"
            >
              {cat.name}
            </Link>
          ))}

          <Link
            to="/products?sort=popular"
            className="text-sm font-medium text-text-primary hover:text-primary py-2.5 whitespace-nowrap"
          >
            Best Sellers
          </Link>
          <Link
            to="/products?sort=newest"
            className="text-sm font-medium text-text-primary hover:text-primary py-2.5 whitespace-nowrap"
          >
            New Arrivals
          </Link>
          <Link
            to="/products?discount=true"
            className="text-sm font-semibold text-gold hover:text-primary py-2.5 whitespace-nowrap"
          >
            Offers
          </Link>
          <NavLink to="/about" className={linkCls}>
            About Us
          </NavLink>
        </div>
      </div>
    </nav>
  );
};
