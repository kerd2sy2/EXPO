import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { MultiAppKey, PerAppTargetSummary } from '../../../../utils/assignedAppsHelper';
import { homeScreenStyles as styles } from './homeScreenStyles';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const LAST_APP_STORAGE_KEY = '@aams_home_target_last_app_v2';
const APP_SORT_ORDER: Record<string, number> = { ninja: 0, keeta: 1, hunger: 2 };
let lastSelectedAppKeyMemory: MultiAppKey | null = null;

const KEETA_LOGO = require('../../../../../assets/images/platforms/keeta.png');
const NINJA_LOGO = require('../../../../../assets/images/platforms/ninja.png');
const HUNGER_LOGO = require('../../../../../assets/images/platforms/HungerStation.png');

function getBrandAccent(appKey: MultiAppKey, isDarkMode: boolean): { logo: any; accent: string } {
  if (appKey === 'ninja') {
    return { logo: NINJA_LOGO, accent: isDarkMode ? '#22d3ee' : '#0891b2' };
  }
  if (appKey === 'keeta') {
    return { logo: KEETA_LOGO, accent: isDarkMode ? '#34d399' : '#059669' };
  }
  return { logo: HUNGER_LOGO, accent: isDarkMode ? '#fbbf24' : '#b45309' };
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
  apps: rawApps,
  colors,
  isDarkMode,
  isRTL,
  t,
}) => {
  const apps = useMemo(
    () =>
      [...rawApps].sort(
        (a, b) => (APP_SORT_ORDER[a.appKey] ?? 99) - (APP_SORT_ORDER[b.appKey] ?? 99)
      ),
    [rawApps]
  );

  const [currentIndex, setCurrentIndex] = useState(() => {
    if (lastSelectedAppKeyMemory) {
      const found = apps.findIndex((a) => a.appKey === lastSelectedAppKeyMemory);
      if (found >= 0) return found;
    }
    return 0;
  });
  const [containerWidth, setContainerWidth] = useState(SCREEN_WIDTH - 32);
  const pagerRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const initializedWidthRef = useRef(0);

  const total = apps.length;
  const safeIdx = total > 0 ? Math.min(currentIndex, total - 1) : 0;
  const rowDir = isRTL ? 'row-reverse' : 'row';

  const persistSelectedIndex = (idx: number) => {
    const key = apps[idx]?.appKey;
    if (!key) return;
    lastSelectedAppKeyMemory = key;
    AsyncStorage.setItem(LAST_APP_STORAGE_KEY, key).catch(() => {});
  };

  const toScrollPage = (realIdx: number) => (isRTL ? total - realIdx : realIdx + 1);

  // Hydrate persisted app card on cold start
  useEffect(() => {
    if (lastSelectedAppKeyMemory || total <= 1) return;
    let active = true;
    AsyncStorage.getItem(LAST_APP_STORAGE_KEY)
      .then((stored) => {
        if (!active || !stored) return;
        const found = apps.findIndex((a) => a.appKey === stored);
        if (found >= 0) {
          lastSelectedAppKeyMemory = apps[found].appKey;
          setCurrentIndex(found);
          requestAnimationFrame(() => {
            pagerRef.current?.scrollTo({ x: toScrollPage(found) * containerWidth, animated: false });
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [apps, total, containerWidth, isRTL]);

  // Keep user on their same app card even if apps array refreshes/reorders
  useEffect(() => {
    if (!lastSelectedAppKeyMemory || total <= 1) return;
    const found = apps.findIndex((a) => a.appKey === lastSelectedAppKeyMemory);
    if (found >= 0 && found !== currentIndex) {
      setCurrentIndex(found);
      requestAnimationFrame(() => {
        pagerRef.current?.scrollTo({ x: toScrollPage(found) * containerWidth, animated: false });
      });
    }
  }, [apps, total, containerWidth, isRTL]);

  // Circular loop slides ordered physically to match RTL (Right->Left) or LTR (Left->Right)
  const loopedSlides = useMemo(() => {
    const visualApps = isRTL ? [...apps].reverse() : apps;
    if (total <= 1) return visualApps.map((app, i) => ({ app, key: `real-${app.appKey}-${i}` }));
    return [
      { app: visualApps[total - 1], key: `clone-head-${visualApps[total - 1].appKey}` },
      ...visualApps.map((app) => ({ app, key: `real-${app.appKey}` })),
      { app: visualApps[0], key: `clone-tail-${visualApps[0].appKey}` },
    ];
  }, [apps, total, isRTL]);

  // Position at current real page whenever width is measured
  useEffect(() => {
    if (total <= 1 || containerWidth <= 0) return;
    if (initializedWidthRef.current === containerWidth) return;
    initializedWidthRef.current = containerWidth;
    requestAnimationFrame(() => {
      pagerRef.current?.scrollTo({ x: toScrollPage(safeIdx) * containerWidth, animated: false });
    });
  }, [containerWidth, total, safeIdx, isRTL]);

  const scrollToRealIndex = (realIdx: number) => {
    if (total <= 1) return;
    const clamped = ((realIdx % total) + total) % total;
    setCurrentIndex(clamped);
    persistSelectedIndex(clamped);
    pagerRef.current?.scrollTo({ x: toScrollPage(clamped) * containerWidth, animated: true });
  };

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (total <= 1 || containerWidth <= 0) return;
    const rawPage = Math.round(e.nativeEvent.contentOffset.x / containerWidth);
    if (rawPage === 0) {
      // Wrapped past leftmost visual slide -> jump to rightmost real slide
      const nextReal = isRTL ? 0 : total - 1;
      setCurrentIndex(nextReal);
      persistSelectedIndex(nextReal);
      pagerRef.current?.scrollTo({ x: total * containerWidth, animated: false });
    } else if (rawPage === total + 1) {
      // Wrapped past rightmost visual slide -> jump to leftmost real slide
      const nextReal = isRTL ? total - 1 : 0;
      setCurrentIndex(nextReal);
      persistSelectedIndex(nextReal);
      pagerRef.current?.scrollTo({ x: containerWidth, animated: false });
    } else {
      const nextReal = isRTL ? total - rawPage : rawPage - 1;
      if (nextReal >= 0 && nextReal < total) {
        setCurrentIndex(nextReal);
        persistSelectedIndex(nextReal);
      }
    }
  };

  const surfaceBg = isDarkMode ? 'rgba(255, 255, 255, 0.04)' : '#f8f9fa';
  const surfaceBorder = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#e5e7eb';
  const trackBg = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#eceef2';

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
        onMomentumScrollEnd={handleMomentumEnd}
        contentContainerStyle={{ flexDirection: 'row' }}
        style={{ width: containerWidth, direction: 'ltr' }}
      >
        {loopedSlides.map(({ app, key }) => {
          const brand = getBrandAccent(app.appKey, isDarkMode);
          const progressColor = app.achieved ? '#16a34a' : brand.accent;
          const widthPct = app.pct > 0 ? Math.min(100, Math.max(2, app.pct)) : 0;

          return (
            <View key={key} style={{ width: containerWidth, paddingHorizontal: 1 }}>
              <View
                style={[
                  deckStyles.card,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <View style={styles.targetCardInner}>
                  {/* Header: Platform Logo + Prominent App Name + Monthly Target Subtitle */}
                  <View style={[styles.targetCardHeader, { flexDirection: rowDir }]}>
                    <View style={[styles.targetTitleGroup, { flexDirection: rowDir }]}>
                      <View style={[deckStyles.logoFrame, { borderColor: colors.border }]}>
                        <Image source={brand.logo} style={deckStyles.logoImg} resizeMode="cover" />
                      </View>
                      <View style={[deckStyles.titleStack, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                        <Text
                          style={[deckStyles.appNameTitle, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}
                          numberOfLines={1}
                        >
                          {app.label}
                        </Text>
                        <Text
                          style={[deckStyles.targetSubLabel, { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}
                          numberOfLines={1}
                        >
                          {t.monthlyTarget || 'الهدف الشهري'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Calm Neutral Two-Column Metrics Surface */}
                  <View
                    style={[
                      styles.targetMetricsSurface,
                      { backgroundColor: surfaceBg, borderColor: surfaceBorder, flexDirection: rowDir },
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

                    <View style={[styles.targetMetricDivider, { backgroundColor: surfaceBorder }]} />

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
                          <Text style={[styles.targetHeroCount, { color: colors.textPrimary }]}>
                            {app.remaining}
                          </Text>
                          <Text style={[styles.targetHeroOf, { color: colors.textSecondary }]}>
                            {t.ordersUnit || 'طلب'}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {/* Progress Bar — Subtle Brand Accent Only Here */}
                  <View style={[styles.targetProgressRow, { flexDirection: rowDir }]}>
                    <View style={[styles.progressBarTrack, { backgroundColor: trackBg }]}>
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

      {/* Clean Minimal Pagination Dots (RTL: Ninja on right -> Keeta -> Hunger) */}
      <View style={[deckStyles.dotsRow, { flexDirection: rowDir }]}>
        {apps.map((a, idx) => {
          const active = idx === safeIdx;
          const brand = getBrandAccent(a.appKey, isDarkMode);
          return (
            <TouchableOpacity
              key={a.appKey}
              onPress={() => scrollToRealIndex(idx)}
              activeOpacity={0.75}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
              style={[
                deckStyles.dot,
                {
                  width: active ? 20 : 6,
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
    marginBottom: 20,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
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
  dotsRow: {
    flexDirection: 'row',
    marginTop: 9,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 6,
    borderRadius: 999,
  },
});
