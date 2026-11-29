import React, { useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Language, ThemeColors, WorkSession } from '../../../../types/delegate';
import {
  MONDAY_DAY_OFF_TARGET,
  computePrecedingTueToSunOrders,
  toLocalDateKey,
} from '../../../../utils/attendanceCalendarHelper';

interface WorkingDaysSheetProps {
  visible: boolean;
  onClose: () => void;
  historySessions: WorkSession[];
  activeSession: WorkSession | null;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang: Language;
}

type DayStatus = 'attended' | 'absent' | 'leave' | 'none';

interface StatusTone {
  bg: string;
  border: string;
  text: string;
  dot: string;
}

function getStatusTones(isDarkMode: boolean): Record<'attended' | 'absent' | 'leave', StatusTone> {
  if (isDarkMode) {
    return {
      attended: {
        bg: 'rgba(34, 197, 94, 0.16)',
        border: 'rgba(34, 197, 94, 0.32)',
        text: '#86efac',
        dot: '#4ade80',
      },
      absent: {
        bg: 'rgba(239, 68, 68, 0.16)',
        border: 'rgba(239, 68, 68, 0.32)',
        text: '#fca5a5',
        dot: '#f87171',
      },
      leave: {
        bg: 'rgba(59, 130, 246, 0.16)',
        border: 'rgba(59, 130, 246, 0.32)',
        text: '#93c5fd',
        dot: '#60a5fa',
      },
    };
  }
  return {
    attended: {
      bg: '#dcfce7',
      border: '#bbf7d0',
      text: '#15803d',
      dot: '#4ade80',
    },
    absent: {
      bg: '#fee2e2',
      border: '#fecaca',
      text: '#b91c1c',
      dot: '#f87171',
    },
    leave: {
      bg: '#dbeafe',
      border: '#bfdbfe',
      text: '#1d4ed8',
      dot: '#60a5fa',
    },
  };
}

const SHEET_COPY: Record<
  Language,
  {
    title: string;
    dayUnit: string;
    ordersUnit: string;
    activeShift: string;
    noDays: string;
    presentLabel: string;
    absentLabel: string;
    leaveLabel: string;
    weekdays: string[];
  }
> = {
  ar: {
    title: 'أيام العمل هذا الشهر',
    dayUnit: 'يوم',
    ordersUnit: 'طلب',
    activeShift: 'دوام قائم الآن',
    noDays: 'لم يتم تسجيل أيام عمل هذا الشهر بعد',
    presentLabel: 'حضور',
    absentLabel: 'غياب',
    leaveLabel: 'إجازة',
    weekdays: ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'],
  },
  en: {
    title: 'Working Days This Month',
    dayUnit: 'days',
    ordersUnit: 'orders',
    activeShift: 'Active shift',
    noDays: 'No working days recorded this month yet',
    presentLabel: 'Present',
    absentLabel: 'Absent',
    leaveLabel: 'Day Off',
    weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  },
  ur: {
    title: 'اس ماہ کے کام کے دن',
    dayUnit: 'دن',
    ordersUnit: 'آرڈر',
    activeShift: 'جاری شفٹ',
    noDays: 'اس ماہ ابھی تک کوئی کام کا دن درج نہیں ہوا',
    presentLabel: 'حاضری',
    absentLabel: 'غیر حاضری',
    leaveLabel: 'چھٹی',
    weekdays: ['اتوار', 'پیر', 'منگل', 'بدھ', 'جمعرات', 'جمعہ', 'ہفتہ'],
  },
  bn: {
    title: 'এই মাসের কাজের দিন',
    dayUnit: 'দিন',
    ordersUnit: 'অর্ডার',
    activeShift: 'চলমান শিফট',
    noDays: 'এই মাসে এখনো কোনো কাজের দিন রেকর্ড হয়নি',
    presentLabel: 'উপস্থিত',
    absentLabel: 'অনুপস্থিত',
    leaveLabel: 'ছুটি',
    weekdays: ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'],
  },
};

