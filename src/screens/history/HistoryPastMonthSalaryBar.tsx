import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmployeeProfile, Language, ThemeColors, WorkSession } from '../../types/delegate';
import { DelegateViolation } from '../../services/api';
import { EmployeeAdvanceItem, isAdvanceApprovedForMonth } from '../../modules/mandob/screens/advances/advanceTypes';
import { SalaryDetailsSheet } from '../../modules/mandob/screens/home/SalaryDetailsSheet';
import { AAMS_BUTTON_GRADIENT } from '../../constants/delegateTheme';
import {
  getAppDisplayMeta,
  MULTI_APP_MONTHLY_TARGET,
  MultiAppKey,
  normalizeAppKey,
  parseAssignedApps,
  parseSessionAppOrders,
  PerAppTargetSummary,
} from '../../utils/assignedAppsHelper';
import { getCurrentMonthInfo, MONTH_NAMES } from './historyHelpers';

interface HistoryPastMonthSalaryBarProps {
  selectedMonthKey: string | null;
  historySessions: WorkSession[];
  employee: EmployeeProfile;
  violations: DelegateViolation[];
  advances: EmployeeAdvanceItem[];
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang: Language;
}

const BTN_LABEL: Record<Language, (monthLabel: string) => string> = {
  ar: (m) => `تفاصيل راتب ${m}`,
  en: (m) => `${m} Salary Details`,
  ur: (m) => `${m} کی تنخواہ کی تفصیلات`,
  bn: (m) => `${m} এর বেতনের বিবরণ`,
};

