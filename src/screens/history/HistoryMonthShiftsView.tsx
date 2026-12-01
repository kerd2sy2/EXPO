import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { WorkSession, ThemeColors, Language, EmployeeProfile } from '../../types/delegate';
import { formatBikePlateForDisplay } from '../../utils/plateUtils';
import { normalizeAppKey, parseAssignedApps } from '../../utils/assignedAppsHelper';
import {
  buildMonthHistoryTimeline,
  MONDAY_DAY_OFF_TARGET,
} from '../../utils/attendanceCalendarHelper';
import { apiRequest } from '../../services/api/apiClientCore';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import { MonthGroup } from './historyHelpers';
import { historyStyles as styles } from './historyStyles';
import {
  resolveShiftApps,
  ShiftHeaderAppBadge,
  ShiftMultiAppOrdersRow,
} from './ShiftAppBadges';

interface AttendanceRecord {
  date: string;
  status: string;
  note?: string;
}

const COPY: Record<
  Language,
  {
    absentSub: string;
    absentMondaySub: (orders: number) => string;
    dayOffSub: (orders: number) => string;
    sickSub: string;
    noShiftSub: string;
    orders: string;
    distance: string;
    fuel: string;
  }
> = {
  ar: {
    absentSub: 'غياب بدون تسجيل وردية',
    absentMondaySub: (o) => `غياب — إجازة الإثنين غير مستحقة (${o}/${MONDAY_DAY_OFF_TARGET})`,
    dayOffSub: (o) => `إجازة أسبوعية (${o}/${MONDAY_DAY_OFF_TARGET} طلب)`,
    sickSub: 'إجازة مرضية مسجلة',
    noShiftSub: 'لا يوجد شفت في هذا اليوم',
    orders: 'الطلبات',
    distance: 'المسافة',
    fuel: 'البنزين',
  },
  en: {
    absentSub: 'Absent — no shift recorded',
    absentMondaySub: (o) => `Absent — Monday off not earned (${o}/${MONDAY_DAY_OFF_TARGET})`,
    dayOffSub: (o) => `Weekly day off (${o}/${MONDAY_DAY_OFF_TARGET} orders)`,
    sickSub: 'Sick leave recorded',
    noShiftSub: 'No shift scheduled',
    orders: 'Orders',
    distance: 'Distance',
    fuel: 'Fuel',
  },
  ur: {
    absentSub: 'غیر حاضری — کوئی شفٹ نہیں',
    absentMondaySub: (o) => `غیر حاضری (${o}/${MONDAY_DAY_OFF_TARGET})`,
    dayOffSub: (o) => `ہفتہ وار چھٹی (${o}/${MONDAY_DAY_OFF_TARGET})`,
    sickSub: 'بیماری کی چھٹی',
    noShiftSub: 'کوئی شفٹ نہیں',
    orders: 'آرڈرز',
    distance: 'فاصلہ',
    fuel: 'ایندھن',
  },
  bn: {
    absentSub: 'অনুপস্থিত — কোনো শিফট নেই',
    absentMondaySub: (o) => `অনুপস্থিত (${o}/${MONDAY_DAY_OFF_TARGET})`,
    dayOffSub: (o) => `সাপ্তাহিক ছুটি (${o}/${MONDAY_DAY_OFF_TARGET})`,
    sickSub: 'অসুস্থতার ছুটি',
    noShiftSub: 'কোনো শিফট নেই',
    orders: 'অর্ডার',
    distance: 'দূরত্ব',
    fuel: 'জ্বালানি',
  },
};

interface HistoryMonthShiftsViewProps {
  monthGroup: MonthGroup;
  allHistorySessions?: WorkSession[];
  employee?: EmployeeProfile | null;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  t: any;
  lang: Language;
  formatDateStr: (iso?: string) => string;
  formatTimeStr: (iso?: string) => string;
  onSelectSession: (session: WorkSession) => void;
}

