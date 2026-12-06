import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { MultiAppKey, PerAppTargetSummary } from '../../../../utils/assignedAppsHelper';
import { ModuleErrorBoundary } from '../../../../components/error-boundaries/ModuleErrorBoundary';
import { homeScreenStyles as styles } from './homeScreenStyles';
import { HomeMultiAppTargetDeck } from './HomeMultiAppTargetDeck';
import { AAMS_BUTTON_GRADIENT } from '../../../../constants/delegateTheme';

const SINGLE_APP_LOGOS: Partial<Record<MultiAppKey, any>> = {
  keeta: require('../../../../../assets/images/platforms/keeta.png'),
  ninja: require('../../../../../assets/images/platforms/ninja.png'),
  hunger: require('../../../../../assets/images/platforms/HungerStation.png'),
};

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
  const singleApp =
    appsWithOrders.length === 1
      ? appsWithOrders[0]
      : perAppTargets.length === 1
      ? perAppTargets[0]
      : null;
  const singleAppLogo = singleApp ? SINGLE_APP_LOGOS[singleApp.appKey] : null;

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
            {/* Header: App Logo + Prominent App Name + Monthly Target Subtitle */}
            <View style={[styles.targetCardHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[styles.targetTitleGroup, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                {singleAppLogo ? (
                  <View style={[localStyles.logoFrame, { borderColor: colors.border }]}>
                    <Image source={singleAppLogo} style={localStyles.logoImg} resizeMode="cover" />
                  </View>
                ) : (
                  <View style={[styles.targetIconBox, { backgroundColor: iconBg }]}>
                    <Ionicons
                      name={isTargetAchieved ? 'trophy-outline' : 'flag-outline'}
                      size={18}
                      color={isDarkMode ? '#f5f5f5' : '#212121'}
                    />
                  </View>
                )}
                {singleApp ? (
                  <View style={[localStyles.titleStack, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                    <Text
                      style={[localStyles.appNameTitle, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}
                      numberOfLines={1}
                    >
                      {singleApp.label}
                    </Text>
                    <Text
                      style={[localStyles.targetSubLabel, { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}
                      numberOfLines={1}
                    >
                      {t.monthlyTarget || 'الهدف الشهري'}
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.targetCardTitle, { color: colors.textPrimary }]}>
                    {t.monthlyTarget || 'الهدف الشهري'}
                  </Text>
                )}
              </View>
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

const localStyles = StyleSheet.create({
  logoFrame: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    overflow: 'hidden',
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  titleStack: {
    justifyContent: 'center',
    gap: 2,
  },
  appNameTitle: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800',
    includeFontPadding: false,
  },
  targetSubLabel: {
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '600',
    includeFontPadding: false,
  },
});
