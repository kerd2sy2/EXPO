import React, { useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  Image,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Language, ThemeColors } from '../../../../types/delegate';
import { DelegateViolation } from '../../../../services/api';
import { PerAppTargetSummary } from '../../../../utils/assignedAppsHelper';
import { AAMS_BUTTON_GRADIENT } from '../../../../constants/delegateTheme';
import { isPenaltyViolation, translateViolationReason } from '../../../../screens/violations/violationsHelpers';
import { ADVANCES_COPY, EmployeeAdvanceItem, isAdvanceApprovedForMonth } from '../advances/advanceTypes';
import { SALARY_DETAILS_COPY as COPY } from './salaryDetailsCopy';

interface SalaryDetailsSheetProps {
  visible: boolean;
  onClose: () => void;
  totalApprovedOrdersCount: number;
  pendingOrdersCount?: number;
  monthlyTarget: number;
  isTargetAchieved: boolean;
  expectedSalary: number;
  perAppTargets?: PerAppTargetSummary[];
  violations?: DelegateViolation[];
  advances?: EmployeeAdvanceItem[];
  targetYear?: number;
  targetMonth?: number;
  monthLabel?: string;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang: Language;
}

const ACHIEVED_GRADIENT: Record<string, any> = {
  backgroundColor: '#15803d',
  experimental_backgroundImage: 'linear-gradient(135deg, #22c55e 0%, #15803d 100%)',
};

const NEGATIVE_GRADIENT: Record<string, any> = {
  backgroundColor: '#dc2626',
  experimental_backgroundImage: 'linear-gradient(135deg, #f87171 0%, #dc2626 100%)',
};

