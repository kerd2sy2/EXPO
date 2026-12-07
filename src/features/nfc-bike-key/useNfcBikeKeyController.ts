import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler, Vibration } from 'react-native';
import * as Haptics from 'expo-haptics';
import { showBottomAlert } from '../../components/modals/common/ActionAlert';
import { targetApi } from '../../modules/supervisor/services/targetApi';
import { IdentifierPerformance } from '../../modules/supervisor/types/target';
import {
  DeliveryPlatformKey,
  NormalizedIdentifier,
  normalizeAndFilterIdentifiers,
  normalizePlatformKey,
  parseAssignedAppsMap,
} from '../../modules/supervisor/modals/edit-employee/helpers';
import {
  DEFAULT_DEMO_COURIERS,
  NfcBikeKeyModalProps,
  NfcBikeRecord,
  NfcCourierOption,
  NfcDeliveryAppKey,
} from './nfcBikeKeyTypes';
import {
  bindTagUidToRealEmployee,
  cancelNfcScan,
  isNfcNativeAvailable,
  resolveBikeByUid,
  saveBikeSessionConfig,
  scanNfcTagUid,
  simulateDemoCardScan,
  syncCourierBikeAssignmentToBackend,
} from './nfcBikeKeyService';
import { isRealBackendEmployeeId, recordKeyHandover } from './nfcHandoverStorage';
import { NfcSelectedAppEntry } from './NfcBikeDetailsStep';

export type ScanNotice = 'idle' | 'listening' | 'native_missing' | 'unsupported' | 'disabled' | 'error';

const toPlatformKey = (appKey?: string): DeliveryPlatformKey => {
  const norm = normalizePlatformKey(appKey || '');
  return norm !== 'unassigned' ? norm : 'hungerstation';
};

const toNfcAppKey = (platformKey: DeliveryPlatformKey): NfcDeliveryAppKey =>
  platformKey === 'hungerstation' ? 'hunger' : platformKey;

interface UseNfcBikeKeyControllerParams
  extends Pick<
    NfcBikeKeyModalProps,
    | 'visible'
    | 'onClose'
    | 'mode'
    | 'initialTagUid'
    | 'onConfirmStartShift'
    | 'onSaved'
    | 'employees'
    | 'currentEmployee'
  > {
  isEn: boolean;
  resetHeader: () => void;
}

