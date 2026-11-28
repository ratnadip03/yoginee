import { useQuery } from '@tanstack/react-query';
import { getDashboardService } from '../services';

export function useDashboardStats(dateFrom?: string, dateTo?: string) {
  return useQuery({
    queryKey: ['admin', 'dashboard', 'stats', dateFrom, dateTo],
    queryFn: () => getDashboardService().getStats(dateFrom, dateTo),
  });
}

export function useRevenueChart(dateFrom?: string, dateTo?: string) {
  return useQuery({
    queryKey: ['admin', 'dashboard', 'revenue', dateFrom, dateTo],
    queryFn: () => getDashboardService().getRevenueChart(dateFrom, dateTo),
  });
}

export function useTopProducts(limit = 5) {
  return useQuery({
    queryKey: ['admin', 'dashboard', 'topProducts', limit],
    queryFn: () => getDashboardService().getTopProducts(limit),
  });
}

export function useRecentActivity(limit = 10) {
  return useQuery({
    queryKey: ['admin', 'dashboard', 'activity', limit],
    queryFn: () => getDashboardService().getRecentActivity(limit),
  });
}