export const WorkingDaysSheet: React.FC<WorkingDaysSheetProps> = ({
  visible,
  onClose,
  historySessions,
  activeSession,
  colors,
  isDarkMode,
  isRTL,
  lang,
}) => {
  const insets = useSafeAreaInsets();
  const copy = SHEET_COPY[lang] || SHEET_COPY.ar;
  const locale =
    lang === 'ar' ? 'ar-SA' : lang === 'bn' ? 'bn-BD' : lang === 'ur' ? 'ur-PK' : 'en-US';

  const { monthLabel, calendarCells, workedDayList, todayDateNum, counts } = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const todayNum = now.getDate();

    const dayMap = new Map<
      number,
      { day: number; date: Date; orders: number; hasActive: boolean }
    >();

    const registerSession = (s: WorkSession | null, isActive: boolean) => {
      if (!s || s.status === 'CANCELLED' || !s.start_time) return;
      const d = new Date(s.start_time);
      if (isNaN(d.getTime()) || d.getFullYear() !== year || d.getMonth() !== month) return;
      const dayNum = d.getDate();
      const prev = dayMap.get(dayNum);
      const ord = Number(s.orders_count) || 0;
      if (prev) {
        prev.orders += ord;
        if (isActive) prev.hasActive = true;
      } else {
        dayMap.set(dayNum, { day: dayNum, date: d, orders: ord, hasActive: isActive });
      }
    };

    (historySessions || []).forEach((s) => registerSession(s, false));
    if (activeSession) registerSession(activeSession, true);

    const allSessionsForCalc = activeSession
      ? [...(historySessions || []), activeSession]
      : historySessions || [];

    const firstWeekday = new Date(year, month, 1).getDay(); // 0=Sun..6=Sat
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let presentCount = 0;
    let absentCount = 0;
    let leaveCount = 0;

    const cells: Array<{ key: string; day: number | null; status: DayStatus }> = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ key: `pad_${i}`, day: null, status: 'none' });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      let status: DayStatus = 'none';
      if (dayMap.has(d)) {
        status = 'attended';
        presentCount += 1;
      } else if (d < todayNum) {
        const dateObj = new Date(year, month, d, 12, 0, 0, 0);
        const isMonday = dateObj.getDay() === 1;
        if (isMonday) {
          const weeklyOrders = computePrecedingTueToSunOrders(
            toLocalDateKey(dateObj),
            allSessionsForCalc
          );
          if (weeklyOrders >= MONDAY_DAY_OFF_TARGET) {
            status = 'leave';
            leaveCount += 1;
          } else {
            status = 'absent';
            absentCount += 1;
          }
        } else {
          status = 'absent';
          absentCount += 1;
        }
      }
      cells.push({ key: `day_${d}`, day: d, status });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ key: `tail_${cells.length}`, day: null, status: 'none' });
    }

    const list = Array.from(dayMap.values()).sort((a, b) => b.day - a.day);
    let mLabel = `${year}-${month + 1}`;
    try {
      mLabel = now.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
    } catch {}

    return {
      monthLabel: mLabel,
      calendarCells: cells,
      workedDayList: list,
      todayDateNum: todayNum,
      counts: { present: presentCount, absent: absentCount, leave: leaveCount },
    };
  }, [historySessions, activeSession, locale]);

  if (!visible) return null;

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const surfaceBg = isDarkMode ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc';
  const surfaceBorder = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0';

  const weeks: Array<typeof calendarCells> = [];
  for (let i = 0; i < calendarCells.length; i += 7) {
    weeks.push(calendarCells.slice(i, i + 7));
  }

  const tones = getStatusTones(isDarkMode);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropDismiss} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 20),
            },
          ]}
        >
          <View style={[styles.handleBar, { backgroundColor: colors.border }]} />

          {/* Clean Natural Header */}
          <View style={[styles.header, { flexDirection: rowDir }]}>
            <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>{copy.title}</Text>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
            contentContainerStyle={styles.scrollBody}
          >
            {/* Monthly Calendar Grid */}
            <View
              style={[
                styles.calendarCard,
                { backgroundColor: surfaceBg, borderColor: surfaceBorder },
              ]}
            >
              <View style={[styles.weekRow, { flexDirection: rowDir }]}>
                {copy.weekdays.map((wd) => (
                  <View key={wd} style={styles.dayCell}>
                    <Text style={[styles.weekdayText, { color: colors.textSecondary }]} numberOfLines={1}>
                      {wd}
                    </Text>
                  </View>
                ))}
              </View>

              {weeks.map((week, wIdx) => (
                <View key={wIdx} style={[styles.weekRow, { flexDirection: rowDir }]}>
                  {week.map((cell) => {
                    const isToday = cell.day === todayDateNum;
                    const tone = cell.status !== 'none' ? tones[cell.status] : null;

                    return (
                      <View key={cell.key} style={styles.dayCell}>
                        {cell.day !== null ? (
                          <View
                            style={[
                              styles.dayCircle,
                              tone && {
                                backgroundColor: tone.bg,
                                borderWidth: 1,
                                borderColor: tone.border,
                              },
                              !tone &&
                                isToday && {
                                  borderWidth: 1.5,
                                  borderColor: colors.primary,
                                },
                            ]}
                          >
                            <Text
                              style={[
                                styles.dayNumText,
                                {
                                  color: tone
                                    ? tone.text
                                    : isToday
                                      ? colors.primary
                                      : colors.textSecondary,
                                  fontWeight: tone || isToday ? '800' : '600',
                                },
                              ]}
                            >
                              {cell.day}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.48)', justifyContent: 'flex-end' },
  backdropDismiss: { flex: 1 },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, paddingTop: 10, maxHeight: '84%' },
  handleBar: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 10 },
  header: { paddingHorizontal: 18, paddingBottom: 8, alignItems: 'center', gap: 12 },
  title: { fontSize: 16, fontWeight: '800' },
  subtitle: { fontSize: 12.5, fontWeight: '600', marginTop: 2 },
  scrollBody: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 8, gap: 12 },
  legendRow: {
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'space-around',
    gap: 8,
  },
  legendItem: { alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12.5, fontWeight: '700' },
  legendCount: { fontSize: 12, fontWeight: '800' },
  calendarCard: { borderRadius: 16, borderWidth: 1, paddingVertical: 12, paddingHorizontal: 8, gap: 6 },
  weekRow: { alignItems: 'center' },
  dayCell: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 2 },
  weekdayText: { fontSize: 10.5, fontWeight: '700' },
  dayCircle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  dayNumText: { fontSize: 12.5 },
});