export function useNfcBikeKeyController({
  visible,
  onClose,
  mode = 'inspect',
  initialTagUid = null,
  onConfirmStartShift,
  onSaved,
  employees,
  currentEmployee,
  isEn,
  resetHeader,
}: UseNfcBikeKeyControllerParams) {
  const [bike, setBike] = useState<NfcBikeRecord | null>(null);
  const [scanNotice, setScanNotice] = useState<ScanNotice>('idle');
  const [selectedCourier, setSelectedCourier] = useState<NfcCourierOption | null>(null);
  const [selectedApps, setSelectedApps] = useState<NfcSelectedAppEntry[]>([]);
  const [allIdentifiers, setAllIdentifiers] = useState<IdentifierPerformance[]>([]);
  const [loadingIds, setLoadingIds] = useState(false);
  const [idPickerApp, setIdPickerApp] = useState<DeliveryPlatformKey | null>(null);
  const [idSearch, setIdSearch] = useState('');
  const [manualId, setManualId] = useState('');
  const [saving, setSaving] = useState(false);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const activeRunRef = useRef(0);

  const triggerCardReadFeedback = useCallback(() => {
    Vibration.vibrate(45);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: -6, duration: 45, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 45, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -4, duration: 45, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 4, duration: 45, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 45, useNativeDriver: true }),
    ]).start();
  }, [shakeAnim]);

  const courierPool = useMemo<NfcCourierOption[]>(() => {
    const base = employees && employees.length > 0 ? employees : DEFAULT_DEMO_COURIERS;
    const seen = new Set<string>();
    const out: NfcCourierOption[] = [];
    for (const item of base) {
      if (!item?.id || !item?.name || seen.has(item.id)) continue;
      seen.add(item.id);
      out.push(item);
    }
    return out;
  }, [employees]);

  const hydrateFromRecord = useCallback(
    (rec: NfcBikeRecord) => {
      setBike(rec);
      resetHeader();

      const activeId = rec.tempDriverId || rec.defaultDriverId;
      const activeName = rec.tempDriverName || rec.defaultDriverName;
      const matchedEmp =
        courierPool.find((c) => c.id === activeId || c.name.trim() === activeName.trim()) || {
          id: activeId,
          name: activeName,
        };
      setSelectedCourier(matchedEmp);

      const appEntries: NfcSelectedAppEntry[] = [];
      const empAppsMap = parseAssignedAppsMap(
        matchedEmp.assigned_apps,
        matchedEmp.application_type,
        matchedEmp.application_id
      );
      const primaryAppKey = toPlatformKey(rec.tempAppKey || rec.defaultAppKey);
      const primaryCode = (rec.tempIdentifier || rec.defaultIdentifier || empAppsMap[primaryAppKey] || '').trim();

      appEntries.push({ appKey: primaryAppKey, code: primaryCode });
      (['keeta', 'hungerstation', 'ninja'] as DeliveryPlatformKey[]).forEach((k) => {
        if (k !== primaryAppKey && empAppsMap[k]) {
          appEntries.push({ appKey: k, code: empAppsMap[k] || '' });
        }
      });
      setSelectedApps(appEntries);
    },
    [courierPool, resetHeader]
  );

  useEffect(() => {
    if (!visible) return;
    let mounted = true;
    setLoadingIds(true);
    targetApi
      .listIdentifiers()
      .then((list) => {
        if (mounted && Array.isArray(list)) setAllIdentifiers(list);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoadingIds(false);
      });
    return () => {
      mounted = false;
    };
  }, [visible]);

  const allNormalizedIds = useMemo(
    () => normalizeAndFilterIdentifiers(allIdentifiers, 'ALL', '', (employees || []) as any),
    [allIdentifiers, employees]
  );

  const identifierByKey = useMemo(() => {
    const map = new Map<string, NormalizedIdentifier>();
    allNormalizedIds.forEach((item) => {
      if (item.code) {
        map.set(`${item.appKey}:${item.code}`, item);
        if (!map.has(item.code)) map.set(item.code, item);
      }
    });
    return map;
  }, [allNormalizedIds]);

  const pickerFilteredIds = useMemo(
    () =>
      idPickerApp
        ? normalizeAndFilterIdentifiers(allIdentifiers, idPickerApp, idSearch, (employees || []) as any)
        : [],
    [allIdentifiers, idPickerApp, idSearch, employees]
  );

  const startNfcListen = useCallback(async () => {
    const runId = ++activeRunRef.current;
    if (!isNfcNativeAvailable()) {
      setScanNotice('native_missing');
      return;
    }
    setScanNotice('listening');
    const res = await scanNfcTagUid();
    if (activeRunRef.current !== runId) return;
    if (res.ok) {
      const record = await resolveBikeByUid(res.uid, currentEmployee, employees);
      if (activeRunRef.current !== runId) return;
      hydrateFromRecord(record);
      setScanNotice('idle');
      triggerCardReadFeedback();
    } else if ('reason' in res && res.reason !== 'cancelled') {
      setScanNotice(res.reason);
    }
  }, [currentEmployee, employees, hydrateFromRecord, triggerCardReadFeedback]);

  const handleClose = useCallback(() => {
    activeRunRef.current += 1;
    void cancelNfcScan();
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (idPickerApp) {
        setIdPickerApp(null);
        return true;
      }
      handleClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, idPickerApp, handleClose]);

  useEffect(() => {
    if (!visible) {
      activeRunRef.current += 1;
      void cancelNfcScan();
      setBike(null);
      setScanNotice('idle');
      setIdPickerApp(null);
      return;
    }
    resetHeader();
    if (initialTagUid && initialTagUid.trim()) {
      const runId = ++activeRunRef.current;
      void resolveBikeByUid(initialTagUid, currentEmployee, employees).then((record) => {
        if (activeRunRef.current !== runId) return;
        hydrateFromRecord(record);
        setScanNotice('idle');
        triggerCardReadFeedback();
      });
      return () => {
        activeRunRef.current += 1;
      };
    }
    void startNfcListen();
    return () => {
      activeRunRef.current += 1;
      void cancelNfcScan();
    };
  }, [
    visible,
    initialTagUid,
    currentEmployee,
    employees,
    hydrateFromRecord,
    startNfcListen,
    resetHeader,
    triggerCardReadFeedback,
  ]);

  useEffect(() => {
    if (!visible || bike) {
      pulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.12, duration: 750, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [visible, bike, pulseAnim]);

  const handleSimulateCard = async () => {
    activeRunRef.current += 1;
    await cancelNfcScan();
    const record = await simulateDemoCardScan(currentEmployee);
    hydrateFromRecord(record);
    setScanNotice('idle');
    triggerCardReadFeedback();
  };

  const handleRescan = () => {
    setBike(null);
    resetHeader();
    void startNfcListen();
  };

  const handleRebindKeyToEmployee = async (emp: NfcCourierOption) => {
    if (!bike) return;
    const updated = await bindTagUidToRealEmployee(bike.uid, emp);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    hydrateFromRecord(updated);
  };

  const handleToggleApp = (appKey: DeliveryPlatformKey) => {
    setSelectedApps((prev) => {
      const exists = prev.some((a) => a.appKey === appKey);
      if (exists) {
        return prev.length > 1 ? prev.filter((a) => a.appKey !== appKey) : prev;
      }
      return [...prev, { appKey, code: '' }];
    });
  };

  const handleSelectIdentifier = (item: NormalizedIdentifier) => {
    if (!idPickerApp) return;
    setSelectedApps((prev) =>
      prev.map((a) => (a.appKey === idPickerApp ? { ...a, code: item.code } : a))
    );
    setIdPickerApp(null);
  };

  const handleApplyManualIdentifier = (code: string) => {
    if (idPickerApp && code.trim()) {
      setSelectedApps((prev) =>
        prev.map((a) => (a.appKey === idPickerApp ? { ...a, code: code.trim() } : a))
      );
    }
    setIdPickerApp(null);
  };

  const activeCourier: NfcCourierOption | null =
    selectedCourier || (bike ? { id: bike.defaultDriverId, name: bike.defaultDriverName } : null);
  const canSave = Boolean(bike && activeCourier);

  const handlePrimarySubmit = async () => {
    if (!bike || !activeCourier || saving) return;
    setSaving(true);
    try {
      const primaryEntry = selectedApps.find((a) => a.code.trim()) || selectedApps[0] || {
        appKey: toPlatformKey(bike.defaultAppKey),
        code: bike.defaultIdentifier,
      };
      const primaryNfcApp = toNfcAppKey(primaryEntry.appKey);
      const cleanIdent = primaryEntry.code.trim() || bike.defaultIdentifier;
      const isDiffCourier = activeCourier.id !== bike.defaultDriverId;
      const isTemporaryChange =
        isDiffCourier || primaryNfcApp !== bike.defaultAppKey || cleanIdent !== bike.defaultIdentifier;

      const tempSnapshot =
        isTemporaryChange && activeCourier.id
          ? {
              employeeId: activeCourier.id,
              prevMotorcycle: activeCourier.motorcycle_number,
              prevAppType: activeCourier.application_type,
              prevAppId: activeCourier.application_id,
              prevAssignedApps: activeCourier.assigned_apps,
            }
          : undefined;

      const handoverLog = await recordKeyHandover({
        supervisorId: currentEmployee?.id || 'supervisor',
        supervisorName: currentEmployee?.name || (isEn ? 'Supervisor' : 'المشرف'),
        bikeNumber: bike.bikeNumber,
        plateText: bike.plateText,
        tagUid: bike.uid,
        originalDriverId: bike.defaultDriverId,
        originalDriverName: bike.defaultDriverName,
        assignedDriverId: activeCourier.id,
        assignedDriverName: activeCourier.name,
        appKey: primaryNfcApp,
        identifier: cleanIdent,
        isTemporaryChange,
      });

      const saved =
        (await saveBikeSessionConfig(bike.uid, {
          tempDriver: isDiffCourier ? activeCourier : null,
          appKey: primaryNfcApp,
          identifier: cleanIdent,
          tempSnapshot,
          lastHandover: handoverLog,
        })) || bike;

      let linkedAnyIdentifier = false;
      if (isRealBackendEmployeeId(activeCourier.id)) {
        const appsWithCodes = selectedApps.filter((a) => a.code.trim());
        for (const entry of appsWithCodes) {
          const match =
            identifierByKey.get(`${entry.appKey}:${entry.code}`) ||
            identifierByKey.get(entry.code);
          const identKey = match?.id || entry.code.trim();
          if (identKey) {
            try {
              await targetApi.linkIdentifierEmployee(identKey, activeCourier.id);
              linkedAnyIdentifier = true;
            } catch {
              // Fallback to employee update below
            }
          }
        }
      }

      const syncRes = await syncCourierBikeAssignmentToBackend({
        employeeId: activeCourier.id,
        plateText: saved.plateText,
        appKey: primaryNfcApp,
        identifier: cleanIdent,
        existingAssignedApps: activeCourier.assigned_apps,
      });

      const synced = syncRes.synced || linkedAnyIdentifier;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      onSaved?.(saved, synced);
      handleClose();

      if (mode === 'start-shift-verify') {
        onConfirmStartShift?.(saved);
      } else {
        setTimeout(() => {
          showBottomAlert({
            type: 'success',
            title: isEn ? 'Key Handover Recorded' : 'تم تأكيد تسليم المفتاح',
            message: synced
              ? isEn
                ? `Recorded at ${handoverLog.handedOverRiyadhTime} and linked to ${activeCourier.name} for today's orders.`
                : `تم تسجيل التسليم (${handoverLog.handedOverRiyadhTime}) وربط الدباب والمعرّف بالمندوب (${activeCourier.name}) لطلبات اليوم.`
              : isEn
                ? `Handover recorded locally at ${handoverLog.handedOverRiyadhTime}.`
                : `تم تسجيل وقت التسليم (${handoverLog.handedOverRiyadhTime}) محلياً بنجاح.`,
          });
        }, 160);
      }
    } finally {
      setSaving(false);
    }
  };

  return {
    bike,
    scanNotice,
    courierPool,
    activeCourier,
    setSelectedCourier,
    selectedApps,
    identifierByKey,
    loadingIds,
    idPickerApp,
    setIdPickerApp,
    idSearch,
    setIdSearch,
    manualId,
    setManualId,
    pickerFilteredIds,
    saving,
    canSave,
    pulseAnim,
    shakeAnim,
    handleClose,
    handleSimulateCard,
    handleRescan,
    handleRebindKeyToEmployee,
    handleToggleApp,
    handleSelectIdentifier,
    handleApplyManualIdentifier,
    handlePrimarySubmit,
  };
}
