import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  PanResponder,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ThemeColors } from '../../../../types/delegate';
import { CustodyDayData, CustodyLogItem } from '../../../../shared/services/custodyApi';
import { toArabicDigits, formatArabicNumber } from '../../../../utils/formatters';
import { ahdaNetCustodyCardStyles as styles } from './ahdaNetCustodyCardStyles';

interface AhdaNetCustodyCardProps {
  currentDay: CustodyDayData | null;
  effectiveOpeningBalance: number;
  custodyAddedLogs: CustodyLogItem[];
  colors: ThemeColors;
  isDarkMode: boolean;
  selectedDate?: string;
  onPressCard: () => void;
  onPressManageLogs: () => void;
  onSwipePrevDay?: () => void;
  onSwipeNextDay?: () => void;
  onPressDatePicker?: () => void;
  onResetToToday?: () => void;
}

const ARABIC_DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const ARABIC_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];

interface DateRelativeInfo {
  label: 'اليوم' | 'أمس' | 'غداً' | 'قادم' | null;
  type: 'today' | 'yesterday' | 'future' | 'past';
}

const getRelativeDateInfo = (dateStr?: string | null): DateRelativeInfo => {
  if (!dateStr) return { label: null, type: 'past' };

  const today = new Date();
  const todayY = today.getFullYear();
  const todayM = today.getMonth() + 1;
  const todayD = today.getDate();
  const todayStr = `${todayY}-${String(todayM).padStart(2, '0')}-${String(todayD).padStart(2, '0')}`;

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yestY = yesterday.getFullYear();
  const yestM = yesterday.getMonth() + 1;
  const yestD = yesterday.getDate();
  const yesterdayStr = `${yestY}-${String(yestM).padStart(2, '0')}-${String(yestD).padStart(2, '0')}`;

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomY = tomorrow.getFullYear();
  const tomM = tomorrow.getMonth() + 1;
  const tomD = tomorrow.getDate();
  const tomorrowStr = `${tomY}-${String(tomM).padStart(2, '0')}-${String(tomD).padStart(2, '0')}`;

  if (dateStr === todayStr) {
    return { label: 'اليوم', type: 'today' };
  }
  if (dateStr === yesterdayStr) {
    return { label: 'أمس', type: 'yesterday' };
  }
  if (dateStr === tomorrowStr) {
    return { label: 'غداً', type: 'future' };
  }
  if (dateStr > todayStr) {
    return { label: 'قادم', type: 'future' };
  }
  return { label: null, type: 'past' };
};

const formatSimpleDate = (dateStr?: string | null): string => {
  if (!dateStr) return '';
  const parts = dateStr.split('-').map(Number);
  if (parts.length === 3 && !parts.some(isNaN)) {
    const [y, m, d] = parts;
    const dateObj = new Date(y, m - 1, d);
    const dayName = ARABIC_DAYS[dateObj.getDay()] || '';
    const monthName = ARABIC_MONTHS[m - 1] || '';
    return `${dayName}، ${toArabicDigits(d)} ${monthName} ${toArabicDigits(y)}`;
  }
  return toArabicDigits(dateStr);
};

