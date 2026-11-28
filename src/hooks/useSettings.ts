import { useQuery } from '@tanstack/react-query';
import { getSettingsService } from '../services';

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: () => getSettingsService().getPublic(),
  });
}

export const usePublicSettings = useSettings;
