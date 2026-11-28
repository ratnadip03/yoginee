import { useQuery } from '@tanstack/react-query';
import { getProductService } from '../services';
import type { ProductFilters } from '../services/contracts';

export function useProducts(filters: ProductFilters = {}, enabled = true) {
  return useQuery({
    queryKey: ['products', filters],
    queryFn: () => getProductService().getAll(filters),
    enabled,
  });
}

export function useProduct(slug: string) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: () => getProductService().getBySlug(slug),
    enabled: Boolean(slug),
  });
}

export function useFeaturedProducts() {
  return useQuery({
    queryKey: ['products', 'featured'],
    queryFn: () => getProductService().getFeatured(),
  });
}

export function useBestSellers() {
  return useQuery({
    queryKey: ['products', 'bestSellers'],
    queryFn: () => getProductService().getBestSellers(),
  });
}

export function useNewArrivals() {
  return useQuery({
    queryKey: ['products', 'newArrivals'],
    queryFn: () => getProductService().getNewArrivals(),
  });
}

export function useRelatedProducts(productId: string) {
  return useQuery({
    queryKey: ['products', 'related', productId],
    queryFn: () => getProductService().getRelated(productId),
    enabled: Boolean(productId),
  });
}

export function useSearchProducts(query: string) {
  return useQuery({
    queryKey: ['products', 'search', query],
    queryFn: () => getProductService().search(query),
    enabled: query.trim().length >= 2,
  });
}