const AhdaNetCustodyCardComponent: React.FC<AhdaNetCustodyCardProps> = ({
  currentDay,
  effectiveOpeningBalance,
  custodyAddedLogs,
  colors,
  isDarkMode,
  selectedDate,
  onPressCard,
  onPressManageLogs,
  onSwipePrevDay,
  onSwipeNextDay,
  onPressDatePicker,
  onResetToToday,
}) => {
  const activeDate = selectedDate || currentDay?.date;
  const custodyTotalAvailable = effectiveOpeningBalance + (currentDay?.added_amount ?? 0);
  const spentPct = custodyTotalAvailable > 0
    ? Math.min(100, Math.round(((currentDay?.total_expenses ?? 0) / custodyTotalAvailable) * 100))
    : 0;

  const panX = useRef(new Animated.Value(0)).current;
  const callbacksRef = useRef({ onSwipePrevDay, onSwipeNextDay });
  useEffect(() => {
    callbacksRef.current = { onSwipePrevDay, onSwipeNextDay };
  });

  const lastDateTapRef = useRef<number>(0);
  const dateTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (dateTapTimerRef.current) {
        clearTimeout(dateTapTimerRef.current);
      }
    };
  }, []);

  const handleDateTouch = () => {
    const now = Date.now();
    const DOUBLE_TAP_WINDOW = 280;

    if (now - lastDateTapRef.current < DOUBLE_TAP_WINDOW) {
      if (dateTapTimerRef.current) {
        clearTimeout(dateTapTimerRef.current);
        dateTapTimerRef.current = null;
      }
      lastDateTapRef.current = 0;
      onResetToToday?.();
    } else {
      lastDateTapRef.current = now;
      if (dateTapTimerRef.current) {
        clearTimeout(dateTapTimerRef.current);
      }
      dateTapTimerRef.current = setTimeout(() => {
        dateTapTimerRef.current = null;
        lastDateTapRef.current = 0;
        onPressDatePicker?.();
      }, DOUBLE_TAP_WINDOW);
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return (
          Math.abs(gestureState.dx) > 15 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.5
        );
      },
      onPanResponderGrant: () => {
        panX.stopAnimation();
      },
      onPanResponderMove: (_, gestureState) => {
        const clampedX = Math.max(-80, Math.min(80, gestureState.dx * 0.45));
        panX.setValue(clampedX);
      },
      onPanResponderRelease: (_, gestureState) => {
        const SWIPE_THRESHOLD = 45;
        if (gestureState.dx > SWIPE_THRESHOLD) {
          // Swiped right -> Next day (اليوم التالي / بعده) with subtle haptic vibration
          try {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          } catch (_) {}
          Animated.spring(panX, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 6,
            speed: 16,
          }).start();
          callbacksRef.current.onSwipeNextDay?.();
        } else if (gestureState.dx < -SWIPE_THRESHOLD) {
          // Swiped left -> Previous day (اليوم السابق / قبله) with subtle haptic vibration
          try {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          } catch (_) {}
          Animated.spring(panX, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 6,
            speed: 16,
          }).start();
          callbacksRef.current.onSwipePrevDay?.();
        } else {
          Animated.spring(panX, {
            toValue: 0,
            useNativeDriver: true,
            bounciness: 6,
            speed: 16,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(panX, {
          toValue: 0,
          useNativeDriver: true,
          bounciness: 6,
          speed: 16,
        }).start();
      },
    })
  ).current;

  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const iconBg = isDarkMode ? 'rgba(16, 185, 129, 0.16)' : '#dcfce7';
  const surfaceBg = isDarkMode ? 'rgba(255, 255, 255, 0.03)' : '#f8fafc';
  const surfaceBorder = isDarkMode ? 'rgba(255, 255, 255, 0.06)' : '#eef2f7';
  const trackBg = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#e5e7eb';
  const netBalanceValue =
    currentDay?.closing_balance !== undefined &&
    currentDay?.closing_balance !== null &&
    currentDay.closing_balance !== 0
      ? currentDay.closing_balance
      : custodyTotalAvailable - (currentDay?.total_expenses ?? 0);
  const netBalanceColor = netBalanceValue < 0 ? '#dc2626' : colors.textPrimary;
  const barColor = spentPct > 85 ? '#dc2626' : colors.primary;

  const renderFormattedAmount = (
    val: number,
    mainColor: string,
    mainSize: number,
    fracSize: number,
    showZeroDecimals: boolean
  ) => {
    const safe = Number(val || 0);
    const hasFractions = Math.abs(safe % 1) > 0.0001;
    const isNegative = safe < 0;
    const absVal = Math.abs(safe);
    const [intPart, fracPart] = absVal.toFixed(2).split('.');
    const formattedInt = toArabicDigits(Number(intPart).toLocaleString('en-US'));
    const showFrac = hasFractions || showZeroDecimals;

    return (
      <Text
        style={{
          fontSize: mainSize,
          fontWeight: mainSize >= 20 ? '900' : '800',
          color: mainColor,
          letterSpacing: mainSize >= 20 ? -0.4 : 0,
        }}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.78}
      >
        {isNegative ? '-' : ''}
        {formattedInt}
        {showFrac ? (
          <Text
            style={{
              fontSize: fracSize,
              fontWeight: '700',
              color: hasFractions ? mainColor : colors.textSecondary,
              opacity: hasFractions ? 0.9 : 0.65,
            }}
          >
            .{toArabicDigits(fracPart)}
          </Text>
        ) : null}
      </Text>
    );
  };

  return (
    <Animated.View
      style={{ transform: [{ translateX: panX }] }}
      {...panResponder.panHandlers}
    >
      <TouchableOpacity
        style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={onPressCard}
        activeOpacity={0.9}
      >
        {/* Top Header: Prominent Calendar + Date | Net Balance */}
        <View style={styles.headerRow}>
          {!!activeDate ? (
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                handleDateTouch();
              }}
              activeOpacity={0.75}
              style={styles.titleGroup}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
                <Ionicons name="calendar-outline" size={20} color={iconInk} />
              </View>
              <Text style={[styles.dateText, { color: colors.textPrimary }]} numberOfLines={1}>
                {formatSimpleDate(activeDate)}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.titleGroup}>
              <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
                <Ionicons name="calendar-outline" size={20} color={iconInk} />
              </View>
            </View>
          )}

          <View style={styles.balanceBox}>
            <View style={styles.balanceRow}>
              <Image
                source={require('../../../../../assets/images/symbols/saudi_riyal.webp')}
                style={{ width: 18, height: 18, tintColor: netBalanceColor }}
                resizeMode="contain"
              />
              {renderFormattedAmount(netBalanceValue, netBalanceColor, 23, 13.5, true)}
            </View>
          </View>
        </View>

        {/* Clean 4-Metric Surface (Exact Supervisor DashboardHeroCard style) */}
        <View style={[styles.metricsSurface, { backgroundColor: surfaceBg, borderColor: surfaceBorder }]}>
          <View style={styles.metricCol}>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]} numberOfLines={1}>أمس</Text>
            {renderFormattedAmount(effectiveOpeningBalance, colors.textPrimary, 13.5, 10, false)}
          </View>

          <View style={[styles.metricDivider, { backgroundColor: colors.border }]} />

          <View style={styles.metricCol}>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]} numberOfLines={1}>المضافة</Text>
            {renderFormattedAmount(currentDay?.added_amount ?? 0, '#16a34a', 13.5, 10, false)}
          </View>

          <View style={[styles.metricDivider, { backgroundColor: colors.border }]} />

          <View style={styles.metricCol}>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]} numberOfLines={1}>الإجمالي</Text>
            {renderFormattedAmount(custodyTotalAvailable, colors.textPrimary, 13.5, 10, false)}
          </View>

          <View style={[styles.metricDivider, { backgroundColor: colors.border }]} />

          <View style={styles.metricCol}>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]} numberOfLines={1}>المصاريف</Text>
            {renderFormattedAmount(currentDay?.total_expenses ?? 0, '#dc2626', 13.5, 10, false)}
          </View>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressRow}>
          <View style={[styles.progressTrack, { backgroundColor: trackBg }]}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.max(3, spentPct)}%`, backgroundColor: barColor },
              ]}
            />
          </View>
          <Text style={[styles.progressPct, { color: spentPct > 85 ? '#dc2626' : colors.primary }]}>
            {toArabicDigits(spentPct)}٪
          </Text>
        </View>

        {/* Full-Width Seamless Footer Slot (Always rendered for fixed card height across all days) */}
        {custodyAddedLogs.length > 0 || (currentDay?.added_amount ?? 0) > 0 ? (
          <TouchableOpacity
            style={[styles.footerAction, { borderTopColor: colors.border }]}
            onPress={(e) => {
              e.stopPropagation();
              onPressManageLogs();
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="trash-outline" size={14} color="#ef4444" />
            <Text style={[styles.footerActionText, { color: '#ef4444' }]}>
              {custodyAddedLogs.length > 0
                ? `حذف العهدة المضافة (${toArabicDigits(custodyAddedLogs.length)})`
                : 'حذف العهدة المضافة'}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={[styles.footerAction, { borderTopColor: colors.border }]}>
            <Text style={[styles.footerActionText, { color: colors.textSecondary, opacity: 0.75 }]}>
              لا توجد عهدة
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

export const AhdaNetCustodyCard = React.memo(AhdaNetCustodyCardComponent);
