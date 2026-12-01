import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { PerAppTargetSummary } from '../../../../utils/assignedAppsHelper';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import { homeScreenStyles as styles } from './homeScreenStyles';
import { HomeMultiAppTargetDeck } from './HomeMultiAppTargetDeck';
import { AAMS_BUTTON_GRADIENT } from '../../../../constants/delegateTheme';

interface HomeTargetAndCelebrationProps {
  totalApprovedOrdersCount: number;
  monthlyTarget: number;
  isTargetAchieved: boolean;
  targetProgressPct: number;
  remainingOrdersToTarget: number;
  perAppTargets?: PerAppTargetSummary[];
  setParentScrollEnabled?: (enabled: boolean) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  t: any;
  onShowCelebration?: () => void;
}

export const HomeTargetAndCelebration: React.FC<HomeTargetAndCelebrationProps> = React.memo(({
  totalApprovedOrdersCount,
  monthlyTarget,
  isTargetAchieved,
  targetProgressPct,
  remainingOrdersToTarget,
  perAppTargets = [],
  setParentScrollEnabled,
  colors,
  isDarkMode,
  isRTL,
  t,
}) => {
  // Only show the multi-app stacked deck when the driver actually has orders in 2+ apps this month!
  const appsWithOrders = perAppTargets.filter(
    (a) => a.approvedOrders > 0 || a.pendingOrders > 0
  );
  const isMultiApp = appsWithOrders.length >= 2;

  return (
  <>
    <ModuleErrorBoundary moduleName="كرت الهدف الشهري" colors={colors}>
      {isMultiApp ? (
        <HomeMultiAppTargetDeck
          apps={appsWithOrders}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          t={t}
          setParentScrollEnabled={setParentScrollEnabled}
        />
      ) : (() => {
        const progressColor = isTargetAchieved ? '#16a34a' : (isDarkMode ? '#f5f5f5' : '#212121');
        const iconBg = isTargetAchieved
          ? isDarkMode ? 'rgba(22, 163, 74, 0.18)' : '#dcfce7'
          : isDarkMode ? 'rgba(255, 141, 76, 0.16)' : '#ffe8d9';
        const trackBg = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#eceef2';
        const surfaceBg = isDarkMode ? 'rgba(255, 255, 255, 0.04)' : '#f8f9fa';
        const surfaceBorder = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#e5e7eb';
        const progressWidthPct =
          targetProgressPct > 0 ? Math.min(100, Math.max(2, targetProgressPct)) : 0;

        return (
          <View
            style={[
              styles.unifiedSummaryCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.targetCardInner}>
            {/* Header: Tinted Icon + Title + Target Ratio */}
            <View style={[styles.targetCardHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[styles.targetTitleGroup, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <View style={[styles.targetIconBox, { backgroundColor: iconBg }]}>
                  <Ionicons
                    name={isTargetAchieved ? 'trophy-outline' : 'flag-outline'}
                    size={18}
                    color={isDarkMode ? '#f5f5f5' : '#212121'}
                  />
                </View>
                <Text style={[styles.targetCardTitle, { color: colors.textPrimary }]}>
                  {t.monthlyTarget || 'الهدف الشهري'}
                </Text>
              </View>
              <Text style={[styles.targetGoalTag, { color: colors.textSecondary }]} numberOfLines={1}>
                {monthlyTarget} {t.ordersUnit || 'طلب'}
              </Text>
            </View>

            {/* Balanced Two-Column Metrics Surface (No Empty Space) */}
            <View
              style={[
                styles.targetMetricsSurface,
                {
                  backgroundColor: surfaceBg,
                  borderColor: surfaceBorder,
                  flexDirection: isRTL ? 'row-reverse' : 'row',
                },
              ]}
            >
              <View style={styles.targetMetricBox}>
                <Text style={[styles.targetMetricLabel, { color: colors.textSecondary }]} numberOfLines={1}>
                  {t.completedOrders || 'المنجز'}
                </Text>
                <View style={[styles.targetMetricValRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                  <Text style={[styles.targetHeroCount, { color: colors.textPrimary }]}>
                    {totalApprovedOrdersCount}
                  </Text>
                  <Text style={[styles.targetHeroOf, { color: colors.textSecondary }]}>
                    {t.ordersUnit || 'طلب'}
                  </Text>
                </View>
              </View>

              <View style={[styles.targetMetricDivider, { backgroundColor: surfaceBorder }]} />

              <View style={styles.targetMetricBox}>
                <Text style={[styles.targetMetricLabel, { color: colors.textSecondary }]} numberOfLines={1}>
                  {isTargetAchieved ? (t.statusLabel || 'الحالة') : (t.remainingLabel || 'المتبقي')}
                </Text>
                {isTargetAchieved ? (
                  <View style={[styles.targetMetricValRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                    <Ionicons name="checkmark-circle" size={18} color="#16a34a" />
                    <Text style={[styles.targetAchievedMini, { color: '#16a34a' }]} numberOfLines={1}>
                      {t.achievedShort || 'تم التحقيق'}
                    </Text>
                  </View>
                ) : (
                  <View style={[styles.targetMetricValRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                    <Text style={[styles.targetHeroCount, { color: progressColor }]}>
                      {remainingOrdersToTarget}
                    </Text>
                    <Text style={[styles.targetHeroOf, { color: colors.textSecondary }]}>
                      {t.ordersUnit || 'طلب'}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {/* Progress Bar with Percentage at the End of the Line */}
            <View style={[styles.targetProgressRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[styles.progressBarTrack, { backgroundColor: trackBg }]}>
                <View
                  style={[
                    styles.progressBarFill,
                    isTargetAchieved
                      ? { backgroundColor: '#16a34a' }
                      : AAMS_BUTTON_GRADIENT,
                    {
                      width: `${progressWidthPct}%`,
                      alignSelf: isRTL ? 'flex-end' : 'flex-start',
                    },
                  ]}
                />
              </View>
              <Text style={[styles.targetEndPct, { color: progressColor }]} numberOfLines={1}>
                {targetProgressPct}%
              </Text>
            </View>
            </View>
          </View>
        );
      })()}
    </ModuleErrorBoundary>
  </>
  );
});
