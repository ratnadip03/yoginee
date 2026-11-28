import { useQuery } from '@tanstack/react-query';
import { getOrderService } from '../services';

export function useMyOrders() {
  return useQuery({
    queryKey: ['orders', 'mine'],
    queryFn: () => getOrderService().getMyOrders(),
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: ['order', id],
    queryFn: () => getOrderService().getOrderById(id),
    enabled: Boolean(id),
  });
}
