import { WorkSession } from '../../../types/delegate';

const RIYADH_OFFSET_MS = 3 * 60 * 60 * 1000;
const LOOKBACK_DAYS = 7;
const MIN_SHIFT_DAYS = 3; // Need at least 3 actual completed shifts in the last 7 days (or 5 overall)
const MINUTES_IN_DAY = 24 * 60;

export type OfficialShiftSlot = '06:00' | '12:00' | '18:00';

export interface SmartShiftHabitResult {
  hasSmartHabit: boolean;
  /** Official shift start in Riyadh minutes from midnight: 360 (06:00), 720 (12:00), or 1080 (18:00) */
  medianMinute: number | null;
  officialShift: OfficialShiftSlot | null;
  /** Number of actual app shifts analyzed in lookback window */
  totalActualDays: number;
  /** Number of shifts matching the detected official shift */
  consistentDays: number;
}

function getRiyadhDayAndHour(iso: string): { dayKey: string; hour: number; minute: number; ts: number } | null {
  const ts = new Date(iso).getTime();
  if (isNaN(ts)) return null;
  const rd = new Date(ts + RIYADH_OFFSET_MS);
  const y = rd.getUTCFullYear();
  const m = rd.getUTCMonth() + 1;
  const d = rd.getUTCDate();
  return {
    dayKey: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
    hour: rd.getUTCHours(),
    minute: rd.getUTCMinutes(),
    ts,
  };
}

/**
 * Skips synthetic dashboard manual entries (always saved at 10:00 -> 22:00 Riyadh).
 */
function isSyntheticManualBackfill(s: WorkSession): boolean {
  const notes = String(s.notes || '');
  if (!notes.includes('إدخال يدوي')) return false;
  const start = s.start_time ? getRiyadhDayAndHour(s.start_time) : null;
  return Boolean(start && start.hour === 10 && start.minute === 0);
}

/**
 * Maps a real shift end hour (Asia/Riyadh) to its official Taif shift start:
 * - End 17:00..22:59 (5 PM - 10 PM)  => 06:00 AM shift (06:00 -> 20:00)
 * - End 00:00..04:59 (12 AM - 4 AM)  => 12:00 PM shift (12:00 -> 02:00)
 * - End 05:00..10:59 (5 AM - 10 AM)  => 18:00 PM shift (18:00 -> 08:00)
 */
function inferShiftFromEndHour(endHour: number): OfficialShiftSlot | null {
  if (endHour >= 15 && endHour <= 22) return '06:00';
  if (endHour === 23 || (endHour >= 0 && endHour <= 4)) return '12:00';
  if (endHour >= 5 && endHour <= 11) return '18:00';
  return null;
}

const SHIFT_START_MINUTE: Record<OfficialShiftSlot, number> = {
  '06:00': 6 * 60,   // 360
  '12:00': 12 * 60,  // 720
  '18:00': 18 * 60,  // 1080
};

/**
 * Classifies the driver's official shift (06:00, 12:00, or 18:00 Riyadh)
 * by analyzing their actual shift closing times (end_time) over the last 7 days.
 */
export function analyzeDriverShiftHabit(
  historySessions: WorkSession[],
  _activeSession: WorkSession | null,
  nowMs: number = Date.now()
): SmartShiftHabitResult {
  const cutoffMs = nowMs - LOOKBACK_DAYS * 24 * 60 * 60 * 1000;
  const votes: Record<OfficialShiftSlot, number> = { '06:00': 0, '12:00': 0, '18:00': 0 };
  const countedDays = new Set<string>();

  const list = Array.isArray(historySessions) ? historySessions : [];
  for (const s of list) {
    if (!s || s.status !== 'COMPLETED' || !s.end_time) continue;
    if (isSyntheticManualBackfill(s)) continue;

    const endInfo = getRiyadhDayAndHour(s.end_time);
    if (!endInfo || endInfo.ts < cutoffMs) continue;

    const shift = inferShiftFromEndHour(endInfo.hour);
    if (!shift) continue;

    countedDays.add(endInfo.dayKey);
    votes[shift] += 1;
  }

  const totalActualDays = countedDays.size;
  let winner: OfficialShiftSlot | null = null;
  let maxVotes = 0;

  (['06:00', '12:00', '18:00'] as OfficialShiftSlot[]).forEach((slot) => {
    if (votes[slot] > maxVotes) {
      maxVotes = votes[slot];
      winner = slot;
    }
  });

  if (!winner || maxVotes < MIN_SHIFT_DAYS) {
    return {
      hasSmartHabit: false,
      medianMinute: null,
      officialShift: null,
      totalActualDays,
      consistentDays: maxVotes,
    };
  }

  const startMinute = SHIFT_START_MINUTE[winner];
  return {
    hasSmartHabit: true,
    medianMinute: ((startMinute % MINUTES_IN_DAY) + MINUTES_IN_DAY) % MINUTES_IN_DAY,
    officialShift: winner,
    totalActualDays,
    consistentDays: maxVotes,
  };
}
