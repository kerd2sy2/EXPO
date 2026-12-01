import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppOrderItem } from '../../../utils/assignedAppsHelper';
import { workApi } from '../../../services/shift/work';
import { WorkSession } from '../../../types/delegate';
import { shiftSessionService } from './shiftSessionService';

const QUEUE_STORAGE_KEY = '@aams_shift_sync_queue_v1';
const RETRY_DELAYS_MS = [3000, 8000, 20000, 45000];

export interface QueuedStartPayload {
  employee_id: string;
  motorcycle_number: string;
  start_km: number;
  start_km_image?: string;
  start_plate_image?: string;
  notes?: string;
}

export interface QueuedEndPayload {
  employee_id: string;
  end_km: number;
  orders_count: number;
  app_orders?: AppOrderItem[];
  fuel_cost: number;
  end_km_image?: string;
  notes?: string;
}

export type QueuedShiftOp =
  | {
      id: string;
      type: 'START';
      createdAt: number;
      attempts: number;
      localSessionId: string;
      payload: QueuedStartPayload;
    }
  | {
      id: string;
      type: 'END';
      createdAt: number;
      attempts: number;
      payload: QueuedEndPayload;
    };

export interface ShiftSyncCallbacks {
  onStartSynced?: (session: WorkSession) => void;
  onEndSynced?: (employeeId: string) => void;
  onStartRejected?: (message: string) => void;
}

let isFlushing = false;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let callbacks: ShiftSyncCallbacks = {};

async function readQueue(): Promise<QueuedShiftOp[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedShiftOp[]) : [];
  } catch {
    return [];
  }
}

async function writeQueue(queue: QueuedShiftOp[]): Promise<void> {
  try {
    if (queue.length === 0) {
      await AsyncStorage.removeItem(QUEUE_STORAGE_KEY);
    } else {
      await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
    }
  } catch {
    // Non-blocking persistence
  }
}

function isPermanentBusinessError(err: any): { permanent: boolean; alreadyDone: boolean } {
  const status = Number(err?.status || err?.response?.status || 0);
  const msg = String(err?.message || '').toLowerCase();

  // Already active / already ended -> safe to drop from queue as completed
  if (
    msg.includes('وردية نشطة بالفعل') ||
    msg.includes('already has an active') ||
    msg.includes('لا توجد وردية نشطة') ||
    msg.includes('no active session')
  ) {
    return { permanent: true, alreadyDone: true };
  }

  // Hard business rejection (e.g. mandatory oil change, invalid KM, permission)
  if (status === 400 || status === 403 || status === 422) {
    return { permanent: true, alreadyDone: false };
  }
  if (msg.includes('تغيير زيت') || msg.includes('الحد الأقصى')) {
    return { permanent: true, alreadyDone: false };
  }

  return { permanent: false, alreadyDone: false };
}

function scheduleRetry(attempt: number) {
  if (retryTimer) clearTimeout(retryTimer);
  const base = RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)];
  // Add small random jitter (0-1.5s) to prevent thundering herd on server
  const jitter = Math.floor(Math.random() * 1500);
  retryTimer = setTimeout(() => {
    retryTimer = null;
    shiftSyncQueue.flush().catch(() => {});
  }, base + jitter);
}

export const shiftSyncQueue = {
  setCallbacks(next: ShiftSyncCallbacks) {
    callbacks = next;
  },

  async hasPendingOps(): Promise<boolean> {
    const q = await readQueue();
    return q.length > 0;
  },

  async enqueueStart(payload: QueuedStartPayload, localSessionId: string): Promise<void> {
    const q = await readQueue();
    q.push({
      id: `op_start_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'START',
      createdAt: Date.now(),
      attempts: 0,
      localSessionId,
      payload,
    });
    await writeQueue(q);
    // Fire background sync immediately without blocking caller
    setTimeout(() => {
      this.flush().catch(() => {});
    }, 80);
  },

  async enqueueEnd(payload: QueuedEndPayload): Promise<void> {
    const q = await readQueue();
    q.push({
      id: `op_end_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'END',
      createdAt: Date.now(),
      attempts: 0,
      payload,
    });
    await writeQueue(q);
    // Fire background sync immediately without blocking caller
    setTimeout(() => {
      this.flush().catch(() => {});
    }, 80);
  },

  async flush(): Promise<void> {
    if (isFlushing) return;
    isFlushing = true;

    try {
      while (true) {
        const q = await readQueue();
        if (q.length === 0) break;

        const head = q[0];
        try {
          if (head.type === 'START') {
            const serverSession = await workApi.startShift(head.payload);
            const confirmed = await shiftSessionService.confirmShiftStarted(
              serverSession,
              head.payload.employee_id,
              head.payload.motorcycle_number,
              head.payload.start_km
            );
            // Remove head from queue
            const latest = await readQueue();
            await writeQueue(latest.filter((op) => op.id !== head.id));
            callbacks.onStartSynced?.(confirmed);
          } else {
            await workApi.endShift(head.payload);
            const latest = await readQueue();
            await writeQueue(latest.filter((op) => op.id !== head.id));
            callbacks.onEndSynced?.(head.payload.employee_id);
          }
        } catch (err: any) {
          const { permanent, alreadyDone } = isPermanentBusinessError(err);
          const latest = await readQueue();

          if (permanent) {
            await writeQueue(latest.filter((op) => op.id !== head.id));
            if (!alreadyDone && head.type === 'START') {
              await shiftSessionService.confirmShiftEnded();
              callbacks.onStartRejected?.(
                err?.message || 'تعذر بدء الشفت، يرجى مراجعة البيانات'
              );
            }
            continue;
          }

          // Transient network/server error -> increment attempts and schedule jittered retry
          const updated = latest.map((op) =>
            op.id === head.id ? { ...op, attempts: (op.attempts || 0) + 1 } : op
          );
          await writeQueue(updated);
          scheduleRetry(head.attempts || 0);
          break;
        }
      }
    } finally {
      isFlushing = false;
    }
  },
};
