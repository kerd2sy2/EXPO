import { WorkSession } from '../types/delegate';

export const MONDAY_DAY_OFF_TARGET = 102;

export function toLocalDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

/**
 * Given a Monday date (YYYY-MM-DD), sums the employee's orders across the 6 preceding days:
 * Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday.
 */
export function computePrecedingTueToSunOrders(
  mondayDateKey: string,
  allSessions: WorkSession[],
  employeeId?: string
): number {
  const monday = parseDateKey(mondayDateKey);
  const tueStart = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 6, 0, 0, 0, 0);
  const sunEnd = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 1, 23, 59, 59, 999);
  const startMs = tueStart.getTime();
  const endMs = sunEnd.getTime();

  let sum = 0;
  for (const s of allSessions || []) {
    if (!s || s.status === 'CANCELLED' || !s.start_time) continue;
    if (employeeId && s.employee_id !== employeeId) continue;
    const ms = new Date(s.start_time).getTime();
    if (!Number.isNaN(ms) && ms >= startMs && ms <= endMs) {
      sum += Math.max(0, Number(s.orders_count) || 0);
    }
  }
  return sum;
}

export type HistoryDayEntry =
  | { kind: 'shift'; dateKey: string; session: WorkSession }
  | {
      kind: 'day_off';
      dateKey: string;
      weeklyOrders: number;
    }
  | {
      kind: 'absent';
      dateKey: string;
      isMonday: boolean;
      weeklyOrders?: number;
    };

/**
 * Builds a descending daily timeline for a given month (YYYY-MM):
 * - Worked days show their shift card(s) (even on Monday if the delegate worked).
 * - Unworked past days (up to yesterday) show:
 *   - On Monday: 'day_off' if Tue->Sun orders >= 102, otherwise 'absent'.
 *   - On any other weekday: 'absent'.
 */
export function buildMonthHistoryTimeline(
  year: number,
  month: number, // 1..12
  monthSessions: WorkSession[],
  allHistorySessions: WorkSession[]
): HistoryDayEntry[] {
  const now = new Date();
  const todayKey = toLocalDateKey(now);
  const isCurrentMonth = now.getFullYear() === year && now.getMonth() + 1 === month;
  const daysInMonth = new Date(year, month, 0).getDate();
  const maxDayToCheck = isCurrentMonth ? now.getDate() : daysInMonth;

  // Group sessions by local YYYY-MM-DD
  const sessionsByDay = new Map<string, WorkSession[]>();
  for (const s of monthSessions || []) {
    if (!s || s.status === 'ACTIVE' || s.status === 'CANCELLED' || !s.start_time) continue;
    const d = new Date(s.start_time);
    if (Number.isNaN(d.getTime())) continue;
    const key = toLocalDateKey(d);
    const list = sessionsByDay.get(key) || [];
    list.push(s);
    sessionsByDay.set(key, list);
  }

  // Determine earliest shift date in this month (or day 1) so brand-new employees aren't flooded before their first shift
  const entries: HistoryDayEntry[] = [];

  for (let day = maxDayToCheck; day >= 1; day--) {
    const dateObj = new Date(year, month - 1, day, 12, 0, 0, 0);
    const dateKey = toLocalDateKey(dateObj);
    const daySessions = sessionsByDay.get(dateKey);

    if (daySessions && daySessions.length > 0) {
      daySessions
        .sort((a, b) => new Date(b.start_time).getTime() - new Date(a.start_time).getTime())
        .forEach((session) => entries.push({ kind: 'shift', dateKey, session }));
      continue;
    }

    // Never mark today (still in progress) as absent before the day ends
    if (dateKey === todayKey) continue;

    const isMonday = dateObj.getDay() === 1;
    if (isMonday) {
      const weeklyOrders = computePrecedingTueToSunOrders(dateKey, allHistorySessions);
      if (weeklyOrders >= MONDAY_DAY_OFF_TARGET) {
        entries.push({ kind: 'day_off', dateKey, weeklyOrders });
      } else {
        entries.push({ kind: 'absent', dateKey, isMonday: true, weeklyOrders });
      }
    } else {
      entries.push({ kind: 'absent', dateKey, isMonday: false });
    }
  }

  return entries;
}
