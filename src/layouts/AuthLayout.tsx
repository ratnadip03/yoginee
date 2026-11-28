import React, { useEffect } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { DevBanner, Logo } from '../components/common';

export const AuthLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-dark via-primary to-[#0D3322] flex flex-col">
      <DevBanner />
      <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="mb-6 text-center space-y-2">
          <Link to="/admin/login" className="inline-block">
            <Logo size="lg" variant="light" />
          </Link>
          <div className="flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold-light">
            <ShieldCheck className="h-3.5 w-3.5 text-gold" />
            <span>Independent Administrator Portal</span>
          </div>
        </div>
        <div className="w-full max-w-md bg-white rounded-xl border border-gold/40 shadow-2xl p-6 sm:p-8">
          {children ?? <Outlet />}
        </div>
      </div>
    </div>
  );
};
