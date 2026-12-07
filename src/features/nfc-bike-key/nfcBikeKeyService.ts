import { NativeModules, Platform, TurboModuleRegistry } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { parsePlateComponents, toEnglishDigits } from '@shared/utils/plateUtils';
import { apiRequest } from '../../services/api';
import {
  DEFAULT_DEMO_BIKES,
  NfcBikeRecord,
  NfcCourierOption,
  NfcCourierSnapshot,
  NfcDeliveryAppKey,
  NfcHandoverLogEntry,
} from './nfcBikeKeyTypes';
import {
  isRealBackendEmployeeId,
  markHandoverReturned,
  restoreEmployeeSnapshotToBackend,
} from './nfcHandoverStorage';
import {
  buildRecordFromRealEmployee,
  pickBestRealEmployeeForTag,
} from './nfcEmployeeResolver';

const NFC_STORE_KEY = '@aams_nfc_bike_key_store_v1';

interface NfcStorePayload {
  records: Record<string, NfcBikeRecord>;
  nextBikeIdx: number;
}

type NfcManagerModule = {
  default: {
    start: () => Promise<void>;
    isSupported: () => Promise<boolean>;
    isEnabled: () => Promise<boolean>;
    requestTechnology: (tech: any, options?: any) => Promise<any>;
    getTag: () => Promise<{ id?: string | null } | null>;
    cancelTechnologyRequest: () => Promise<void>;
  };
  NfcTech: {
    IsoDep: string;
    NfcA: string;
    NfcB: string;
    NfcV: string;
  };
};

let cachedNfcMod: NfcManagerModule | null | undefined;

function hasNativeNfcModule(): boolean {
  if (Platform.OS === 'web') return false;
  try {
    if (typeof TurboModuleRegistry?.get === 'function' && TurboModuleRegistry.get('NfcManager')) {
      return true;
    }
  } catch {}
  return Boolean(NativeModules?.NfcManager);
}

function loadNfcModule(): NfcManagerModule | null {
  if (cachedNfcMod !== undefined) return cachedNfcMod;
  if (!hasNativeNfcModule()) {
    cachedNfcMod = null;
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('react-native-nfc-manager') as NfcManagerModule;
    cachedNfcMod = mod?.default ? mod : null;
  } catch {
    cachedNfcMod = null;
  }
  return cachedNfcMod;
}