export const HistoryPastMonthSalaryBar: React.FC<HistoryPastMonthSalaryBarProps> = ({
  selectedMonthKey,
  historySessions,
  employee,
  violations,
  advances,
  colors,
  isDarkMode,
  isRTL,
  lang,
}) => {
  const insets = useSafeAreaInsets();
  const [sheetVisible, setSheetVisible] = useState(false);

  const parsedMonth = useMemo(() => {
    if (!selectedMonthKey) return null;
    const currentKey = getCurrentMonthInfo(lang).key;
    if (selectedMonthKey === currentKey) return null;
    const parts = selectedMonthKey.split('-');
    if (parts.length !== 2) return null;
    const year = Number(parts[0]);
    const monthOneIdx = Number(parts[1]);
    if (!year || !monthOneIdx || monthOneIdx < 1 || monthOneIdx > 12) return null;
    const monthList = MONTH_NAMES[lang] || MONTH_NAMES.ar;
    return {
      year,
      monthZeroIdx: monthOneIdx - 1,
      label: `${monthList[monthOneIdx - 1]} ${year}`,
    };
  }, [selectedMonthKey, lang]);

  const summary = useMemo(() => {
    if (!parsedMonth) return null;
    const { year, monthZeroIdx } = parsedMonth;
    const monthlyTarget = MULTI_APP_MONTHLY_TARGET;
    const safeSessions = Array.isArray(historySessions) ? historySessions : [];

    const inMonth = (s: WorkSession) => {
      if (!s || s.status === 'ACTIVE' || !s.start_time) return false;
      const d = new Date(s.start_time);
      return !isNaN(d.getTime()) && d.getFullYear() === year && d.getMonth() === monthZeroIdx;
    };

    const approvedSessions = safeSessions.filter((s) => inMonth(s) && s.is_reviewed === true);
    const pendingSessions = safeSessions.filter((s) => inMonth(s) && s.is_reviewed !== true);

    const totalApprovedOrders = approvedSessions.reduce((acc, s) => acc + (Number(s.orders_count) || 0), 0);
    const totalPendingOrders = pendingSessions.reduce((acc, s) => acc + (Number(s.orders_count) || 0), 0);

    const assignedList = parseAssignedApps(employee);
    const primaryAppKey = assignedList[0]?.app_type || normalizeAppKey(employee?.application_type);
    const appMap = new Map<MultiAppKey, { appId: string; approved: number; pending: number }>();

    for (const entry of assignedList) {
      appMap.set(entry.app_type, { appId: entry.app_id, approved: 0, pending: 0 });
    }
    for (const s of approvedSessions) {
      for (const it of parseSessionAppOrders(s, primaryAppKey)) {
        const k = normalizeAppKey(it.app_type);
        if (!k) continue;
        const prev = appMap.get(k) || { appId: it.app_id || '', approved: 0, pending: 0 };
        prev.approved += it.orders_count;
        appMap.set(k, prev);
      }
    }
    for (const s of pendingSessions) {
      for (const it of parseSessionAppOrders(s, primaryAppKey)) {
        const k = normalizeAppKey(it.app_type);
        if (!k) continue;
        const prev = appMap.get(k) || { appId: it.app_id || '', approved: 0, pending: 0 };
        prev.pending += it.orders_count;
        appMap.set(k, prev);
      }
    }

    const perAppTargets: PerAppTargetSummary[] = Array.from(appMap.entries()).map(([appKey, data]) => {
      const meta = getAppDisplayMeta(appKey, lang);
      const achieved = data.approved >= monthlyTarget;
      return {
        appKey,
        appId: data.appId,
        label: meta.label,
        color: meta.color,
        approvedOrders: data.approved,
        pendingOrders: data.pending,
        target: monthlyTarget,
        pct: Math.min(100, Math.round((data.approved / monthlyTarget) * 100)),
        remaining: Math.max(0, monthlyTarget - data.approved),
        achieved,
      };
    });

    const activeApps = perAppTargets.filter((a) => a.approvedOrders > 0 || a.pendingOrders > 0);
    const isMultiApp = activeApps.length >= 2;
    const isTargetAchieved = isMultiApp
      ? activeApps.some((a) => a.achieved)
      : totalApprovedOrders >= monthlyTarget;
    const grossEarnings = isMultiApp
      ? activeApps.reduce((sum, a) => sum + a.approvedOrders * (a.achieved ? 6 : 5), 0)
      : totalApprovedOrders * (isTargetAchieved ? 6 : 5);

    const penaltyDeductions = (violations || []).reduce((sum, v) => {
      if (!v) return sum;
      const st = String(v.status || '').toUpperCase();
      if (st === 'DISPUTED' || st === 'PAID') return sum;
      const amt = Number(v.amount) || 0;
      if (amt <= 0 || !v.violation_date) return sum;
      const d = new Date(v.violation_date);
      if (isNaN(d.getTime()) || d.getFullYear() !== year || d.getMonth() !== monthZeroIdx) return sum;
      if (st === 'DEDUCTED') return sum + amt;
      const paid = Number(v.paid_amount) || 0;
      return paid > 0 ? sum + Math.min(amt, paid) : sum;
    }, 0);

    const personalAdvances = (advances || []).reduce((sum, adv) => {
      if (!isAdvanceApprovedForMonth(adv, year, monthZeroIdx)) return sum;
      if (adv.type === 'internet_advance') return sum;
      return sum + (Number(adv.amount) || 0);
    }, 0);

    return {
      monthlyTarget,
      totalApprovedOrders,
      totalPendingOrders,
      isTargetAchieved,
      perAppTargets,
      netSalary: grossEarnings - penaltyDeductions - personalAdvances,
    };
  }, [parsedMonth, historySessions, employee, violations, advances, lang]);

  if (!parsedMonth || !summary) return null;

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const labelFn = BTN_LABEL[lang] || BTN_LABEL.ar;

  return (
    <>
      <View
        style={[
          styles.barWrap,
          {
            backgroundColor: isDarkMode ? 'rgba(18, 18, 22, 0.96)' : 'rgba(255, 255, 255, 0.96)',
            borderTopColor: colors.border,
            paddingBottom: Math.max(12, insets.bottom + 8),
          },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.86}
          onPress={() => setSheetVisible(true)}
          style={[styles.ctaBtn, AAMS_BUTTON_GRADIENT, { flexDirection: rowDir }]}
        >
          <View style={styles.iconCircle}>
            <Ionicons name="wallet-outline" size={19} color="#ffffff" />
          </View>
          <Text style={styles.ctaText} numberOfLines={1}>
            {labelFn(parsedMonth.label)}
          </Text>
          <Ionicons
            name={isRTL ? 'chevron-back' : 'chevron-forward'}
            size={18}
            color="rgba(255, 255, 255, 0.9)"
          />
        </TouchableOpacity>
      </View>

      <SalaryDetailsSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        totalApprovedOrdersCount={summary.totalApprovedOrders}
        pendingOrdersCount={summary.totalPendingOrders}
        monthlyTarget={summary.monthlyTarget}
        isTargetAchieved={summary.isTargetAchieved}
        expectedSalary={summary.netSalary}
        perAppTargets={summary.perAppTargets}
        violations={violations}
        advances={advances}
        targetYear={parsedMonth.year}
        targetMonth={parsedMonth.monthZeroIdx}
        monthLabel={parsedMonth.label}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        lang={lang}
      />
    </>
  );
};

const styles = StyleSheet.create({
  barWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 25,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 10,
  },
  ctaBtn: {
    height: 52,
    borderRadius: 16,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    flex: 1,
    color: '#ffffff',
    fontSize: 14.5,
    fontWeight: '800',
    textAlign: 'center',
  },
});
