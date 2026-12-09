import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppOrderItem } from '../../../../../utils/assignedAppsHelper';
import { workApi } from '../../../../../services/shift/work';
import { WorkSession } from '../../../../../types/delegate';
import { shiftSessionService } from '@shared/services/shiftSessionService';

const QUEUE_STORAGE_KEY = '@aams_shift_sync_queue_v1';
const RETRY_DELAYS_MS = [3000, 8000, 20000, 45000];
// Android AsyncStorage uses SQLite CursorWindow (2MB hard row limit).
// Keep persisted queue strictly under 350KB and keep full base64 photos in memory for immediate upload.
const MAX_PERSISTED_QUEUE_BYTES = 350_000;
const inMemoryOpImages = new Map<
  string,
  { start_km_image?: string; start_plate_image?: string; end_km_image?: string }
>();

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
  record_for_date?: string;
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

function stripDataUri(val?: string): string | undefined {
  if (!val || typeof val !== 'string') return undefined;
  return val.startsWith('data:') ? undefined : val;
}

function compactOpForStorage(op: QueuedShiftOp): QueuedShiftOp {
  if (op.type === 'START') {
    return {
      ...op,
      payload: {
        ...op.payload,
        start_km_image: stripDataUri(op.payload.start_km_image),
        start_plate_image: stripDataUri(op.payload.start_plate_image),
      },
    };
  }
  return {
    ...op,
    payload: {
      ...op.payload,
      end_km_image: stripDataUri(op.payload.end_km_image),
    },
  };
}

async function readQueue(): Promise<QueuedShiftOp[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedShiftOp[]) : [];
  } catch {
    // Self-heal corrupted or oversized Android SQLite CursorWindow row
    AsyncStorage.removeItem(QUEUE_STORAGE_KEY).catch(() => {});
    return [];
  }
}

async function writeQueue(queue: QueuedShiftOp[]): Promise<void> {
  try {
    if (queue.length === 0) {
      await AsyncStorage.removeItem(QUEUE_STORAGE_KEY);
      return;
    }
    let serialized = JSON.stringify(queue);
    if (serialized.length > MAX_PERSISTED_QUEUE_BYTES) {
      serialized = JSON.stringify(queue.map(compactOpForStorage));
    }
    await AsyncStorage.setItem(QUEUE_STORAGE_KEY, serialized);
  } catch {
    // Fallback: persist compact ops without large base64 payloads so shift never gets lost
    try {
      await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue.map(compactOpForStorage)));
    } catch {
      // Non-blocking persistence
    }
  }
}

function isPermanentBusinessError(err: any): { permanent: boolean; alreadyDone: boolean } {
  const status = Number(err?.status || err?.response?.status || 0);
  const msg = String(err?.message || '').toLowerCase();

  // Already active / already ended -> safe to drop from queue as completed
  if (
    msg.includes('وردية نشطة بالفعل') ||
    msg.includes('شفت عمل نشط بالفعل') ||
    msg.includes('already has an active') ||
    msg.includes('لا توجد وردية نشطة') ||
    msg.includes('لا يوجد شفت نشط') ||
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
    const id = `op_start_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    inMemoryOpImages.set(id, {
      start_km_image: payload.start_km_image,
      start_plate_image: payload.start_plate_image,
    });
    q.push({
      id,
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
    const id = `op_end_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    inMemoryOpImages.set(id, {
      end_km_image: payload.end_km_image,
    });
    q.push({
      id,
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
        const memImgs = inMemoryOpImages.get(head.id);
        try {
          if (head.type === 'START') {
            const startPayload: QueuedStartPayload = {
              ...head.payload,
              start_km_image: memImgs?.start_km_image ?? head.payload.start_km_image,
              start_plate_image: memImgs?.start_plate_image ?? head.payload.start_plate_image,
            };
            const serverSession = await workApi.startShift(startPayload);
            const confirmed = await shiftSessionService.confirmShiftStarted(
              serverSession,
              startPayload.employee_id,
              startPayload.motorcycle_number,
              startPayload.start_km
            );
            // Remove head from queue
            inMemoryOpImages.delete(head.id);
            const latest = await readQueue();
            await writeQueue(latest.filter((op) => op.id !== head.id));
            callbacks.onStartSynced?.(confirmed);
          } else {
            const endPayload: QueuedEndPayload = {
              ...head.payload,
              end_km_image: memImgs?.end_km_image ?? head.payload.end_km_image,
            };
            await workApi.endShift(endPayload);
            inMemoryOpImages.delete(head.id);
            const latest = await readQueue();
            await writeQueue(latest.filter((op) => op.id !== head.id));
            callbacks.onEndSynced?.(endPayload.employee_id);
          }
        } catch (err: any) {
          const { permanent, alreadyDone } = isPermanentBusinessError(err);
          const latest = await readQueue();

          if (permanent) {
            inMemoryOpImages.delete(head.id);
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
