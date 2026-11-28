import { env } from '../../config';
import type { ApiError } from '../../types';

export class HttpClientError extends Error implements ApiError {
  statusCode: number;
  errors?: Record<string, string[]>;

  constructor(message: string, statusCode: number, errors?: Record<string, string[]>) {
    super(message);
    this.name = 'HttpClientError';
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

function getCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const match = document.cookie.match(new RegExp(`(^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[2]) : undefined;
}

/**
 * Initialize Laravel Sanctum CSRF protection cookie for same-origin session auth.
 */
export async function initCsrfCookie(): Promise<void> {
  try {
    await fetch('/sanctum/csrf-cookie', {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new HttpClientError(
      'Unable to reach the Yoginee Healthcare backend server. Please verify the API connection.',
      0,
    );
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  params?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
}

function buildUrl(path: string, params?: RequestOptions['params']): string {
  const base = env.apiBaseUrl.replace(/\/$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${base}${cleanPath}`, window.location.origin);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') {
        url.searchParams.set(k, String(v));
      }
    });
  }
  return url.toString();
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { params, body, headers: customHeaders, ...rest } = options;
  const method = (rest.method ?? 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD' && !getCookie('XSRF-TOKEN')) {
    await initCsrfCookie();
  }
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const xsrf = getCookie('XSRF-TOKEN');

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(xsrf ? { 'X-XSRF-TOKEN': xsrf } : {}),
    ...(customHeaders as Record<string, string> | undefined),
  };

  let response: Response;
  try {
    response = await fetch(buildUrl(path, params), {
      credentials: 'include',
      headers,
      body: isFormData ? (body as FormData) : body !== undefined ? JSON.stringify(body) : undefined,
      ...rest,
    });
  } catch {
    throw new HttpClientError(
      'Unable to reach the Yoginee Healthcare backend server. Please verify the API connection.',
      0,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    // Non-JSON response
  }

  if (!response.ok) {
    const message =
      (typeof payload.message === 'string' && payload.message) ||
      `Request failed with status ${response.status}`;
    const errors = payload.errors as Record<string, string[]> | undefined;
    throw new HttpClientError(message, response.status, errors);
  }

  // Laravel standard envelope `{ data: ... }` or direct payload
  if ('data' in payload && !('meta' in payload)) {
    return payload.data as T;
  }
  return payload as unknown as T;
}
