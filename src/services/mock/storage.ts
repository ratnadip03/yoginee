/**
 * Local Storage wrapper for mock data persistence.
 * Provides typed get/set with JSON serialization.
 */

const STORAGE_PREFIX = 'yh_';

export function getStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function setStored<T>(key: string, value: T): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch (e) {
    console.warn(`[YH] Failed to persist "${key}":`, e);
  }
}

export function removeStored(key: string): void {
  localStorage.removeItem(STORAGE_PREFIX + key);
}

/**
 * Broadcast a change to other tabs on the same origin.
 * Uses BroadcastChannel where available, falls back to storage events.
 */
let channel: BroadcastChannel | null = null;
try {
  channel = new BroadcastChannel('yoginee_sync');
} catch {
  // BroadcastChannel not supported — storage events will handle sync.
}

export type SyncEventType =
  | 'products'
  | 'categories'
  | 'banners'
  | 'reviews'
  | 'orders'
  | 'coupons'
  | 'content'
  | 'settings'
  | 'cart'
  | 'wishlist';

export function broadcastChange(type: SyncEventType): void {
  channel?.postMessage({ type, timestamp: Date.now() });
}

export function onSyncChange(callback: (type: SyncEventType) => void): () => void {
  const handler = (e: MessageEvent) => {
    if (e.data?.type) callback(e.data.type);
  };
  channel?.addEventListener('message', handler);
  return () => channel?.removeEventListener('message', handler);
}
