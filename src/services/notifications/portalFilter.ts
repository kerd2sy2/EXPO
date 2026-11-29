import type { PersonalNotificationItem } from './notifications';

export type NotificationPortalType = 'mandob' | 'supervisor' | 'edara' | 'custody';

const MANDOB_EXCLUDED_TYPES = new Set([
  'SHIFT_STARTED',
  'MOTORCYCLE_CHANGED',
  'SHIFT_COMPLETED_PENDING_REVIEW',
  'ADVANCE_REQUEST',
  'MAINTENANCE_REQUEST',
  'INVESTIGATION_REQUEST',
  'ADMIN_ALERT',
  'COMPLAINT_CREATED',
  'TICKET_CREATED',
  'SUPPORT_TICKET',
  'TARGET_ALERT',
  'SYSTEM_ALERT',
  'EXPENSE_REPORT',
]);

const SUPERVISOR_ALLOWED_TYPES = new Set([
  'SHIFT_STARTED',
  'MOTORCYCLE_CHANGED',
  'SHIFT_COMPLETED_PENDING_REVIEW',
  'ADVANCE_REQUEST',
  'MAINTENANCE_REQUEST',
  'INVESTIGATION_REQUEST',
  'OIL_CHANGE_REQUEST',
  'ACCIDENT_REPORT',
]);

const EDARA_ALLOWED_TYPES = new Set([
  'ADMIN_ALERT',
  'COMPLAINT_CREATED',
  'TICKET_CREATED',
  'SUPPORT_TICKET',
  'TARGET_ALERT',
  'SYSTEM_ALERT',
  'EXPENSE_REPORT',
  'ADVANCE_REQUEST',
  'INVESTIGATION_REQUEST',
]);

export function filterAndDeduplicatePersonalNotifications(
  items: PersonalNotificationItem[],
  portal: NotificationPortalType = 'mandob'
): PersonalNotificationItem[] {
  const seen = new Set<string>();
  const result: PersonalNotificationItem[] = [];

  for (const item of items) {
    const type = String(item.type || '').trim().toUpperCase();
    if (portal === 'mandob' && MANDOB_EXCLUDED_TYPES.has(type)) {
      continue;
    }
    if (portal === 'supervisor' && !SUPERVISOR_ALLOWED_TYPES.has(type)) {
      continue;
    }
    if (portal === 'edara' && !EDARA_ALLOWED_TYPES.has(type)) {
      continue;
    }
    if (
      portal === 'custody' &&
      !type.startsWith('CUSTODY_') &&
      !type.startsWith('EXPENSE_') &&
      type !== 'ADVANCE_APPROVED'
    ) {
      continue;
    }

    const minuteKey = item.created_at ? String(item.created_at).slice(0, 16) : '';
    const dedupKey = `${type}|${String(item.title || '').trim()}|${String(item.body || '').trim()}|${minuteKey}`;
    if (seen.has(dedupKey)) {
      continue;
    }
    seen.add(dedupKey);
    result.push(item);
  }

  return result;
}
