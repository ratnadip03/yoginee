import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Footer, Header } from '../components/layout';

export const StorefrontLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, hash]);

  return (
    <div className="horizons-storefront">
      <Header />
      <div className="flex-1">{children ?? <Outlet />}</div>
      <Footer />
    </div>
  );
};