export const HistoryMonthShiftsView: React.FC<HistoryMonthShiftsViewProps> = ({
  monthGroup,
  allHistorySessions,
  employee,
  colors,
  isDarkMode,
  isRTL,
  t,
  lang,
  formatDateStr,
  formatTimeStr,
  onSelectSession,
}) => {
  const c = COPY[lang] || COPY.ar;
  const primaryAppKey = useMemo(() => {
    const assigned = parseAssignedApps(employee);
    return assigned[0]?.app_type || normalizeAppKey(employee?.application_type);
  }, [employee?.assigned_apps, employee?.application_type, employee?.application_id]);
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const metricBg = isDarkMode ? 'rgba(255, 255, 255, 0.04)' : '#f8f9fa';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const [attMap, setAttMap] = useState<Record<string, AttendanceRecord>>({});

  useEffect(() => {
    let active = true;
    const monthStr = `${monthGroup.year}-${String(monthGroup.month).padStart(2, '0')}`;
    apiRequest(`/attendance/my-month?month=${monthStr}`)
      .then((res: { data?: AttendanceRecord[] }) => {
        if (!active || !Array.isArray(res?.data)) return;
        const next: Record<string, AttendanceRecord> = {};
        res.data.forEach((r) => {
          if (r?.date) next[r.date.slice(0, 10)] = r;
        });
        setAttMap(next);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [monthGroup.year, monthGroup.month]);

  const timeline = useMemo(
    () =>
      buildMonthHistoryTimeline(
        monthGroup.year,
        monthGroup.month,
        monthGroup.sessions,
        allHistorySessions || monthGroup.sessions
      ),
    [monthGroup.year, monthGroup.month, monthGroup.sessions, allHistorySessions]
  );

  const renderMetricsStrip = (ordersVal: number, distVal: number, fuelVal: number) => (
    <View
      style={[
        local.metricsRow,
        { backgroundColor: metricBg, borderColor: colors.border, flexDirection: rowDir },
      ]}
    >
      <View style={local.metricCell}>
        <Text style={[local.metricVal, { color: colors.textPrimary }]}>{ordersVal}</Text>
        <View style={[local.metricLblRow, { flexDirection: rowDir }]}>
          <MaterialCommunityIcons name="package-variant-closed" size={13} color={iconInk} />
          <Text style={[local.metricLbl, { color: colors.textSecondary }]}>{c.orders}</Text>
        </View>
      </View>

      <View style={[local.divider, { backgroundColor: colors.border }]} />

      <View style={local.metricCell}>
        <Text style={[local.metricVal, { color: colors.textPrimary }]}>
          {Math.round(distVal)} <Text style={local.unitText}>{t.km || 'كم'}</Text>
        </Text>
        <View style={[local.metricLblRow, { flexDirection: rowDir }]}>
          <Ionicons name="navigate-outline" size={13} color={iconInk} />
          <Text style={[local.metricLbl, { color: colors.textSecondary }]}>{c.distance}</Text>
        </View>
      </View>

      <View style={[local.divider, { backgroundColor: colors.border }]} />

      <View style={local.metricCell}>
        <Text style={[local.metricVal, { color: colors.textPrimary }]}>
          {fuelVal} <Text style={local.unitText}>{t.sar || 'ر.س'}</Text>
        </Text>
        <View style={[local.metricLblRow, { flexDirection: rowDir }]}>
          <MaterialCommunityIcons name="gas-station-outline" size={13} color={iconInk} />
          <Text style={[local.metricLbl, { color: colors.textSecondary }]}>{c.fuel}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.monthPageContainer}>
      {timeline.length === 0 ? (
        <View
          style={[
            styles.emptyStateCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={[styles.emptyIconCircle, { backgroundColor: metricBg }]}>
            <Ionicons name="calendar-clear-outline" size={32} color={colors.textSecondary} />
          </View>
          <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
            {t.noHistoryInMonth ||
              (isRTL ? 'لا توجد شفتات مسجلة في هذا الشهر' : 'No shifts recorded in this month')}
          </Text>
        </View>
      ) : (
        <View style={local.listWrap}>
          {timeline.map((entry) => {
            if (entry.kind === 'day_off' || entry.kind === 'absent') {
              const att = attMap[entry.dateKey];
              const attStatus = String(att?.status || '').toLowerCase();
              const isSick = attStatus === 'sick_with_report' || attStatus === 'sick_without_report';
              const isNoShift = attStatus === 'no_shift' || attStatus === 'doc_issue' || entry.kind === 'day_off';

              const dotColor = isSick
                ? '#2563eb'
                : isNoShift
                  ? (isDarkMode ? '#f5f5f5' : '#212121')
                  : '#ef4444';
              const iconBg = isSick
                ? isDarkMode ? 'rgba(37, 99, 235, 0.2)' : '#dbeafe'
                : isNoShift
                  ? isDarkMode ? 'rgba(255, 255, 255, 0.1)' : '#e5e7eb'
                  : isDarkMode ? 'rgba(239, 68, 68, 0.18)' : '#fee2e2';

              const subtitle = isSick
                ? (att?.note?.trim() || c.sickSub)
                : attStatus === 'no_shift' || attStatus === 'doc_issue'
                  ? (att?.note?.trim() || c.noShiftSub)
                  : entry.kind === 'day_off'
                    ? c.dayOffSub(entry.weeklyOrders)
                    : entry.isMonday
                      ? c.absentMondaySub(entry.weeklyOrders || 0)
                      : c.absentSub;

              return (
                <View
                  key={`${entry.kind}_${entry.dateKey}`}
                  style={[local.card, { backgroundColor: colors.card, borderColor: colors.border }]}
                >
                  <View style={[local.topRow, { flexDirection: rowDir }]}>
                    <View style={[local.leftGroup, { flexDirection: rowDir }]}>
                      <View style={[local.iconBox, { backgroundColor: iconBg }]}>
                        <MaterialCommunityIcons
                          name={isSick ? 'medical-bag' : isNoShift ? 'calendar-remove-outline' : 'calendar-alert'}
                          size={19}
                          color={iconInk}
                        />
                      </View>
                      <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                        <Text style={[local.dateTitle, { color: colors.textPrimary, textAlign: alignTxt }]}>
                          {formatDateStr(`${entry.dateKey}T12:00:00`)}
                        </Text>
                        <Text
                          style={[local.subText, { color: colors.textSecondary, textAlign: alignTxt }]}
                          numberOfLines={1}
                        >
                          {subtitle}
                        </Text>
                      </View>
                    </View>
                    <View style={[local.statusDot, { backgroundColor: dotColor }]} />
                  </View>

                  {renderMetricsStrip(0, 0, 0)}
                </View>
              );
            }

            const session = entry.session;
            const isApproved = Boolean(session.is_reviewed);
            const dotColor = isApproved ? '#16a34a' : '#f59e0b';
            const iconBg = isApproved
              ? isDarkMode ? 'rgba(22, 163, 74, 0.16)' : '#dcfce7'
              : isDarkMode ? 'rgba(245, 158, 11, 0.18)' : '#fef3c7';
            const distance =
              session.distance ||
              (session.end_km && session.start_km ? session.end_km - session.start_km : 0);
            const shiftApps = resolveShiftApps(session, primaryAppKey, lang);

            return (
              <ModuleErrorBoundary key={session.id} moduleName="بطاقة شفت" colors={colors}>
                <TouchableOpacity
                  style={[local.card, { backgroundColor: colors.card, borderColor: colors.border }]}
                  activeOpacity={0.82}
                  onPress={() => onSelectSession(session)}
                >
                  <View style={[local.topRow, { flexDirection: rowDir }]}>
                    <View style={[local.leftGroup, { flexDirection: rowDir }]}>
                      <View style={[local.iconBox, { backgroundColor: iconBg }]}>
                        <MaterialCommunityIcons name="calendar-clock" size={19} color={iconInk} />
                      </View>
                      <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                        <Text style={[local.dateTitle, { color: colors.textPrimary, textAlign: alignTxt }]}>
                          {formatDateStr(session.start_time)}
                        </Text>
                        <Text
                          style={[local.subText, { color: colors.textSecondary, textAlign: alignTxt }]}
                          numberOfLines={1}
                        >
                          {formatTimeStr(session.start_time)}
                          {session.end_time ? ` ← ${formatTimeStr(session.end_time)}` : ''}
                          {session.motorcycle_number
                            ? `  •  ${formatBikePlateForDisplay(session.motorcycle_number, lang)}`
                            : ''}
                        </Text>
                      </View>
                    </View>

                    <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 6 }}>
                      <ShiftHeaderAppBadge apps={shiftApps} isDarkMode={isDarkMode} isRTL={isRTL} />
                      <View style={[local.statusDot, { backgroundColor: dotColor }]} />
                    </View>
                  </View>

                  <ShiftMultiAppOrdersRow
                    apps={shiftApps}
                    totalOrders={session.orders_count || 0}
                    colors={colors}
                    isDarkMode={isDarkMode}
                    isRTL={isRTL}
                    lang={lang}
                  />

                  {renderMetricsStrip(session.orders_count || 0, distance, session.fuel_cost || 0)}

                  {session.is_edited_by_supervisor && (
                    <View
                      style={[
                        local.editNotice,
                        {
                          backgroundColor: isDarkMode ? 'rgba(245, 158, 11, 0.12)' : '#fef3c7',
                          flexDirection: rowDir,
                        },
                      ]}
                    >
                      <MaterialCommunityIcons name="shield-check-outline" size={14} color="#d97706" />
                      <Text
                        style={[
                          local.editNoticeText,
                          { color: isDarkMode ? '#fbbf24' : '#92400e', textAlign: alignTxt },
                        ]}
                        numberOfLines={1}
                      >
                        {(
                          t.supervisorModifiedNotice ||
                          'قام المشرف ({name}) بتعديل واعتماد البيانات'
                        ).replace('{name}', session.edited_by_name || (lang === 'ar' ? 'المشرف' : 'Supervisor'))}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </ModuleErrorBoundary>
            );
          })}
        </View>
      )}
    </View>
  );
};

const local = StyleSheet.create({
  listWrap: { gap: 10 },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 13,
    gap: 11,
  },
  topRow: { alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  leftGroup: { flex: 1, alignItems: 'center', gap: 10 },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateTitle: { fontSize: 14, fontWeight: '800' },
  subText: { fontSize: 11.5, fontWeight: '500', marginTop: 2 },
  statusDot: {
    width: 11,
    height: 11,
    borderRadius: 5.5,
    marginHorizontal: 4,
  },
  metricsRow: {
    borderRadius: 13,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  metricCell: { flex: 1, alignItems: 'center', gap: 3 },
  metricVal: { fontSize: 15, fontWeight: '800' },
  unitText: { fontSize: 11, fontWeight: '600' },
  metricLblRow: { alignItems: 'center', gap: 4 },
  metricLbl: { fontSize: 11, fontWeight: '600' },
  divider: { width: 1, height: 28, opacity: 0.7 },
  editNotice: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    gap: 6,
  },
  editNoticeText: { flex: 1, fontSize: 11, fontWeight: '700' },
});
