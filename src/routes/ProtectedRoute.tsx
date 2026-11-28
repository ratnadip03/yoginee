import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Skeleton } from '../components/ui';
import { useAuthStore } from '../stores';

export const ProtectedRoute: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isCustomerHydrated } = useAuthStore();
  const location = useLocation();

  if (!isCustomerHydrated) {
    return (
      <div className="max-w-3xl mx-auto p-8">
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children ?? <Outlet />}</>;
};
