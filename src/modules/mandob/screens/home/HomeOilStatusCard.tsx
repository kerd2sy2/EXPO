import React, { useEffect, useState } from 'react';
import { View, Text, DeviceEventEmitter, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { EmployeeProfile, Language, ThemeColors, WorkSession } from '../../../../types/delegate';
import { workApi } from '../../../../services/shift/work';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import { SaudiMotorcyclePlate } from '../../../../components/ui/SaudiMotorcyclePlate';
import { parseAssignedPlateInfo } from '../../../../features/plate-scanner/services/plateOcrService';
import { OIL_LABELS } from './oilStatusLabels';
import { homeOilStatusStyles as styles } from './homeOilStatusStyles';
import { syncOilChangeReminder } from '../../../../services/shift/oilReminder';
import { OilStatusSnapshot, oilSnapshotCache } from './oilStatusCache';
import { OilChangeHistoryModal } from './OilChangeHistoryModal';

const BROKEN_CYCLE_DAYS = 4;
const DEFAULT_KM_INTERVAL = 1000;
const CAR_KM_INTERVAL = 10000;

interface HomeOilStatusCardProps {
  employee: EmployeeProfile;
  activeSession: WorkSession | null;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang?: Language;
}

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

/**
 * Displays remaining kilometers or remaining days (5-day cycle for broken odometers) until the next oil change.
 */
export const HomeOilStatusCard: React.FC<HomeOilStatusCardProps> = React.memo(({
  employee,
  activeSession,
  colors,
  isDarkMode,
  isRTL,
  lang = 'ar',
}) => {
  const bike = (activeSession?.motorcycle_number || employee?.motorcycle_number || '').trim();
  const cacheKey = employee?.id && bike ? `${employee.id}:${bike.toUpperCase()}` : '';
  const [snapshot, setSnapshot] = useState<OilStatusSnapshot | null>(() =>
    cacheKey ? oilSnapshotCache.get(cacheKey) ?? null : null
  );
  const [loading, setLoading] = useState(() => Boolean(cacheKey && !oilSnapshotCache.has(cacheKey)));
  const [refreshTick, setRefreshTick] = useState(0);
  const [historyVisible, setHistoryVisible] = useState(false);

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

  return (
    <ModuleErrorBoundary moduleName="كرت متابعة غيار الزيت" colors={colors}>
      <TouchableOpacity
        activeOpacity={0.88}
        disabled={!hasBike}
        onPress={() => setHistoryVisible(true)}
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: isRedZone ? 'rgba(239, 68, 68, 0.45)' : colors.border,
          },
        ]}
      >
        {/* Header: Icon + Title + Small Cycle Text on Left */}
        <View style={[styles.headerRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <View style={[styles.iconBox, { backgroundColor: accentBg }]}>
            <MaterialCommunityIcons
              name={isUrgent ? 'oil-temperature' : 'oil'}
              size={20}
              color={isDarkMode ? '#f5f5f5' : '#212121'}
            />
          </View>
          <View style={[styles.titleCol, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
            <Text
              style={[styles.titleText, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}
              numberOfLines={1}
            >
              {labels.title}
            </Text>
          </View>
          {hasBike && snapshot && subMetric ? (
            <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 3 }}>
              <Text style={[styles.cycleCornerText, { color: colors.textSecondary }]} numberOfLines={1}>
                {subMetric}
              </Text>
              <Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={14} color={colors.textSecondary} />
            </View>
          ) : (
            <Text style={[styles.cycleCornerText, { color: colors.textSecondary }]} numberOfLines={1}>
              {labels.everyKm(DEFAULT_KM_INTERVAL.toLocaleString('en-US'))}
            </Text>
          )}
        </View>

        {!hasBike ? (
          <>
            <View
              style={[
                styles.bodySurface,
                styles.emptyBodySurface,
                { backgroundColor: surfaceBg, borderColor: surfaceBorder },
              ]}
            >
              <MaterialCommunityIcons
                name="motorbike-off"
                size={24}
                color={colors.textSecondary}
              />
              <Text style={[styles.emptyTitleText, { color: colors.textPrimary }]} numberOfLines={1}>
                {labels.noBikeAssigned}
              </Text>
              <Text style={[styles.emptySubText, { color: colors.textSecondary }]} numberOfLines={1}>
                {labels.noBikeSub}
              </Text>
            </View>

            <View style={[styles.segmentsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              {segmentMilestones.map((label, idx) => (
                <View key={idx} style={styles.segmentCol}>
                  <View style={[styles.segmentTrack, { backgroundColor: trackBg }]} />
                  <Text
                    style={[styles.segmentTickText, { color: colors.textSecondary, opacity: 0.55 }]}
                    numberOfLines={1}
                  >
                    {label}
                  </Text>
                </View>
              ))}
            </View>
          </>
        ) : loading && !snapshot ? (
          <>
            <View
              style={[
                styles.bodySurface,
                {
                  backgroundColor: surfaceBg,
                  borderColor: surfaceBorder,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              <View style={[styles.statsCol, { alignItems: isRTL ? 'flex-end' : 'flex-start', gap: 6 }]}>
                <View style={[styles.skeletonBarSm, { backgroundColor: trackBg }]} />
                <View style={[styles.skeletonBarLg, { backgroundColor: trackBg }]} />
                <View style={[styles.skeletonBarMd, { backgroundColor: trackBg }]} />
              </View>
              {hasPlateVisual ? (
                <View style={styles.plateHolder} pointerEvents="none">
                  <SaudiMotorcyclePlate
                    digits={plateDigits}
                    letters={plateLetters}
                    editable={false}
                    isDarkMode={false}
                    scale={0.42}
                  />
                </View>
              ) : null}
            </View>
            <View style={[styles.segmentsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              {segmentMilestones.map((label, idx) => (
                <View key={idx} style={styles.segmentCol}>
                  <View style={[styles.segmentTrack, { backgroundColor: trackBg }]} />
                  <Text
                    style={[styles.segmentTickText, { color: colors.textSecondary, opacity: 0.55 }]}
                    numberOfLines={1}
                  >
                    {label}
                  </Text>
                </View>
              ))}
            </View>
          </>
        ) : snapshot ? (
          <>
            {/* Inner Body: Clean Oil Stats + Readable Saudi Plate */}
            <View
              style={[
                styles.bodySurface,
                {
                  backgroundColor: surfaceBg,
                  borderColor: surfaceBorder,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              <View style={[styles.statsCol, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                <Text style={[styles.statCaption, { color: colors.textSecondary }]} numberOfLines={1}>
                  {labels.remainingLabel}
                </Text>
                <Text style={[styles.remainingBigValue, { color: accentColor }]} numberOfLines={1}>
                  {remainingValue}
                </Text>
                <View style={[styles.drivenInlineRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                  <Ionicons name="speedometer-outline" size={13} color={colors.textSecondary} />
                  <Text style={[styles.drivenInlineText, { color: colors.textSecondary }]} numberOfLines={1}>
                    {isBroken ? labels.passedLabel : labels.drivenLabel}:{' '}
                    <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>
                      {drivenValue}
                    </Text>
                  </Text>
                </View>
              </View>

              {hasPlateVisual ? (
                <View style={styles.plateHolder} pointerEvents="none">
                  <SaudiMotorcyclePlate
                    digits={plateDigits}
                    letters={plateLetters}
                    editable={false}
                    isDarkMode={false}
                    scale={0.42}
                  />
                </View>
              ) : null}
            </View>

            {/* 5-Segment Oil Progress Bars (1000/5 = 200km bike, 10000/5 = 2000km car) */}
            <View style={[styles.segmentsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              {[0, 1, 2, 3, 4].map((idx) => {
                const segStart = idx * segmentStep;
                const fillPct = Math.min(
                  100,
                  Math.max(0, ((elapsedAmount - segStart) / segmentStep) * 100)
                );
                return (
                  <View key={idx} style={styles.segmentCol}>
                    <View style={[styles.segmentTrack, { backgroundColor: trackBg }]}>
                      {fillPct > 0 ? (
                        <View
                          style={[
                            styles.segmentFill,
                            {
                              backgroundColor: accentColor,
                              width: `${fillPct}%`,
                              alignSelf: isRTL ? 'flex-end' : 'flex-start',
                            },
                          ]}
                        />
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.segmentTickText,
                        { color: fillPct >= 100 ? accentColor : colors.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {segmentMilestones[idx]}
                    </Text>
                  </View>
                );
              })}
            </View>

            {isUrgent ? (
              <View
                style={[
                  styles.urgentBanner,
                  {
                    backgroundColor: isDarkMode ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2',
                    flexDirection: isRTL ? 'row-reverse' : 'row',
                  },
                ]}
              >
                <Ionicons name="alert-circle" size={15} color="#ef4444" />
                <Text
                  style={[styles.urgentText, { textAlign: isRTL ? 'right' : 'left' }]}
                  numberOfLines={2}
                >
                  {mainMessage}
                </Text>
              </View>
            ) : null}
          </>
        ) : (
          <>
            <View
              style={[
                styles.bodySurface,
                styles.emptyBodySurface,
                { backgroundColor: surfaceBg, borderColor: surfaceBorder },
              ]}
            >
              <Text style={[styles.emptyTitleText, { color: colors.textSecondary }]} numberOfLines={1}>
                {remainingValue}
              </Text>
            </View>
            <View style={[styles.segmentsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              {segmentMilestones.map((label, idx) => (
                <View key={idx} style={styles.segmentCol}>
                  <View style={[styles.segmentTrack, { backgroundColor: trackBg }]} />
                  <Text
                    style={[styles.segmentTickText, { color: colors.textSecondary, opacity: 0.55 }]}
                    numberOfLines={1}
                  >
                    {label}
                  </Text>
                </View>
              ))}
            </View>
          </>
        )}
      </TouchableOpacity>
      <OilChangeHistoryModal
        visible={historyVisible}
        onClose={() => setHistoryVisible(false)}
        employee={employee}
        bike={bike}
        snapshot={snapshot}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        lang={lang}
      />
    </ModuleErrorBoundary>
  );
});
