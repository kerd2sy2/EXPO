import { useEffect, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import { EmployeeProfile, Language, ThemeColors, WorkSession } from '../../../../types/delegate';
import { workApi } from '../../../../services/shift/work';
import { parseAssignedPlateInfo } from '../../../../features/plate-scanner/services/plateOcrService';
import { OIL_LABELS } from './oilStatusLabels';
import { syncOilChangeReminder } from '../../services/oilReminder';
import { OilStatusSnapshot, oilSnapshotCache } from './oilStatusCache';

export const BROKEN_CYCLE_DAYS = 4;
export const DEFAULT_KM_INTERVAL = 1000;
export const CAR_KM_INTERVAL = 10000;

function resolveBrokenRemainingDays(snap: OilStatusSnapshot): number {
  if (typeof snap.remaining_days === 'number' && snap.remaining_days > 0) {
    return Math.min(BROKEN_CYCLE_DAYS, Math.round(snap.remaining_days));
  }
  if (snap.needs_oil_change) return 0;
  if (snap.last_oil_change_date) {
    const parsed = new Date(snap.last_oil_change_date.replace(' ', 'T'));
    if (!isNaN(parsed.getTime())) {
      const daysElapsed = (Date.now() - parsed.getTime()) / 86400000;
      return Math.max(0, Math.min(BROKEN_CYCLE_DAYS, Math.ceil(BROKEN_CYCLE_DAYS - daysElapsed)));
    }
  }
  return typeof snap.remaining_days === 'number' ? Math.max(0, snap.remaining_days) : BROKEN_CYCLE_DAYS;
}

interface UseHomeOilStatusParams {
  employee: EmployeeProfile;
  activeSession: WorkSession | null;
  colors: ThemeColors;
  isDarkMode: boolean;
  lang: Language;
}

export function useHomeOilStatus({
  employee,
  activeSession,
  colors,
  isDarkMode,
  lang,
}: UseHomeOilStatusParams) {
  const bike = (activeSession?.motorcycle_number || employee?.motorcycle_number || '').trim();
  const cacheKey = employee?.id && bike ? `${employee.id}:${bike.toUpperCase()}` : '';
  const [snapshot, setSnapshot] = useState<OilStatusSnapshot | null>(() =>
    cacheKey ? oilSnapshotCache.get(cacheKey) ?? null : null
  );
  const [loading, setLoading] = useState(() => Boolean(cacheKey && !oilSnapshotCache.has(cacheKey)));
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('AAMS_REFRESH_OIL_STATUS', () => {
      setRefreshTick((n) => n + 1);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    let active = true;
    if (!employee?.id || !bike || !cacheKey) {
      setSnapshot(null);
      setLoading(false);
      return;
    }

    const cached = oilSnapshotCache.get(cacheKey);
    if (cached) {
      setSnapshot(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    (async () => {
      try {
        const res = await workApi.checkOilChange(employee.id, bike);
        if (active && res) {
          oilSnapshotCache.set(cacheKey, res);
          setSnapshot(res);
          setLoading(false);
          return;
        }
        const fallback = await workApi.getLastKM(employee.id, bike);
        if (active && fallback) {
          oilSnapshotCache.set(cacheKey, fallback);
          setSnapshot(fallback);
        }
      } catch {
        // Non-blocking status card
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [employee?.id, bike, cacheKey, activeSession?.id, refreshTick]);

  const hasBike = Boolean(bike);
  const labels = OIL_LABELS[lang] || OIL_LABELS.ar;
  const isBroken = hasBike && (Boolean(snapshot?.is_odometer_broken) || bike.includes('7569') || bike.includes('8043'));
  const needsOil = hasBike && Boolean(snapshot?.needs_oil_change);

  let mainMessage = '';
  let subMetric = '';
  let progressPct = 0;
  let isUrgent = false;
  let isWarning = false;
  let drivenValue = '—';
  let remainingValue = '—';
  let elapsedAmount = 0;
  let totalCycle = DEFAULT_KM_INTERVAL;
  let isCarVehicle = false;

  if (snapshot) {
    if (isBroken) {
      const daysLeft = resolveBrokenRemainingDays(snapshot);
      isUrgent = needsOil || daysLeft <= 0;
      isWarning = !isUrgent && daysLeft <= 1;
      const elapsedDays = Math.max(0, BROKEN_CYCLE_DAYS - Math.max(0, daysLeft));
      elapsedAmount = isUrgent ? BROKEN_CYCLE_DAYS : elapsedDays;
      totalCycle = BROKEN_CYCLE_DAYS;
      progressPct = isUrgent ? 100 : Math.min(100, Math.max(0, Math.round((elapsedDays / BROKEN_CYCLE_DAYS) * 100)));
      mainMessage = isUrgent
        ? labels.brokenDue
        : daysLeft === 1
          ? labels.oneDay
          : daysLeft === 2
            ? labels.twoDays
            : labels.manyDays(daysLeft);
      subMetric = labels.brokenBadge;
      drivenValue = `${elapsedDays} ${labels.daysUnit}`;
      remainingValue = `${Math.max(0, daysLeft)} ${labels.daysUnit}`;
    } else {
      const vType = String(
        snapshot.vehicle_type || activeSession?.vehicle_type || employee?.vehicle_type || ''
      ).trim().toLowerCase();
      isCarVehicle = vType === 'car' || vType === 'سيارة';
      const interval = isCarVehicle ? CAR_KM_INTERVAL : DEFAULT_KM_INTERVAL;
      totalCycle = interval;
      const hasDistanceSince = typeof snapshot.distance_since_oil === 'number';
      const distanceSince = hasDistanceSince
        ? Math.max(0, Math.round(snapshot.distance_since_oil!))
        : Math.max(
            0,
            Math.round(
              interval -
                (snapshot.remaining_distance ?? snapshot.remaining_oil_km ?? interval)
            )
          );
      const remainingKm = hasDistanceSince
        ? Math.max(0, interval - distanceSince)
        : Math.max(
            0,
            Math.round(snapshot.remaining_distance ?? snapshot.remaining_oil_km ?? interval)
          );
      isUrgent = hasDistanceSince ? distanceSince >= interval : needsOil || remainingKm <= 0;
      elapsedAmount = isUrgent ? interval : distanceSince;
      progressPct = isUrgent
        ? 100
        : Math.min(100, Math.max(0, Math.round((distanceSince / interval) * 100)));
      isWarning = !isUrgent && (progressPct >= 80 || remainingKm <= (isCarVehicle ? 1500 : 150));
      mainMessage = isUrgent ? labels.dueNow : labels.kmRemaining(remainingKm.toLocaleString('en-US'));
      subMetric = labels.everyKm(interval.toLocaleString('en-US'));
      drivenValue = `${distanceSince.toLocaleString('en-US')} ${labels.kmUnit}`;
      remainingValue = `${remainingKm.toLocaleString('en-US')} ${labels.kmUnit}`;
    }
  }

  const segmentStep = totalCycle / 5;
  const segmentMilestones = [1, 2, 3, 4, 5].map((n) => {
    const val = Math.round(segmentStep * n);
    if (isBroken) return `${val}`;
    if (isCarVehicle) return `${val / 1000}k`;
    return `${val}`;
  });

  useEffect(() => {
    if (!hasBike) {
      syncOilChangeReminder({ needsOil: false, bike: '', lang }).catch(() => {});
      return;
    }
    if (!snapshot) return;
    syncOilChangeReminder({ needsOil: isUrgent, bike, lang }).catch(() => {});
  }, [hasBike, snapshot, isUrgent, bike, lang]);

  const isRedZone = isUrgent || progressPct >= 90;

  const accentColor = !hasBike
    ? colors.textSecondary
    : isRedZone
      ? '#ef4444'
      : isWarning
        ? '#f59e0b'
        : isDarkMode ? '#34d399' : '#16a34a';
  const accentBg = !hasBike
    ? isDarkMode ? 'rgba(148, 163, 184, 0.14)' : '#f3f4f6'
    : isRedZone
      ? isDarkMode ? 'rgba(239, 68, 68, 0.16)' : '#fee2e2'
      : isWarning
        ? isDarkMode ? 'rgba(245, 158, 11, 0.16)' : '#fef3c7'
        : isDarkMode ? 'rgba(16, 185, 129, 0.16)' : '#e6f9ee';
  const trackBg = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#eceef2';
  const surfaceBg = isDarkMode ? 'rgba(255, 255, 255, 0.04)' : '#f8f9fa';
  const surfaceBorder = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#e5e7eb';

  const parsedPlate = bike ? parseAssignedPlateInfo(bike) : null;
  const plateDigits = parsedPlate?.digits || bike.replace(/[^0-9]/g, '');
  const plateLetters =
    parsedPlate?.arLetters || parsedPlate?.enLetters || bike.replace(/[0-9]/g, '').trim();
  const hasPlateVisual = Boolean(plateDigits || plateLetters);

  return {
    bike,
    snapshot,
    loading,
    hasBike,
    labels,
    isBroken,
    mainMessage,
    subMetric,
    isUrgent,
    isRedZone,
    drivenValue,
    remainingValue,
    elapsedAmount,
    segmentStep,
    segmentMilestones,
    accentColor,
    accentBg,
    trackBg,
    surfaceBg,
    surfaceBorder,
    plateDigits,
    plateLetters,
    hasPlateVisual,
  };
}
