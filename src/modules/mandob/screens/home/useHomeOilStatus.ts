import { useEffect, useState } from 'react';
import { EmployeeProfile, Language, WorkSession } from '../../../../types/delegate';
import { workApi } from '../../../../services/shift/work';

const BROKEN_CYCLE_DAYS = 4;
const DEFAULT_KM_INTERVAL = 1000;
const CAR_KM_INTERVAL = 10000;

interface OilSnapshot {
  needs_oil_change?: boolean;
  is_odometer_broken?: boolean;
  remaining_days?: number;
  remaining_distance?: number;
  remaining_oil_km?: number;
  distance_since_oil?: number;
  oil_change_interval?: number;
  interval?: number;
  vehicle_type?: string;
  percentage?: number;
  last_oil_change_date?: string;
}

export interface HomeOilMetricState {
  hasBike: boolean;
  loading: boolean;
  isBroken: boolean;
  isUrgent: boolean;
  isWarning: boolean;
  progressPct: number;
  label: string;
  valueText: string;
  subCaption?: string;
  urgentBannerText?: string;
}

const LABELS: Record<
  Language,
  {
    label: string;
    kmValue: (km: string) => string;
    dueValue: string;
    brokenDueValue: string;
    brokenCaption: string;
    oneDay: string;
    twoDays: string;
    manyDays: (d: number) => string;
    dueBanner: string;
    brokenDueBanner: string;
  }
> = {
  ar: {
    label: 'غيار الزيت',
    kmValue: (km) => `${km} كم`,
    dueValue: 'الآن',
    brokenDueValue: 'اليوم',
    brokenCaption: 'كل 4 أيام',
    oneDay: 'يوم واحد',
    twoDays: 'يومان',
    manyDays: (d) => `${d} أيام`,
    dueBanner: 'يجب تغيير الزيت الآن — تواصل مع المشرف',
    brokenDueBanner: 'اليوم موعد تغيير الزيت للدباب',
  },
  en: {
    label: 'Oil Change',
    kmValue: (km) => `${km} KM`,
    dueValue: 'Due',
    brokenDueValue: 'Today',
    brokenCaption: '4-day cycle',
    oneDay: '1 day',
    twoDays: '2 days',
    manyDays: (d) => `${d}d`,
    dueBanner: 'Oil change due now — contact supervisor',
    brokenDueBanner: 'Oil change is due today',
  },
  ur: {
    label: 'آئل چینج',
    kmValue: (km) => `${km} کم`,
    dueValue: 'ابھی',
    brokenDueValue: 'آج',
    brokenCaption: 'ہر 4 دن',
    oneDay: '1 دن',
    twoDays: '2 دن',
    manyDays: (d) => `${d} دن`,
    dueBanner: 'ابھی تیل تبدیل کریں — سپروائزر سے رابطہ کریں',
    brokenDueBanner: 'آج تیل تبدیل کرنے کا دن ہے',
  },
  bn: {
    label: 'অয়েল চেঞ্জ',
    kmValue: (km) => `${km} কিমি`,
    dueValue: 'এখনই',
    brokenDueValue: 'আজ',
    brokenCaption: 'প্রতি ৪ দিন',
    oneDay: '১ দিন',
    twoDays: '২ দিন',
    manyDays: (d) => `${d} দিন`,
    dueBanner: 'এখনই তেল পরিবর্তন করুন — সুপারভাইজারকে জানান',
    brokenDueBanner: 'আজ তেল পরিবর্তনের দিন',
  },
};

