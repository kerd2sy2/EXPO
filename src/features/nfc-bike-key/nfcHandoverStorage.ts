import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiRequest } from '../../services/api';
import {
  NfcCourierSnapshot,
  NfcDeliveryAppKey,
  NfcHandoverLogEntry,
} from './nfcBikeKeyTypes';

const HANDOVER_LOG_KEY = '@aams_nfc_handover_log_v1';
const MAX_HANDOVER_LOGS = 100;

export function isRealBackendEmployeeId(id?: string | null): boolean {
  const clean = (id || '').trim();
  if (!clean || clean.startsWith('demo-')) return false;
  return (
    /^[0-9]+$/.test(clean) ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clean)
  );
}

/** Formats an ISO timestamp or ms into a clean Riyadh (UTC+3) display string, e.g. "اليوم 08:52 ص". */
export function formatRiyadhTimeDisplay(isoOrMs?: string | number): string {
  const baseMs = typeof isoOrMs === 'number' ? isoOrMs : isoOrMs ? Date.parse(isoOrMs) : Date.now();
  const safeMs = Number.isFinite(baseMs) ? baseMs : Date.now();
  const riyadh = new Date(safeMs + 3 * 60 * 60 * 1000);
  const nowRiyadh = new Date(Date.now() + 3 * 60 * 60 * 1000);

  const y = riyadh.getUTCFullYear();
  const m = String(riyadh.getUTCMonth() + 1).padStart(2, '0');
  const d = String(riyadh.getUTCDate()).padStart(2, '0');
  const isToday =
    y === nowRiyadh.getUTCFullYear() &&
    riyadh.getUTCMonth() === nowRiyadh.getUTCMonth() &&
    riyadh.getUTCDate() === nowRiyadh.getUTCDate();

  const h24 = riyadh.getUTCHours();
  const period = h24 >= 12 ? 'م' : 'ص';
  const h12 = String(h24 % 12 || 12).padStart(2, '0');
  const min = String(riyadh.getUTCMinutes()).padStart(2, '0');
  return isToday ? `اليوم ${h12}:${min} ${period}` : `${y}-${m}-${d} ${h12}:${min} ${period}`;
}

async function readHandoverLogs(): Promise<NfcHandoverLogEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(HANDOVER_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeHandoverLogs(logs: NfcHandoverLogEntry[]): Promise<void> {
  try {
    await AsyncStorage.setItem(HANDOVER_LOG_KEY, JSON.stringify(logs.slice(0, MAX_HANDOVER_LOGS)));
  } catch {}
}

export async function recordKeyHandover(params: {
  supervisorId: string;
  supervisorName: string;
  bikeNumber: string;
  plateText: string;
  tagUid: string;
  originalDriverId: string;
  originalDriverName: string;
  assignedDriverId: string;
  assignedDriverName: string;
  appKey: NfcDeliveryAppKey;
  identifier: string;
  isTemporaryChange: boolean;
}): Promise<NfcHandoverLogEntry> {
  const nowIso = new Date().toISOString();
  const entry: NfcHandoverLogEntry = {
    id: `ho_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    handedOverAt: nowIso,
    handedOverRiyadhTime: formatRiyadhTimeDisplay(nowIso),
    supervisorId: params.supervisorId || 'supervisor',
    supervisorName: params.supervisorName || 'المشرف',
    bikeNumber: params.bikeNumber,
    plateText: params.plateText,
    tagUid: params.tagUid.trim().toUpperCase(),
    originalDriverId: params.originalDriverId,
    originalDriverName: params.originalDriverName,
    assignedDriverId: params.assignedDriverId,
    assignedDriverName: params.assignedDriverName,
    appKey: params.appKey,
    identifier: params.identifier,
    isTemporaryChange: params.isTemporaryChange,
    status: 'handed_over',
  };

  const logs = await readHandoverLogs();
  logs.unshift(entry);
  await writeHandoverLogs(logs);
  return entry;
}

export async function markHandoverReturned(tagUid?: string): Promise<NfcHandoverLogEntry | null> {
  const logs = await readHandoverLogs();
  const nowIso = new Date().toISOString();
  const nowDisplay = formatRiyadhTimeDisplay(nowIso);
  const normUid = tagUid ? tagUid.trim().toUpperCase() : '';
  let latestUpdated: NfcHandoverLogEntry | null = null;
  let mutated = false;

  for (let i = 0; i < logs.length; i += 1) {
    const item = logs[i];
    if (item.status !== 'handed_over') continue;
    if (normUid && item.tagUid !== normUid) continue;
    logs[i] = {
      ...item,
      status: 'returned',
      returnedAt: nowIso,
      returnedRiyadhTime: nowDisplay,
    };
    if (!latestUpdated) latestUpdated = logs[i];
    mutated = true;
    if (normUid) break;
  }

  if (mutated) {
    await writeHandoverLogs(logs);
  }
  return latestUpdated;
}

export async function getLastHandoverForTag(tagUid: string): Promise<NfcHandoverLogEntry | null> {
  const normUid = tagUid.trim().toUpperCase();
  const logs = await readHandoverLogs();
  return logs.find((l) => l.tagUid === normUid) || null;
}

/**
 * Restores a courier's saved pre-temporary snapshot back to the backend (`PUT /employees/:id`)
 * when a shift ends or a temporary handover is reverted. Fails silently offline/for demo IDs.
 */
export async function restoreEmployeeSnapshotToBackend(
  snapshot?: NfcCourierSnapshot | null
): Promise<boolean> {
  if (!snapshot || !isRealBackendEmployeeId(snapshot.employeeId)) {
    return false;
  }
  try {
    const prevPlate = (snapshot.prevMotorcycle || '').trim();
    await apiRequest(`/employees/${snapshot.employeeId}`, {
      method: 'PUT',
      body: JSON.stringify({
        motorcycle_number: prevPlate,
        clear_motorcycle: !prevPlate,
        application_type: snapshot.prevAppType || '',
        application_id: snapshot.prevAppId || '',
        assigned_apps: snapshot.prevAssignedApps || '{}',
      }),
      timeoutMs: 15000,
    });
    return true;
  } catch {
    return false;
  }
}
