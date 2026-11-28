import React, { useEffect, useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { ExternalLink, LogOut, Menu, ShieldCheck } from 'lucide-react';
import { DevBanner } from '../components/common';
import { AdminSidebar } from '../components/layout';
import { Drawer } from '../components/ui';
import { useAuthStore } from '../stores';
import { cn } from '../utils';

export const AdminLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { admin, logoutAdmin } = useAuthStore();

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  const handleLogout = async () => {
    await logoutAdmin();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-bg-page flex flex-col overflow-x-clip">
      <DevBanner />
      <div className="flex-1 flex min-w-0">
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            'hidden lg:block shrink-0 transition-all duration-200 sticky top-0 h-screen',
            collapsed ? 'w-[72px]' : 'w-64',
          )}
        >
          <AdminSidebar
            collapsed={collapsed}
            onToggleCollapse={() => setCollapsed((c) => !c)}
            onLogout={() => void handleLogout()}
          />
        </aside>

        {/* Mobile Drawer Sidebar */}
        <Drawer
          isOpen={mobileOpen}
          onClose={() => setMobileOpen(false)}
          side="left"
          widthClass="w-72"
        >
          <AdminSidebar
            collapsed={false}
            onNavigate={() => setMobileOpen(false)}
            onLogout={() => {
              setMobileOpen(false);
              void handleLogout();
            }}
          />
        </Drawer>

        {/* Main Panel */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 bg-white border-b border-border px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open admin menu"
                className="lg:hidden p-2 -ml-2 rounded-lg text-text-primary hover:bg-gray-100 cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary hidden sm:block" />
                <span className="font-semibold text-sm sm:text-base text-text-primary">
                  Yoginee Admin Portal
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:gap-4">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline px-2.5 py-1.5 rounded-lg border border-border hover:bg-gray-50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">View Store</span>
                <span className="sm:hidden">Home</span>
              </Link>
              <div className="text-right">
                <p className="text-xs sm:text-sm font-semibold text-text-primary">
                  {admin?.name ?? 'Administrator'}
                </p>
                <p className="text-[11px] text-text-secondary hidden sm:block">
                  {admin?.email ?? 'Authenticated Session'}
                </p>
              </div>
              <div className="h-9 w-9 rounded-full bg-primary text-cream flex items-center justify-center font-bold text-sm">
                {(admin?.name?.[0] ?? 'A').toUpperCase()}
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                aria-label="Administrator logout"
                title="Logout"
                className="p-2 rounded-lg text-text-secondary hover:text-error hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0">
            <div className="max-w-7xl mx-auto">{children ?? <Outlet />}</div>
          </main>
        </div>
      </div>
    </div>
  );
};
