import React, { useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  PanResponder,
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
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.2;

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
  setParentScrollEnabled,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const appsLengthRef = useRef(apps.length);
  appsLengthRef.current = apps.length;

  const position = useRef(new Animated.ValueXY()).current;

  const onSwipeComplete = (direction: 'right' | 'left') => {
    position.setValue({ x: 0, y: 0 });
    const len = appsLengthRef.current;
    if (len > 1) {
      setCurrentIndex((prev) =>
        direction === 'left' ? (prev + 1) % len : (prev - 1 + len) % len
      );
    }
  };

  const resetPosition = () => {
    Animated.spring(position, {
      toValue: { x: 0, y: 0 },
      friction: 6,
      tension: 45,
      useNativeDriver: false,
    }).start(() => setParentScrollEnabled?.(true));
  };

  const forceSwipe = (direction: 'right' | 'left') => {
    const x = direction === 'right' ? SCREEN_WIDTH + 60 : -SCREEN_WIDTH - 60;
    Animated.timing(position, {
      toValue: { x, y: 10 },
      duration: 180,
      useNativeDriver: false,
    }).start(() => {
      setParentScrollEnabled?.(true);
      onSwipeComplete(direction);
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => {
        const horiz = Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy);
        if (horiz) setParentScrollEnabled?.(false);
        return horiz;
      },
      onMoveShouldSetPanResponderCapture: (_, g) => {
        const horiz = Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2;
        if (horiz) setParentScrollEnabled?.(false);
        return horiz;
      },
      onPanResponderGrant: () => setParentScrollEnabled?.(false),
      onPanResponderMove: (_, g) => position.setValue({ x: g.dx, y: g.dy * 0.06 }),
      onPanResponderRelease: (_, g) => {
        if (g.dx > SWIPE_THRESHOLD) forceSwipe('right');
        else if (g.dx < -SWIPE_THRESHOLD) forceSwipe('left');
        else resetPosition();
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderTerminate: () => {
        setParentScrollEnabled?.(true);
        resetPosition();
      },
    })
  ).current;

  const rotate = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH * 1.5, 0, SCREEN_WIDTH * 1.5],
    outputRange: ['-12deg', '0deg', '12deg'],
  });

  const frontCardAnimStyle: any = {
    transform: [{ translateX: position.x }, { translateY: position.y }, { rotate }],
  };

  const total = apps.length;
  const safeIdx = total > 0 ? currentIndex % total : 0;
  const maxStack = Math.min(total, 3);
  const rowDir = isRTL ? 'row-reverse' : 'row';

  const renderCardBody = (app: PerAppTargetSummary, isFront: boolean) => {
    const brand = getBrandPalette(app.appKey, isDarkMode);
    const progressColor = app.achieved ? '#16a34a' : brand.accent;
    const widthPct = app.pct > 0 ? Math.min(100, Math.max(2, app.pct)) : 0;

    return (
      <View style={styles.targetCardInner}>
        {/* Header: Authentic Platform Logo + Monthly Target Title + Clean Counter */}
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
            onPress={() => isFront && forceSwipe('left')}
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

        {/* Balanced Two-Column Metrics Surface Tinted with Platform Brand Color */}
        <View
          style={[
            styles.targetMetricsSurface,
            { backgroundColor: brand.surface, borderColor: brand.surfaceBorder, flexDirection: rowDir },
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
    );
  };

  const deckItems = [];
  for (let i = 0; i < maxStack; i++) {
    const idx = (safeIdx + i) % total;
    deckItems.push({ app: apps[idx], depth: i, isFront: i === 0 });
  }

  return (
    <View style={deckStyles.outerWrap}>
      <View style={[deckStyles.deckWrap, { paddingBottom: (maxStack - 1) * 10 }]}>
        {deckItems.reverse().map((item) => {
          const brand = getBrandPalette(item.app.appKey, isDarkMode);
          if (item.isFront) {
            return (
              <Animated.View
                key={`front-${item.app.appKey}`}
                {...panResponder.panHandlers}
                style={[
                  deckStyles.frontCard,
                  frontCardAnimStyle,
                  { backgroundColor: colors.card, borderColor: brand.cardBorder },
                ]}
              >
                {renderCardBody(item.app, true)}
              </Animated.View>
            );
          }
          const scale = 1 - item.depth * 0.04;
          const translateY = item.depth * 10;
          const opacity = Math.max(0.55, 1 - item.depth * 0.22);
          return (
            <View
              key={`back-${item.app.appKey}-${item.depth}`}
              pointerEvents="none"
              style={[
                deckStyles.backCard,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  opacity,
                  zIndex: 10 - item.depth,
                  transform: [{ translateY }, { scale }],
                },
              ]}
            >
              {renderCardBody(item.app, false)}
            </View>
          );
        })}
      </View>

      {/* Clean Minimal Pagination Dots (Zero ugly text labels!) */}
      <View style={[deckStyles.dotsRow, { flexDirection: rowDir }]}>
        {apps.map((a, idx) => {
          const active = idx === safeIdx;
          const brand = getBrandPalette(a.appKey, isDarkMode);
          return (
            <TouchableOpacity
              key={a.appKey}
              onPress={() => setCurrentIndex(idx)}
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
  deckWrap: {
    position: 'relative',
  },
  frontCard: {
    borderRadius: 20,
    borderWidth: 1.2,
    padding: 16,
    zIndex: 20,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  backCard: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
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
