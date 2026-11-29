import React, { useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { PerAppTargetSummary } from '../../../../utils/assignedAppsHelper';
import { homeScreenStyles as styles } from './homeScreenStyles';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.2;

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
    outputRange: ['-14deg', '0deg', '14deg'],
  });

  const frontCardAnimStyle: any = {
    transform: [{ translateX: position.x }, { translateY: position.y }, { rotate }],
  };

  const total = apps.length;
  const safeIdx = total > 0 ? currentIndex % total : 0;
  const maxStack = Math.min(total, 3);
  const trackBg = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#f5e6dc';
  const surfaceBg = isDarkMode ? 'rgba(255, 255, 255, 0.04)' : '#fff7f2';
  const surfaceBorder = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#f2e2d7';

  const renderCardBody = (app: PerAppTargetSummary, isFront: boolean) => {
    const progressColor = app.achieved ? '#16a34a' : app.color;
    const iconBg = app.achieved
      ? isDarkMode ? 'rgba(22, 163, 74, 0.16)' : '#dcfce7'
      : app.color + '1c';
    const widthPct = app.pct > 0 ? Math.min(100, Math.max(2, app.pct)) : 0;

    return (
      <View style={styles.targetCardInner}>
        <View style={[styles.targetCardHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <View style={[styles.targetTitleGroup, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View style={[styles.targetIconBox, { backgroundColor: iconBg }]}>
              <Ionicons
                name={app.achieved ? 'trophy-outline' : 'flag-outline'}
                size={18}
                color={progressColor}
              />
            </View>
            <Text style={[styles.targetCardTitle, { color: colors.textPrimary }]}>
              {t.monthlyTarget || 'الهدف الشهري'} • {app.label}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => isFront && forceSwipe('left')}
            activeOpacity={0.7}
            style={[
              deckStyles.counterPill,
              { backgroundColor: app.color + '1c', borderColor: app.color + '66' },
            ]}
          >
            <Text style={[deckStyles.counterText, { color: app.color }]}>
              {safeIdx + 1} / {total}
            </Text>
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.targetMetricsSurface,
            { backgroundColor: surfaceBg, borderColor: surfaceBorder, flexDirection: isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          <View style={styles.targetMetricBox}>
            <Text style={[styles.targetMetricLabel, { color: colors.textSecondary }]} numberOfLines={1}>
              {t.completedOrders || 'المنجز'}
            </Text>
            <View style={[styles.targetMetricValRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Text style={[styles.targetHeroCount, { color: colors.textPrimary }]}>{app.approvedOrders}</Text>
              <Text style={[styles.targetHeroOf, { color: colors.textSecondary }]}>{t.ordersUnit || 'طلب'}</Text>
            </View>
          </View>

          <View style={[styles.targetMetricDivider, { backgroundColor: surfaceBorder }]} />

          <View style={styles.targetMetricBox}>
            <Text style={[styles.targetMetricLabel, { color: colors.textSecondary }]} numberOfLines={1}>
              {app.achieved ? (t.statusLabel || 'الحالة') : (t.remainingLabel || 'المتبقي')}
            </Text>
            {app.achieved ? (
              <View style={[styles.targetMetricValRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <Ionicons name="checkmark-circle" size={18} color="#16a34a" />
                <Text style={[styles.targetAchievedMini, { color: '#16a34a' }]} numberOfLines={1}>
                  {t.achievedShort || 'تم التحقيق'}
                </Text>
              </View>
            ) : (
              <View style={[styles.targetMetricValRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <Text style={[styles.targetHeroCount, { color: progressColor }]}>{app.remaining}</Text>
                <Text style={[styles.targetHeroOf, { color: colors.textSecondary }]}>{t.ordersUnit || 'طلب'}</Text>
              </View>
            )}
          </View>
        </View>

        <View style={[styles.targetProgressRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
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
    );
  };

  const deckItems = [];
  for (let i = 0; i < maxStack; i++) {
    const idx = (safeIdx + i) % total;
    deckItems.push({ app: apps[idx], depth: i, isFront: i === 0 });
  }

  return (
    <View>
      <View style={[deckStyles.deckWrap, { paddingBottom: (maxStack - 1) * 10 }]}>
        {deckItems.reverse().map((item) => {
          if (item.isFront) {
            return (
              <Animated.View
                key={`front-${item.app.appKey}`}
                {...panResponder.panHandlers}
                style={[
                  deckStyles.frontCard,
                  frontCardAnimStyle,
                  { backgroundColor: colors.card, borderColor: item.app.color + '55' },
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

      {/* Subtle App Dots / Quick Tap Switcher */}
      <View style={[deckStyles.dotsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        {apps.map((a, idx) => {
          const active = idx === safeIdx;
          return (
            <TouchableOpacity
              key={a.appKey}
              onPress={() => setCurrentIndex(idx)}
              activeOpacity={0.75}
              style={[
                deckStyles.dotChip,
                {
                  backgroundColor: active ? a.color + '20' : 'transparent',
                  borderColor: active ? a.color : colors.border,
                },
              ]}
            >
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: a.color }} />
              <Text style={{ fontSize: 11, fontWeight: '800', color: active ? a.color : colors.textSecondary }}>
                {a.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
});

const deckStyles = StyleSheet.create({
  deckWrap: {
    position: 'relative',
  },
  frontCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    zIndex: 20,
    elevation: 3,
  },
  backCard: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
  },
  counterPill: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  counterText: {
    fontSize: 11,
    fontWeight: '800',
  },
  dotsRow: {
    marginTop: 10,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  dotChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});