function resolveBrokenRemainingDays(snap: OilSnapshot): number {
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

/**
 * Fetches and formats oil status metrics (KM cycle or 5-day broken-odometer cycle)
 * for the delegate home screen 3-column metrics strip.
 */
export function useHomeOilStatus(
  employee: EmployeeProfile,
  activeSession: WorkSession | null,
  lang: Language = 'ar'
): HomeOilMetricState {
  const bike = (activeSession?.motorcycle_number || employee?.motorcycle_number || '').trim();
  const [snapshot, setSnapshot] = useState<OilSnapshot | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    if (!employee?.id || !bike) {
      setSnapshot(null);
      return;
    }

    setLoading(true);
    (async () => {
      try {
        const res = await workApi.checkOilChange(employee.id, bike);
        if (active && res) {
          setSnapshot(res);
          setLoading(false);
          return;
        }
        const fallback = await workApi.getLastKM(employee.id, bike);
        if (active && fallback) {
          setSnapshot(fallback);
        }
      } catch {
        // Non-blocking status fetch
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [employee?.id, bike, activeSession?.id]);

  const l = LABELS[lang] || LABELS.ar;

  if (!bike) {
    return {
      hasBike: false,
      loading: false,
      isBroken: false,
      isUrgent: false,
      isWarning: false,
      progressPct: 0,
      label: l.label,
      valueText: '—',
    };
  }

  const isBroken =
    Boolean(snapshot?.is_odometer_broken) || bike.includes('7569') || bike.includes('8043');

  if (!snapshot) {
    return {
      hasBike: true,
      loading,
      isBroken,
      isUrgent: false,
      isWarning: false,
      progressPct: 0,
      label: l.label,
      valueText: '—',
      subCaption: isBroken ? l.brokenCaption : undefined,
    };
  }

  const needsOil = Boolean(snapshot.needs_oil_change);

  if (isBroken) {
    const daysLeft = resolveBrokenRemainingDays(snapshot);
    const isUrgent = needsOil || daysLeft <= 0;
    const isWarning = !isUrgent && daysLeft <= 1;
    const progressPct = isUrgent
      ? 100
      : Math.min(100, Math.max(0, Math.round(((BROKEN_CYCLE_DAYS - daysLeft) / BROKEN_CYCLE_DAYS) * 100)));
    const valueText = isUrgent
      ? l.brokenDueValue
      : daysLeft === 1
        ? l.oneDay
        : daysLeft === 2
          ? l.twoDays
          : l.manyDays(daysLeft);

    return {
      hasBike: true,
      loading: false,
      isBroken: true,
      isUrgent,
      isWarning,
      progressPct,
      label: l.label,
      valueText,
      subCaption: l.brokenCaption,
      urgentBannerText: isUrgent ? l.brokenDueBanner : undefined,
    };
  }

  const vType = String(
    snapshot.vehicle_type || activeSession?.vehicle_type || employee?.vehicle_type || ''
  )
    .trim()
    .toLowerCase();
  const isCar = vType === 'car' || vType === 'سيارة';
  const expectedInterval = isCar ? CAR_KM_INTERVAL : DEFAULT_KM_INTERVAL;
  const serverInterval = Math.round(snapshot.interval || snapshot.oil_change_interval || 0);
  const interval = serverInterval > 0 && serverInterval !== 950 ? serverInterval : expectedInterval;
  const hasDistanceSince = typeof snapshot.distance_since_oil === 'number';
  const distanceSince = hasDistanceSince
    ? Math.max(0, Math.round(snapshot.distance_since_oil!))
    : Math.max(
        0,
        Math.round(
          interval - (snapshot.remaining_distance ?? snapshot.remaining_oil_km ?? interval)
        )
      );
  const remainingKm = hasDistanceSince
    ? Math.max(0, interval - distanceSince)
    : Math.max(
        0,
        Math.round(snapshot.remaining_distance ?? snapshot.remaining_oil_km ?? interval)
      );
  const isUrgent = hasDistanceSince ? distanceSince >= interval : needsOil || remainingKm <= 0;
  const progressPct = isUrgent
    ? 100
    : Math.min(100, Math.max(0, Math.round((distanceSince / interval) * 100)));
  const isWarning = !isUrgent && (progressPct >= 80 || remainingKm <= 150);

  return {
    hasBike: true,
    loading: false,
    isBroken: false,
    isUrgent,
    isWarning,
    progressPct,
    label: l.label,
    valueText: isUrgent ? l.dueValue : l.kmValue(remainingKm.toLocaleString('en-US')),
    urgentBannerText: isUrgent ? l.dueBanner : undefined,
  };
}