function normalizeTagUid(tag: any): string {
  if (!tag) return '';
  if (typeof tag.id === 'string' && tag.id.trim()) {
    return tag.id.trim().toUpperCase();
  }
  if (Array.isArray(tag.id) && tag.id.length > 0) {
    return tag.id
      .map((b: number) => (Number(b) & 0xff).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  }
  return '';
}

export function isNfcNativeAvailable(): boolean {
  return Boolean(loadNfcModule());
}

/** Returns today's date in Riyadh time (UTC+3) as YYYY-MM-DD. */
export function getTodayRiyadhDate(): string {
  const riyadhMs = Date.now() + 3 * 60 * 60 * 1000;
  const d = new Date(riyadhMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function maskNfcUid(uid: string): string {
  const clean = (uid || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (clean.length <= 4) return clean || 'NFC';
  return `•••• ${clean.slice(-4)}`;
}

export type NfcScanResult =
  | { ok: true; uid: string }
  | { ok: false; reason: 'native_missing' | 'unsupported' | 'disabled' | 'cancelled' | 'error' };

/**
 * Reads ONLY the hardware tag UID (`tag.id`) from an NFC tag / contactless card.
 * NEVER sends EMV/payment APDUs or reads PAN/track data.
 */
export async function scanNfcTagUid(): Promise<NfcScanResult> {
  const mod = loadNfcModule();
  if (!mod) return { ok: false, reason: 'native_missing' };
  const { default: NfcManager, NfcTech } = mod;
  try {
    const supported = await NfcManager.isSupported();
    if (!supported) return { ok: false, reason: 'unsupported' };
    await NfcManager.start();
    if (Platform.OS === 'android') {
      const enabled = await NfcManager.isEnabled();
      if (!enabled) return { ok: false, reason: 'disabled' };
    }

    await NfcManager.requestTechnology(
      [NfcTech.IsoDep, NfcTech.NfcA, NfcTech.NfcB, NfcTech.NfcV],
      { alertMessage: 'قرّب مفتاح الدباب أو الكارت من الهاتف' }
    );

    const tag = await NfcManager.getTag();
    const rawUid = normalizeTagUid(tag);
    if (!rawUid) return { ok: false, reason: 'error' };
    return { ok: true, uid: rawUid };
  } catch (err: any) {
    const msg = String(err?.message || err || '').toLowerCase();
    if (msg.includes('cancel') || msg.includes('user')) {
      return { ok: false, reason: 'cancelled' };
    }
    return { ok: false, reason: 'error' };
  } finally {
    await NfcManager.cancelTechnologyRequest().catch(() => {});
  }
}

export async function cancelNfcScan(): Promise<void> {
  const mod = loadNfcModule();
  if (!mod) return;
  await mod.default.cancelTechnologyRequest().catch(() => {});
}

async function readStore(): Promise<NfcStorePayload> {
  try {
    const raw = await AsyncStorage.getItem(NFC_STORE_KEY);
    if (!raw) return { records: {}, nextBikeIdx: 0 };
    const parsed = JSON.parse(raw) as Partial<NfcStorePayload>;
    return {
      records: parsed?.records && typeof parsed.records === 'object' ? parsed.records : {},
      nextBikeIdx: typeof parsed?.nextBikeIdx === 'number' ? parsed.nextBikeIdx : 0,
    };
  } catch {
    return { records: {}, nextBikeIdx: 0 };
  }
}

async function writeStore(store: NfcStorePayload): Promise<void> {
  try {
    await AsyncStorage.setItem(NFC_STORE_KEY, JSON.stringify(store));
  } catch {}
}

function hydrateRecordDefaults(raw: NfcBikeRecord): NfcBikeRecord {
  const parsed = parsePlateComponents(raw.plateText || '');
  return {
    ...raw,
    plateDigits: raw.plateDigits || parsed.digits || '4821',
    plateLetters: raw.plateLetters || parsed.letters || 'أ ب ج',
    defaultAppKey: raw.defaultAppKey || 'hunger',
    defaultIdentifier: raw.defaultIdentifier || `ID-${raw.plateDigits || '4821'}`,
  };
}

function stripTempFields(record: NfcBikeRecord): NfcBikeRecord {
  const {
    tempDriverId: _id,
    tempDriverName: _name,
    tempAppKey: _app,
    tempIdentifier: _ident,
    tempAssignedDate: _dt,
    tempSnapshot: _snap,
    ...rest
  } = record;
  return rest;
}

function normalizeRecordForToday(record: NfcBikeRecord, today: string): { rec: NfcBikeRecord; changed: boolean } {
  const hydrated = hydrateRecordDefaults(record);
  const hadHydration =
    hydrated.plateDigits !== record.plateDigits ||
    hydrated.plateLetters !== record.plateLetters ||
    hydrated.defaultAppKey !== record.defaultAppKey ||
    hydrated.defaultIdentifier !== record.defaultIdentifier;

  if (hydrated.tempAssignedDate && hydrated.tempAssignedDate !== today) {
    return { rec: stripTempFields(hydrated), changed: true };
  }
  return { rec: hydrated, changed: hadHydration };
}

export async function resolveBikeByUid(
  uid: string,
  fallbackDriver?: NfcCourierOption | null,
  realEmployees?: NfcCourierOption[]
): Promise<NfcBikeRecord> {
  const normalizedUid = uid.trim().toUpperCase();
  const today = getTodayRiyadhDate();
  const store = await readStore();
  const realList = (realEmployees || []).filter((e) => e?.id && e?.name && !String(e.id).startsWith('demo-'));

  if (realList.length > 0) {
    const existing = store.records[normalizedUid];
    if (existing) {
      const { rec } = normalizeRecordForToday(existing, today);
      const liveMatch = realList.find((e) => e.id === rec.defaultDriverId);
      if (liveMatch) {
        const hydrated = buildRecordFromRealEmployee(normalizedUid, liveMatch, rec);
        store.records[normalizedUid] = hydrated;
        await writeStore(store);
        return hydrated;
      }
    }

    const picked = pickBestRealEmployeeForTag(realList, store.records, normalizedUid);
    const created = buildRecordFromRealEmployee(normalizedUid, picked, existing);
    store.records[normalizedUid] = created;
    await writeStore(store);
    return created;
  }

  if (store.records[normalizedUid]) {
    const { rec, changed } = normalizeRecordForToday(store.records[normalizedUid], today);
    if (changed) {
      store.records[normalizedUid] = rec;
      await writeStore(store);
    }
    return rec;
  }

  const template = DEFAULT_DEMO_BIKES[store.nextBikeIdx % DEFAULT_DEMO_BIKES.length];
  const created: NfcBikeRecord = {
    uid: normalizedUid,
    ...template,
    defaultDriverId: fallbackDriver?.id || template.defaultDriverId,
    defaultDriverName: fallbackDriver?.name || template.defaultDriverName,
  };

  store.records[normalizedUid] = created;
  store.nextBikeIdx += 1;
  await writeStore(store);
  return created;
}

export async function bindTagUidToRealEmployee(
  uid: string,
  emp: NfcCourierOption
): Promise<NfcBikeRecord> {
  const normalizedUid = uid.trim().toUpperCase();
  const store = await readStore();
  const existing = store.records[normalizedUid];
  const updated = buildRecordFromRealEmployee(normalizedUid, emp, undefined);
  if (existing?.lastHandover) {
    updated.lastHandover = existing.lastHandover;
  }
  store.records[normalizedUid] = updated;
  await writeStore(store);
  return updated;
}

let simCardCursor = 0;
const SIM_DEMO_UIDS = ['04A1B2C3D4', '04E5F60718', '0491A2B3C4', '0477D8E9F0'];

export async function simulateDemoCardScan(
  fallbackDriver?: NfcCourierOption | null
): Promise<NfcBikeRecord> {
  const uid = SIM_DEMO_UIDS[simCardCursor % SIM_DEMO_UIDS.length];
  simCardCursor += 1;
  return resolveBikeByUid(uid, fallbackDriver);
}

export async function assignTemporaryDriverForToday(
  uid: string,
  driver: NfcCourierOption
): Promise<NfcBikeRecord | null> {
  const normalizedUid = uid.trim().toUpperCase();
  const store = await readStore();
  const existing = store.records[normalizedUid];
  if (!existing) return null;

  const updated: NfcBikeRecord = {
    ...hydrateRecordDefaults(existing),
    tempDriverId: driver.id,
    tempDriverName: driver.name,
    tempAssignedDate: getTodayRiyadhDate(),
  };
  store.records[normalizedUid] = updated;
  await writeStore(store);
  return updated;
}

export async function saveBikeSessionConfig(
  uid: string,
  config: {
    tempDriver?: NfcCourierOption | null;
    appKey: NfcDeliveryAppKey;
    identifier: string;
    tempSnapshot?: NfcCourierSnapshot;
    lastHandover?: NfcHandoverLogEntry;
  }
): Promise<NfcBikeRecord | null> {
  const normalizedUid = uid.trim().toUpperCase();
  const store = await readStore();
  const existing = store.records[normalizedUid];
  if (!existing) return null;

  const base = hydrateRecordDefaults(existing);
  const cleanIdent = config.identifier.trim() || base.defaultIdentifier;
  const hasTempChanges =
    Boolean(config.tempDriver) ||
    config.appKey !== base.defaultAppKey ||
    cleanIdent !== base.defaultIdentifier;

  const updated: NfcBikeRecord = {
    ...stripTempFields(base),
    ...(config.tempDriver
      ? { tempDriverId: config.tempDriver.id, tempDriverName: config.tempDriver.name }
      : {}),
    ...(config.appKey !== base.defaultAppKey ? { tempAppKey: config.appKey } : {}),
    ...(cleanIdent !== base.defaultIdentifier ? { tempIdentifier: cleanIdent } : {}),
    ...(hasTempChanges ? { tempAssignedDate: getTodayRiyadhDate() } : {}),
    ...(hasTempChanges && config.tempSnapshot ? { tempSnapshot: config.tempSnapshot } : {}),
    ...(config.lastHandover ? { lastHandover: config.lastHandover } : {}),
  };

  store.records[normalizedUid] = updated;
  await writeStore(store);
  return updated;
}

export async function revertExpiredOrEndedShift(uid?: string): Promise<NfcBikeRecord | null> {
  const store = await readStore();
  if (uid) {
    const normalizedUid = uid.trim().toUpperCase();
    const existing = store.records[normalizedUid];
    if (!existing) return null;
    if (existing.tempSnapshot) {
      await restoreEmployeeSnapshotToBackend(existing.tempSnapshot);
    }
    const returnedLog = await markHandoverReturned(normalizedUid);
    const reverted: NfcBikeRecord = {
      ...stripTempFields(hydrateRecordDefaults(existing)),
      ...(returnedLog ? { lastHandover: returnedLog } : existing.lastHandover ? { lastHandover: existing.lastHandover } : {}),
    };
    store.records[normalizedUid] = reverted;
    await writeStore(store);
    return reverted;
  }

  let mutated = false;
  for (const key of Object.keys(store.records)) {
    const rec = store.records[key];
    const hasTemp = Boolean(
      rec.tempDriverId || rec.tempDriverName || rec.tempAppKey || rec.tempIdentifier || rec.tempAssignedDate || rec.tempSnapshot
    );
    const isHandedOver = rec.lastHandover?.status === 'handed_over';
    if (hasTemp || isHandedOver) {
      if (rec.tempSnapshot) {
        await restoreEmployeeSnapshotToBackend(rec.tempSnapshot);
      }
      const returnedLog = await markHandoverReturned(key);
      store.records[key] = {
        ...stripTempFields(hydrateRecordDefaults(rec)),
        ...(returnedLog ? { lastHandover: returnedLog } : rec.lastHandover ? { lastHandover: rec.lastHandover } : {}),
      };
      mutated = true;
    }
  }
  if (mutated) {
    await writeStore(store);
  }
  return null;
}

export async function revertAllTempDriversOnShiftEnd(): Promise<void> {
  await revertExpiredOrEndedShift();
}

export interface NfcBackendSyncResult {
  synced: boolean;
  reason?: 'demo' | 'error';
  message?: string;
}

function toBackendDeliveryAppKey(appKey: NfcDeliveryAppKey): string {
  return appKey === 'hunger' ? 'hungerstation' : appKey;
}

/**
 * Syncs Supervisor's NFC bike plate, delivery app, and identifier update directly to
 * `PUT /employees/:id` so Mandob receives the changes automatically on app open.
 * Gracefully falls back when using demo couriers or offline.
 */
export async function syncCourierBikeAssignmentToBackend(params: {
  employeeId?: string | null;
  plateText: string;
  appKey: NfcDeliveryAppKey;
  identifier: string;
  existingAssignedApps?: string | null;
}): Promise<NfcBackendSyncResult> {
  const empId = (params.employeeId || '').trim();
  if (!isRealBackendEmployeeId(empId)) {
    return { synced: false, reason: 'demo' };
  }

  const backendAppKey = toBackendDeliveryAppKey(params.appKey);
  const cleanIdent = toEnglishDigits((params.identifier || '').trim());
  const cleanPlate = (params.plateText || '').trim();

  let appsMap: Record<string, string> = {};
  if (params.existingAssignedApps && params.existingAssignedApps.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(params.existingAssignedApps);
      if (parsed && typeof parsed === 'object') {
        appsMap = { ...parsed };
      }
    } catch {}
  }
  if (cleanIdent) {
    appsMap[backendAppKey] = cleanIdent;
  }

  try {
    await apiRequest(`/employees/${empId}`, {
      method: 'PUT',
      body: JSON.stringify({
        motorcycle_number: cleanPlate,
        application_type: backendAppKey,
        application_id: cleanIdent,
        assigned_apps: JSON.stringify(appsMap),
      }),
      timeoutMs: 15000,
    });
    return { synced: true };
  } catch (err: any) {
    return {
      synced: false,
      reason: 'error',
      message: err?.message || 'تعذر الاتصال بالخادم، تم الحفظ محلياً فقط.',
    };
  }
}
