/**
 * Environment configuration — single source of truth for all env vars.
 * Never read import.meta.env directly in components; use this module.
 */

export type DataMode = 'mock' | 'api';

export const env = {
  dataMode: (import.meta.env.VITE_DATA_MODE ?? 'mock') as DataMode,
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL ?? '/api/v1') as string,
  appName: (import.meta.env.VITE_APP_NAME ?? 'Yoginee Healthcare') as string,
  appUrl: (import.meta.env.VITE_APP_URL ?? 'https://yogineehealthcare.com') as string,
  isDev: import.meta.env.VITE_DEV_MODE === 'true',
  isProd: import.meta.env.PROD,
} as const;

export function isMockMode(): boolean {
  // Mock authentication & localStorage persistence are strictly restricted to non-production builds
  return env.dataMode === 'mock' && !env.isProd;
}

export function isApiMode(): boolean {
  return env.dataMode === 'api';
}
