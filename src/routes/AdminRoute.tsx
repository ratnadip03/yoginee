import React, { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Skeleton } from '../components/ui';
import { useAuthStore } from '../stores';

export const AdminRoute: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { isAdmin, adminSessionExpired, isAdminHydrated, loadAdminProfile } = useAuthStore();
  const location = useLocation();

  useEffect(() => {
    if (!isAdminHydrated) {
      void loadAdminProfile();
    }
  }, [isAdminHydrated, loadAdminProfile]);

  if (!isAdminHydrated) {
    return (
      <div className="max-w-4xl mx-auto p-8">
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (!isAdmin) {
    if (adminSessionExpired) {
      return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
    }
    return <Navigate to="/admin/unauthorized" state={{ from: location.pathname }} replace />;
  }

  return <>{children ?? <Outlet />}</>;
};
