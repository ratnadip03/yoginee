import type { AdminActivity } from '../../types';
import { generateId } from '../../utils';
import { seedAdminActivities } from './seedData';
import { getStored, setStored } from './storage';

const KEY = 'admin_activities';

export function getActivities(): AdminActivity[] {
  return getStored<AdminActivity[]>(KEY, seedAdminActivities);
}

export function logAdminActivity(action: string, details: string, adminName = 'Store Administrator'): void {
  const list = getActivities();
  const entry: AdminActivity = {
    id: generateId(),
    action,
    details,
    adminId: 'admin-1',
    adminName,
    timestamp: new Date().toISOString(),
  };
  setStored(KEY, [entry, ...list].slice(0, 100));
}