export const SalaryDetailsSheet: React.FC<SalaryDetailsSheetProps> = ({
  visible,
  onClose,
  totalApprovedOrdersCount,
  pendingOrdersCount = 0,
  isTargetAchieved,
  expectedSalary,
  perAppTargets = [],
  violations = [],
  advances = [],
  targetYear,
  targetMonth,
  monthLabel,
  colors,
  isDarkMode,
  isRTL,
  lang,
}) => {
  const insets = useSafeAreaInsets();
  const c = COPY[lang] || COPY.ar;
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const sheetBg = isDarkMode ? '#121212' : '#FFFFFF';
  const surfaceBg = isDarkMode ? 'rgba(255, 255, 255, 0.04)' : '#f8f9fa';
  const surfaceBorder = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#e5e7eb';

  const {
    activeApps,
    isMultiApp,
    grossEarnings,
    deductedItems,
    totalDeductions,
    advanceItems,
    totalPersonalAdvances,
  } = useMemo(() => {
    const apps = perAppTargets.filter((a) => a.approvedOrders > 0 || a.pendingOrders > 0);
    const multi = apps.length >= 2;
    const gross = multi
      ? apps.reduce((sum, a) => sum + a.approvedOrders * (a.achieved ? 6 : 5), 0)
      : totalApprovedOrdersCount * (isTargetAchieved ? 6 : 5);

    const now = new Date();
    const yr = targetYear ?? now.getFullYear();
    const mo = targetMonth ?? now.getMonth();
    const isPastMonth = yr !== now.getFullYear() || mo !== now.getMonth();
    const items: Array<{ id: string; label: string; amount: number }> = [];

    (violations || []).forEach((v, idx) => {
      if (!v) return;
      const st = String(v.status || '').toUpperCase();
      if (st === 'DISPUTED' || st === 'PAID') return;
      const amt = Number(v.amount) || 0;
      if (amt <= 0) return;
      const paid = Number(v.paid_amount) || 0;
      const translatedLabel = translateViolationReason(
        v.reason,
        lang,
        isPenaltyViolation(v.reason, (v as any).record_type)
      );

      if (st === 'DEDUCTED') {
        if (!v.violation_date) return;
        const d = new Date(v.violation_date);
        if (!isNaN(d.getTime()) && d.getFullYear() === yr && d.getMonth() === mo) {
          items.push({ id: v.id || `ded_${idx}`, label: translatedLabel || c.violationFallback, amount: amt });
        }
      } else if (paid > 0) {
        if (isPastMonth) {
          if (!v.violation_date) return;
          const d = new Date(v.violation_date);
          if (isNaN(d.getTime()) || d.getFullYear() !== yr || d.getMonth() !== mo) return;
        }
        items.push({ id: v.id || `part_${idx}`, label: translatedLabel || c.violationFallback, amount: Math.min(amt, paid) });
      }
    });

    const advCopy = ADVANCES_COPY[lang] || ADVANCES_COPY.ar;
    const advList: Array<{ id: string; label: string; amount: number; isInternet: boolean }> = [];
    (advances || []).forEach((adv, idx) => {
      if (!isAdvanceApprovedForMonth(adv, yr, mo)) return;
      const amt = Number(adv.amount) || 0;
      const isInternet = adv.type === 'internet_advance';
      const monthTag = adv.deduction_month?.trim() || `${yr}-${String(mo + 1).padStart(2, '0')}`;
      const label = isInternet
        ? `${advCopy.typeInternetAdvance} (${c.monthPrefix} ${monthTag})`
        : `${advCopy.typeAdvance}${adv.notes?.trim() ? ` — ${adv.notes.trim()}` : ''}`;
      advList.push({ id: adv.id || `adv_${idx}`, label, amount: amt, isInternet });
    });

    const dedTotal = items.reduce((s, it) => s + it.amount, 0);
    const personalAdvTotal = advList.filter((a) => !a.isInternet).reduce((s, it) => s + it.amount, 0);
    return {
      activeApps: apps,
      isMultiApp: multi,
      grossEarnings: gross,
      deductedItems: items,
      totalDeductions: dedTotal,
      advanceItems: advList,
      totalPersonalAdvances: personalAdvTotal,
    };
  }, [perAppTargets, totalApprovedOrdersCount, isTargetAchieved, violations, advances, targetYear, targetMonth, lang, c.violationFallback, c.monthPrefix]);

  if (!visible) return null;

  const sheetTitle = monthLabel
    ? lang === 'en'
      ? `Salary Details — ${monthLabel}`
      : lang === 'ur'
        ? `تنخواہ کی تفصیلات — ${monthLabel}`
        : lang === 'bn'
          ? `বেতনের বিবরণ — ${monthLabel}`
          : `تفاصيل راتب ${monthLabel}`
    : c.title;

  const heroNetLabel = monthLabel
    ? lang === 'en'
      ? `Net Salary — ${monthLabel}`
      : lang === 'ur'
        ? `خالص تنخواہ — ${monthLabel}`
        : lang === 'bn'
          ? `নিট বেতন — ${monthLabel}`
          : `صافي راتب ${monthLabel}`
    : c.netLabel;

  const singleRate = isTargetAchieved ? 6 : 5;
  const heroGradient = expectedSalary < 0
    ? NEGATIVE_GRADIENT
    : isTargetAchieved
      ? ACHIEVED_GRADIENT
      : AAMS_BUTTON_GRADIENT;

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: sheetBg,
              borderColor: colors.border,
              paddingBottom: Math.max(20, insets.bottom + 14),
            },
          ]}
        >
          <Pressable onPress={onClose} style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: colors.border }]} />
          </Pressable>

          {/* Header */}
          <View style={[styles.headerRow, { flexDirection: rowDir }]}>
            <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 10 }}>
              <View style={[styles.headerIconBox, { backgroundColor: isDarkMode ? 'rgba(16,185,129,0.18)' : '#dcfce7' }]}>
                <Ionicons name="wallet-outline" size={19} color={iconInk} />
              </View>
              <Text style={[styles.title, { color: colors.textPrimary }]}>{sheetTitle}</Text>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled
            contentContainerStyle={{ gap: 12, paddingBottom: 14 }}
          >
            {/* Gradient Hero Payslip Card */}
            <View style={[styles.heroCard, heroGradient]}>
              <Text style={styles.heroLabel}>{heroNetLabel}</Text>
              <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 7, marginTop: 4 }}>
                <Text style={styles.heroAmount}>{expectedSalary.toLocaleString('en-US')}</Text>
                <Image
                  source={require('../../../../../assets/images/symbols/saudi_riyal.webp')}
                  style={{ width: 22, height: 22, tintColor: '#ffffff' }}
                  resizeMode="contain"
                />
              </View>

              <View style={styles.ratePill}>
                <Text style={styles.ratePillText}>
                  {isTargetAchieved ? c.targetBadge : c.beforeTargetBadge}
                </Text>
              </View>

              {/* Compact 3-Metric Summary Strip Inside Hero */}
              <View style={[styles.heroStrip, { flexDirection: rowDir }]}>
                <View style={styles.heroCell}>
                  <Text style={styles.heroCellLbl}>{lang === 'en' ? 'Gross' : 'الإجمالي'}</Text>
                  <Text style={styles.heroCellVal}>+{grossEarnings.toLocaleString('en-US')}</Text>
                </View>
                <View style={styles.heroDivider} />
                <View style={styles.heroCell}>
                  <Text style={styles.heroCellLbl}>{lang === 'en' ? 'Advances' : 'السلف'}</Text>
                  <Text style={styles.heroCellVal}>
                    {totalPersonalAdvances > 0 ? `-${totalPersonalAdvances.toLocaleString('en-US')}` : '0'}
                  </Text>
                </View>
                <View style={styles.heroDivider} />
                <View style={styles.heroCell}>
                  <Text style={styles.heroCellLbl}>{lang === 'en' ? 'Deductions' : 'الخصومات'}</Text>
                  <Text style={styles.heroCellVal}>
                    {totalDeductions > 0 ? `-${totalDeductions.toLocaleString('en-US')}` : '0'}
                  </Text>
                </View>
              </View>
            </View>

            {/* 1. Orders & Earnings Breakdown */}
            <View style={[styles.sectionBox, { backgroundColor: surfaceBg, borderColor: surfaceBorder }]}>
              <View style={[styles.sectionHeadRow, { flexDirection: rowDir }]}>
                <View style={[styles.secIcon, { backgroundColor: isDarkMode ? 'rgba(16,185,129,0.18)' : '#dcfce7' }]}>
                  <Ionicons name="trending-up-outline" size={16} color={iconInk} />
                </View>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{c.ordersSection}</Text>
              </View>

              {isMultiApp ? (
                activeApps.map((app) => {
                  const rate = app.achieved ? 6 : 5;
                  const earned = app.approvedOrders * rate;
                  return (
                    <View key={app.appKey} style={[styles.detailRow, { borderBottomColor: surfaceBorder, flexDirection: rowDir }]}>
                      <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 6 }}>
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: app.color }} />
                        <Text style={[styles.detailLabel, { color: colors.textPrimary }]}>
                          {app.label} ({app.approvedOrders} × {rate})
                        </Text>
                      </View>
                      <Text style={[styles.detailVal, { color: colors.textPrimary }]}>
                        {earned.toLocaleString('en-US')} {c.sar}
                      </Text>
                    </View>
                  );
                })
              ) : (
                <>
                  <View style={[styles.detailRow, { borderBottomColor: surfaceBorder, flexDirection: rowDir }]}>
                    <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>{c.approvedOrders}</Text>
                    <Text style={[styles.detailVal, { color: colors.textPrimary }]}>
                      {totalApprovedOrdersCount} {c.orderUnit}
                    </Text>
                  </View>
                  <View style={[styles.detailRow, { borderBottomColor: surfaceBorder, flexDirection: rowDir }]}>
                    <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>{c.ratePerOrder}</Text>
                    <Text style={[styles.detailVal, { color: colors.textPrimary }]}>
                      {singleRate} {c.sar}
                    </Text>
                  </View>
                </>
              )}

              {pendingOrdersCount > 0 ? (
                <View style={[styles.detailRow, { borderBottomColor: surfaceBorder, flexDirection: rowDir }]}>
                  <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                    <Text style={[styles.detailLabel, { color: '#d97706' }]}>{c.pendingOrders}</Text>
                    <Text style={{ fontSize: 10.5, color: colors.textSecondary }}>{c.pendingHint}</Text>
                  </View>
                  <Text style={[styles.detailVal, { color: '#d97706' }]}>
                    +{pendingOrdersCount} {c.orderUnit}
                  </Text>
                </View>
              ) : null}

              <View style={[styles.detailRow, { borderBottomWidth: 0, flexDirection: rowDir }]}>
                <Text style={[styles.detailLabel, { color: colors.textPrimary, fontWeight: '800' }]}>{c.grossTotal}</Text>
                <Text style={[styles.detailVal, { color: '#16a34a', fontWeight: '800' }]}>
                  +{grossEarnings.toLocaleString('en-US')} {c.sar}
                </Text>
              </View>
            </View>

            {/* 2. Financial Advances */}
            <View style={[styles.sectionBox, { backgroundColor: surfaceBg, borderColor: surfaceBorder }]}>
              <View style={[styles.sectionHeadRow, { flexDirection: rowDir }]}>
                <View style={[styles.secIcon, { backgroundColor: isDarkMode ? 'rgba(139,92,246,0.18)' : '#ede9fe' }]}>
                  <Ionicons name="cash-outline" size={16} color={iconInk} />
                </View>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{c.advancesSection}</Text>
              </View>

              {advanceItems.length === 0 ? (
                <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8, paddingVertical: 6 }}>
                  <Ionicons name="checkmark-circle" size={17} color="#16a34a" />
                  <Text style={{ fontSize: 12.5, fontWeight: '600', color: colors.textSecondary }}>{c.noAdvances}</Text>
                </View>
              ) : (
                <>
                  {advanceItems.map((adv) => (
                    <View key={adv.id} style={[styles.detailRow, { borderBottomColor: surfaceBorder, flexDirection: rowDir }]}>
                      <View style={{ flex: 1, flexDirection: rowDir, alignItems: 'center', gap: 8 }}>
                        <Ionicons name={adv.isInternet ? 'wifi' : 'cash-outline'} size={16} color={iconInk} />
                        <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                          <Text style={[styles.detailLabel, { color: colors.textPrimary, textAlign: alignTxt }]} numberOfLines={2}>
                            {adv.label}
                          </Text>
                          {adv.isInternet && (
                            <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#2563eb', marginTop: 2 }}>
                              {c.notDeductedBadge}
                            </Text>
                          )}
                        </View>
                      </View>
                      <Text style={[styles.detailVal, { color: adv.isInternet ? '#2563eb' : '#ef4444' }]}>
                        {adv.isInternet ? '' : '-'}{adv.amount.toLocaleString('en-US')} {c.sar}
                      </Text>
                    </View>
                  ))}
                  {totalPersonalAdvances > 0 && (
                    <View style={[styles.detailRow, { borderBottomWidth: 0, flexDirection: rowDir }]}>
                      <Text style={[styles.detailLabel, { color: '#ef4444', fontWeight: '800' }]}>{c.totalAdvancesDeducted}</Text>
                      <Text style={[styles.detailVal, { color: '#ef4444', fontWeight: '800' }]}>
                        -{totalPersonalAdvances.toLocaleString('en-US')} {c.sar}
                      </Text>
                    </View>
                  )}
                </>
              )}
            </View>

            {/* 3. Deductions & Penalties */}
            <View style={[styles.sectionBox, { backgroundColor: surfaceBg, borderColor: surfaceBorder }]}>
              <View style={[styles.sectionHeadRow, { flexDirection: rowDir }]}>
                <View style={[styles.secIcon, { backgroundColor: isDarkMode ? 'rgba(239,68,68,0.18)' : '#fee2e2' }]}>
                  <Ionicons name="remove-circle-outline" size={16} color={iconInk} />
                </View>
                <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>{c.deductionsSection}</Text>
              </View>

              {deductedItems.length === 0 ? (
                <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8, paddingVertical: 6 }}>
                  <Ionicons name="checkmark-circle" size={17} color="#16a34a" />
                  <Text style={{ fontSize: 12.5, fontWeight: '600', color: colors.textSecondary }}>{c.noDeductions}</Text>
                </View>
              ) : (
                <>
                  {deductedItems.map((item) => (
                    <View key={item.id} style={[styles.detailRow, { borderBottomColor: surfaceBorder, flexDirection: rowDir }]}>
                      <Text style={[styles.detailLabel, { color: colors.textSecondary, flex: 1, textAlign: alignTxt }]} numberOfLines={2}>
                        {item.label}
                      </Text>
                      <Text style={[styles.detailVal, { color: '#ef4444' }]}>
                        -{item.amount.toLocaleString('en-US')} {c.sar}
                      </Text>
                    </View>
                  ))}
                  <View style={[styles.detailRow, { borderBottomWidth: 0, flexDirection: rowDir }]}>
                    <Text style={[styles.detailLabel, { color: '#ef4444', fontWeight: '800' }]}>{c.totalDeductions}</Text>
                    <Text style={[styles.detailVal, { color: '#ef4444', fontWeight: '800' }]}>
                      -{totalDeductions.toLocaleString('en-US')} {c.sar}
                    </Text>
                  </View>
                </>
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    maxHeight: '86%',
  },
  handleWrap: { alignItems: 'center', paddingVertical: 10 },
  handle: { width: 42, height: 4.5, borderRadius: 3 },
  headerRow: { justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  headerIconBox: { width: 36, height: 36, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 16.5, fontWeight: '800' },
  heroCard: {
    borderRadius: 22,
    paddingTop: 18,
    paddingBottom: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  heroLabel: { fontSize: 12, fontWeight: '700', color: 'rgba(255, 255, 255, 0.85)' },
  heroAmount: { fontSize: 34, fontWeight: '900', color: '#ffffff' },
  ratePill: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  ratePillText: { fontSize: 11.5, fontWeight: '800', color: '#ffffff' },
  heroStrip: {
    width: '100%',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
  },
  heroCell: { flex: 1, alignItems: 'center', gap: 2 },
  heroCellLbl: { fontSize: 10.5, fontWeight: '600', color: 'rgba(255, 255, 255, 0.8)' },
  heroCellVal: { fontSize: 14, fontWeight: '800', color: '#ffffff' },
  heroDivider: { width: 1, height: 24, backgroundColor: 'rgba(255, 255, 255, 0.24)' },
  sectionBox: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12 },
  sectionHeadRow: { alignItems: 'center', gap: 8, marginBottom: 8 },
  secIcon: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 13.5, fontWeight: '800' },
  detailRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  detailLabel: { fontSize: 13, fontWeight: '600' },
  detailVal: { fontSize: 13, fontWeight: '700' },
});
