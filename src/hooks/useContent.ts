import { useQuery } from '@tanstack/react-query';
import { getContentService } from '../services';

export function useAnnouncements() {
  return useQuery({
    queryKey: ['content', 'announcements'],
    queryFn: () => getContentService().getAnnouncements(),
  });
}

export function useHomepageSections() {
  return useQuery({
    queryKey: ['content', 'homepageSections'],
    queryFn: () => getContentService().getHomepageSections(),
  });
}

export function useFAQs() {
  return useQuery({
    queryKey: ['content', 'faqs'],
    queryFn: () => getContentService().getFAQs(),
  });
}

export function usePolicy(slug: string) {
  return useQuery({
    queryKey: ['content', 'policy', slug],
    queryFn: () => getContentService().getPolicy(slug),
    enabled: Boolean(slug),
  });
}

export function useBrandContent() {
  return useQuery({
    queryKey: ['content', 'brand'],
    queryFn: () => getContentService().getBrandContent(),
  });
}
