import React, { useRef, useState } from 'react';
import {
  Dimensions,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { MultiAppKey, PerAppTargetSummary } from '../../../../utils/assignedAppsHelper';
import { homeScreenStyles as styles } from './homeScreenStyles';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const KEETA_LOGO = require('../../../../../assets/images/platforms/keeta.png');
const NINJA_LOGO = require('../../../../../assets/images/platforms/ninja.png');
const HUNGER_LOGO = require('../../../../../assets/images/platforms/HungerStation.png');

interface BrandPalette {
  logo: any;
  accent: string;
  surface: string;
  surfaceBorder: string;
  track: string;
  cardBorder: string;
}

function getBrandPalette(appKey: MultiAppKey, isDarkMode: boolean): BrandPalette {
  if (appKey === 'ninja') {
    return {
      logo: NINJA_LOGO,
      accent: '#00C2C7',
      surface: isDarkMode ? 'rgba(0, 194, 199, 0.10)' : '#f0fdfa',
      surfaceBorder: isDarkMode ? 'rgba(0, 194, 199, 0.24)' : '#ccfbf1',
      track: isDarkMode ? 'rgba(0, 194, 199, 0.18)' : '#cffafe',
      cardBorder: isDarkMode ? 'rgba(0, 194, 199, 0.38)' : '#99f6e4',
    };
  }
  if (appKey === 'keeta') {
    return {
      logo: KEETA_LOGO,
      accent: '#00B884',
      surface: isDarkMode ? 'rgba(0, 184, 132, 0.10)' : '#f0fdf4',
      surfaceBorder: isDarkMode ? 'rgba(0, 184, 132, 0.24)' : '#bbf7d0',
      track: isDarkMode ? 'rgba(0, 184, 132, 0.18)' : '#dcfce7',
      cardBorder: isDarkMode ? 'rgba(0, 184, 132, 0.38)' : '#86efac',
    };
  }
  return {
    logo: HUNGER_LOGO,
    accent: isDarkMode ? '#FACC15' : '#6B3410',
    surface: isDarkMode ? 'rgba(250, 204, 21, 0.08)' : '#fefce8',
    surfaceBorder: isDarkMode ? 'rgba(250, 204, 21, 0.22)' : '#fef08a',
    track: isDarkMode ? 'rgba(250, 204, 21, 0.18)' : '#fef9c3',
    cardBorder: isDarkMode ? 'rgba(250, 204, 21, 0.36)' : '#fde047',
  };
}

interface HomeMultiAppTargetDeckProps {
  apps: PerAppTargetSummary[];
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  t: any;
  setParentScrollEnabled?: (enabled: boolean) => void;
}

export const HomeMultiAppTargetDeck: React.FC<HomeMultiAppTargetDeckProps> = React.memo(({
  apps,
  colors,
  isDarkMode,
  isRTL,
  t,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [containerWidth, setContainerWidth] = useState(SCREEN_WIDTH - 32);
  const pagerRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  const total = apps.length;
  const safeIdx = total > 0 ? Math.min(currentIndex, total - 1) : 0;
  const rowDir = isRTL ? 'row-reverse' : 'row';

  const scrollToPage = (idx: number) => {
    const clamped = Math.max(0, Math.min(total - 1, idx));
    setCurrentIndex(clamped);
    pagerRef.current?.scrollTo({ x: clamped * containerWidth, animated: true });
  };

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    if (containerWidth <= 0) return;
    const page = Math.round(offsetX / containerWidth);
    if (page >= 0 && page < total && page !== currentIndex) {
      setCurrentIndex(page);
    }
  };

  return (
    <View
      style={deckStyles.outerWrap}
      onLayout={(e) => {
        const w = Math.round(e.nativeEvent.layout.width);
        if (w > 0 && Math.abs(w - containerWidth) > 2) {
          setContainerWidth(w);
        }
      }}
    >
      <ScrollView
        ref={pagerRef}
        horizontal
        pagingEnabled
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        bounces={false}
        scrollEventThrottle={16}
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={handleScrollEnd}
        style={{ width: containerWidth }}
      >
        {apps.map((app, idx) => {
          const brand = getBrandPalette(app.appKey, isDarkMode);
          const progressColor = app.achieved ? '#16a34a' : brand.accent;
          const widthPct = app.pct > 0 ? Math.min(100, Math.max(2, app.pct)) : 0;

          return (
            <View key={app.appKey} style={{ width: containerWidth, paddingHorizontal: 1 }}>
              <View
                style={[
                  deckStyles.card,
                  { backgroundColor: colors.card, borderColor: brand.cardBorder },
                ]}
              >
                <View style={styles.targetCardInner}>
                  {/* Header: Platform Logo + Monthly Target Title + Target Goal Pill */}
                  <View style={[styles.targetCardHeader, { flexDirection: rowDir }]}>
                    <View style={[styles.targetTitleGroup, { flexDirection: rowDir }]}>
                      <View style={[deckStyles.logoFrame, { borderColor: brand.surfaceBorder }]}>
                        <Image source={brand.logo} style={deckStyles.logoImg} resizeMode="cover" />
                      </View>
                      <Text style={[styles.targetCardTitle, { color: colors.textPrimary }]}>
                        {t.monthlyTarget || 'الهدف الشهري'}
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => scrollToPage((idx + 1) % total)}
                      activeOpacity={0.75}
                      style={[
                        deckStyles.goalPill,
                        { backgroundColor: brand.surface, borderColor: brand.surfaceBorder },
                      ]}
                    >
                      <Text style={[deckStyles.goalText, { color: progressColor }]}>
                        {app.target} {t.ordersUnit || 'طلب'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Balanced Two-Column Metrics Surface */}
                  <View
                    style={[
                      styles.targetMetricsSurface,
                      {
                        backgroundColor: brand.surface,
                        borderColor: brand.surfaceBorder,
                        flexDirection: rowDir,
                      },
                    ]}
                  >
                    <View style={styles.targetMetricBox}>
                      <Text style={[styles.targetMetricLabel, { color: colors.textSecondary }]} numberOfLines={1}>
                        {t.completedOrders || 'المنجز'}
                      </Text>
                      <View style={[styles.targetMetricValRow, { flexDirection: rowDir }]}>
                        <Text style={[styles.targetHeroCount, { color: colors.textPrimary }]}>
                          {app.approvedOrders}
                        </Text>
                        <Text style={[styles.targetHeroOf, { color: colors.textSecondary }]}>
                          {t.ordersUnit || 'طلب'}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.targetMetricDivider, { backgroundColor: brand.surfaceBorder }]} />

                    <View style={styles.targetMetricBox}>
                      <Text style={[styles.targetMetricLabel, { color: colors.textSecondary }]} numberOfLines={1}>
                        {app.achieved ? (t.statusLabel || 'الحالة') : (t.remainingLabel || 'المتبقي')}
                      </Text>
                      {app.achieved ? (
                        <View style={[styles.targetMetricValRow, { flexDirection: rowDir }]}>
                          <Ionicons name="checkmark-circle" size={18} color="#16a34a" />
                          <Text style={[styles.targetAchievedMini, { color: '#16a34a' }]} numberOfLines={1}>
                            {t.achievedShort || 'تم التحقيق'}
                          </Text>
                        </View>
                      ) : (
                        <View style={[styles.targetMetricValRow, { flexDirection: rowDir }]}>
                          <Text style={[styles.targetHeroCount, { color: progressColor }]}>
                            {app.remaining}
                          </Text>
                          <Text style={[styles.targetHeroOf, { color: colors.textSecondary }]}>
                            {t.ordersUnit || 'طلب'}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {/* Progress Bar */}
                  <View style={[styles.targetProgressRow, { flexDirection: rowDir }]}>
                    <View style={[styles.progressBarTrack, { backgroundColor: brand.track }]}>
                      <View
                        style={[
                          styles.progressBarFill,
                          {
                            width: `${widthPct}%`,
                            backgroundColor: progressColor,
                            alignSelf: isRTL ? 'flex-end' : 'flex-start',
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.targetEndPct, { color: progressColor }]} numberOfLines={1}>
                      {app.pct}%
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Clean Minimal Pagination Dots */}
      <View style={deckStyles.dotsRow}>
        {apps.map((a, idx) => {
          const active = idx === safeIdx;
          const brand = getBrandPalette(a.appKey, isDarkMode);
          return (
            <TouchableOpacity
              key={a.appKey}
              onPress={() => scrollToPage(idx)}
              activeOpacity={0.75}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
              style={[
                deckStyles.dot,
                {
                  width: active ? 22 : 7,
                  backgroundColor: active
                    ? brand.accent
                    : isDarkMode
                      ? 'rgba(255,255,255,0.2)'
                      : '#cbd5e1',
                },
              ]}
            />
          );
        })}
      </View>
    </View>
  );
});

const deckStyles = StyleSheet.create({
  outerWrap: {
    marginBottom: 14,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1.2,
    padding: 16,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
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
  goalPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  goalText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  dotsRow: {
    flexDirection: 'row',
    marginTop: 10,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 7,
    borderRadius: 999,
  },
});
