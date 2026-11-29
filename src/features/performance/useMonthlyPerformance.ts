import { useMemo } from 'react';
import { EmployeeProfile, Language, WorkSession } from '../../types/delegate';
import { DelegateViolation } from '../../services/api';
import {
  getAppDisplayMeta,
  MULTI_APP_MONTHLY_TARGET,
  MultiAppKey,
  normalizeAppKey,
  parseAssignedApps,
  parseSessionAppOrders,
  PerAppTargetSummary,
} from '../../utils/assignedAppsHelper';

function computeSalaryPenaltyDeductions(
  violations: DelegateViolation[],
  currentYear: number,
  currentMonth: number
): number {
  if (!Array.isArray(violations) || violations.length === 0) return 0;

  return violations.reduce((sum, v) => {
    if (!v) return sum;
    const status = String(v.status || '').toUpperCase();
    // Skip disputed, cash-paid, or un-deducted items
    if (status === 'DISPUTED' || status === 'PAID') return sum;

    const amount = Number(v.amount) || 0;
    if (amount <= 0) return sum;

    const paid = Number(v.paid_amount) || 0;

    if (status === 'DEDUCTED') {
      // Deduct full amount only for current month's fully-deducted penalties
      if (!v.violation_date) return sum;
      try {
        const d = new Date(v.violation_date);
        if (!isNaN(d.getTime()) && d.getFullYear() === currentYear && d.getMonth() === currentMonth) {
          return sum + amount;
        }
      } catch {}
      return sum;
    }

    // PARTIAL (or any installment paid > 0): deduct ONLY the deducted installment from salary.
    // Pure RECORDED with paid === 0 stays in Violations only until a deduction is made!
    if (paid > 0) {
      return sum + Math.min(amount, paid);
    }

    return sum;
  }, 0);
}

export function useMonthlyPerformance(
  historySessions: WorkSession[],
  activeSession: WorkSession | null,
  endKm: string,
  violations: DelegateViolation[] = [],
  employee?: EmployeeProfile | null,
  lang: Language = 'ar',
  approvedAdvancesThisMonth: number = 0
) {
  return useMemo(() => {
    const monthlyTarget = MULTI_APP_MONTHLY_TARGET;

    try {
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth();
      const safeSessions = Array.isArray(historySessions) ? historySessions : [];

      const currentMonthApprovedSessions = safeSessions.filter((s) => {
        if (!s || s.status === 'ACTIVE') return false;
        if (s.is_reviewed !== true) return false;
        if (!s.start_time) return true;
        try {
          const sDate = new Date(s.start_time);
          return sDate.getFullYear() === currentYear && sDate.getMonth() === currentMonth;
        } catch {
          return true;
        }
      });

      const currentMonthPendingSessions = safeSessions.filter((s) => {
        if (!s || s.status === 'ACTIVE') return false;
        if (s.is_reviewed === true) return false;
        if (!s.start_time) return true;
        try {
          const sDate = new Date(s.start_time);
          return sDate.getFullYear() === currentYear && sDate.getMonth() === currentMonth;
        } catch {
          return true;
        }
      });

      const totalApprovedOrdersCount = currentMonthApprovedSessions.reduce(
        (acc, s) => acc + (Number(s.orders_count) || 0),
        0
      );

      const totalPendingOrdersCount = currentMonthPendingSessions.reduce(
        (acc, s) => acc + (Number(s.orders_count) || 0),
        0
      );

      // Build independent per-app target trackers (460 per app — never combined across apps)
      const assignedList = parseAssignedApps(employee);
      const primaryAppKey = assignedList[0]?.app_type || normalizeAppKey(employee?.application_type);
      const appMap = new Map<MultiAppKey, { appId: string; approved: number; pending: number }>();

      for (const entry of assignedList) {
        appMap.set(entry.app_type, { appId: entry.app_id, approved: 0, pending: 0 });
      }
      for (const s of currentMonthApprovedSessions) {
        const items = parseSessionAppOrders(s, primaryAppKey);
        for (const it of items) {
          const k = normalizeAppKey(it.app_type);
          if (!k) continue;
          const prev = appMap.get(k) || { appId: it.app_id || '', approved: 0, pending: 0 };
          prev.approved += it.orders_count;
          if (!prev.appId && it.app_id) prev.appId = it.app_id;
          appMap.set(k, prev);
        }
      }
      for (const s of currentMonthPendingSessions) {
        const items = parseSessionAppOrders(s, primaryAppKey);
        for (const it of items) {
          const k = normalizeAppKey(it.app_type);
          if (!k) continue;
          const prev = appMap.get(k) || { appId: it.app_id || '', approved: 0, pending: 0 };
          prev.pending += it.orders_count;
          if (!prev.appId && it.app_id) prev.appId = it.app_id;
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

      const isMultiApp = perAppTargets.length > 1;
      const isTargetAchieved = isMultiApp
        ? perAppTargets.some((a) => a.achieved)
        : totalApprovedOrdersCount >= monthlyTarget;
      const grossExpectedSalary = isMultiApp
        ? perAppTargets.reduce((sum, a) => sum + a.approvedOrders * (a.achieved ? 6 : 5), 0)
        : totalApprovedOrdersCount * (isTargetAchieved ? 6 : 5);
      const penaltyDeductions = computeSalaryPenaltyDeductions(
        violations,
        currentYear,
        currentMonth
      );
      const advanceDeductions = Math.max(0, Number(approvedAdvancesThisMonth) || 0);
      const expectedSalary = grossExpectedSalary - penaltyDeductions - advanceDeductions;
      const targetProgressPct = Math.min(
        100,
        Math.round((totalApprovedOrdersCount / monthlyTarget) * 100)
      );
      const remainingOrdersToTarget = Math.max(0, monthlyTarget - totalApprovedOrdersCount);

      const calculatedDistance =
        endKm && activeSession?.start_km && Number(endKm) >= Number(activeSession.start_km)
          ? Number(endKm) - Number(activeSession.start_km)
          : 0;

      return {
        monthlyTarget,
        totalApprovedOrdersCount,
        totalPendingOrdersCount,
        isTargetAchieved,
        grossExpectedSalary,
        penaltyDeductions,
        expectedSalary,
        targetProgressPct,
        remainingOrdersToTarget,
        calculatedDistance,
        perAppTargets,
      };
    } catch {
      return {
        monthlyTarget,
        totalApprovedOrdersCount: 0,
        totalPendingOrdersCount: 0,
        isTargetAchieved: false,
        grossExpectedSalary: 0,
        penaltyDeductions: 0,
        expectedSalary: 0,
        targetProgressPct: 0,
        remainingOrdersToTarget: monthlyTarget,
        calculatedDistance: 0,
        perAppTargets: [] as PerAppTargetSummary[],
      };
    }
  }, [historySessions, activeSession?.start_km, endKm, violations, employee?.assigned_apps, employee?.application_type, employee?.application_id, lang, approvedAdvancesThisMonth]);
}

