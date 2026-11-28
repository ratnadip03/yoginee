import { useQuery } from '@tanstack/react-query';
import { getCategoryService } from '../services';

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => getCategoryService().getAll(),
  });
}
