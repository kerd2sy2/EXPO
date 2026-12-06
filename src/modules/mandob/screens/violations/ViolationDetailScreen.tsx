import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Image,
  StyleSheet,
  DeviceEventEmitter,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmployeeProfile, Language, ThemeColors } from '../../../../types/delegate';
import { DelegateViolation } from '../../../../services/api';
import {
  formatViolationDate,
  getViolationStatusBadge,
  isPenaltyViolation,
  translateViolationReason,
} from './violationsHelpers';
import { buildViolationTimelineSteps, TIMELINE_LABELS } from './violationTimelineHelper';
import { ViolationDisputeModal } from './ViolationDisputeModal';

interface ViolationDetailScreenProps {
  item: DelegateViolation;
  employee?: EmployeeProfile | null;
  refreshing?: boolean;
  onRefresh?: () => void;
  topOffset?: number;
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  t: any;
  lang: Language;
}

const DETAIL_COPY: Record<
  Language,
  { stepsTitle: string; reportLabel: string }
> = {
  ar: { stepsTitle: 'خطوات ومراحل الخصم', reportLabel: 'التقرير المرفق' },
  en: { stepsTitle: 'Status Timeline', reportLabel: 'Attached Report' },
  ur: { stepsTitle: 'کٹوتی کے مراحل', reportLabel: 'رپورٹ' },
  bn: { stepsTitle: 'অগ্রগতির ধাপসমূহ', reportLabel: 'রিপোর্ট' },
};

export const ViolationDetailScreen: React.FC<ViolationDetailScreenProps> = ({
  item,
  employee,
  refreshing = false,
  onRefresh,
  topOffset = 0,
  onScroll,
  colors,
  isDarkMode,
  isRTL,
  t,
  lang,
}) => {
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [disputedIds, setDisputedIds] = useState<Record<string, boolean>>({});

  const copy = DETAIL_COPY[lang] || DETAIL_COPY.ar;
  const tl = TIMELINE_LABELS[lang] || TIMELINE_LABELS.ar;
  const badge = getViolationStatusBadge(item.status, isDarkMode, t);
  const isPenalty = isPenaltyViolation(item.reason, (item as any).record_type);
  const amount = Number(item.amount || 0);
  const unit = t.sar || 'ر.س';
  const dateText = formatViolationDate(item.violation_date, lang);
  const steps = buildViolationTimelineSteps(item, lang, unit);
  const reportBody = (item.notes || '').trim();

  const rawHistStr =
    typeof (item as any).history_log === 'string'
      ? (item as any).history_log
      : JSON.stringify((item as any).history_log || '');
  const hasAlreadyDisputed =
    Boolean(disputedIds[item.id]) ||
    String(item.status || '').toUpperCase() === 'DISPUTED' ||
    rawHistStr.includes('"DISPUTED"');

  useEffect(() => {
    DeviceEventEmitter.emit('AAMS_VIOLATION_CAN_DISPUTE', !hasAlreadyDisputed);
    return () => {
      DeviceEventEmitter.emit('AAMS_VIOLATION_CAN_DISPUTE', false);
    };
  }, [hasAlreadyDisputed]);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('AAMS_OPEN_VIOLATION_DISPUTE', () => {
      if (!hasAlreadyDisputed) setShowDisputeModal(true);
    });
    return () => sub.remove();
  }, [hasAlreadyDisputed]);

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const surfaceBg = isDarkMode ? 'rgba(255, 255, 255, 0.035)' : '#fffbf8';
  const surfaceBorder = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#f0e4db';

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        alwaysBounceVertical
        contentContainerStyle={[
          styles.scrollContent,
          topOffset > 0 && { paddingTop: topOffset + 12 },
        ]}
        onScroll={onScroll}
        scrollEventThrottle={16}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={Boolean(refreshing)}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
              progressViewOffset={topOffset}
            />
          ) : undefined
        }
      >
        {/* Compact Top Strip: Amount + Status + Date */}
        <View
          style={[
            styles.compactStrip,
            { backgroundColor: colors.card, borderColor: colors.border, flexDirection: rowDir },
          ]}
        >
          <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start', gap: 3 }}>
            <Text style={[styles.stripReason, { color: colors.textPrimary, textAlign: alignTxt }]} numberOfLines={1}>
              {translateViolationReason(item.reason, lang, isPenalty)}
            </Text>
            <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8 }}>
              <View style={[styles.statusBadge, { backgroundColor: badge.bg, borderColor: badge.border, flexDirection: rowDir }]}>
                <Ionicons name={badge.icon} size={11} color={badge.text} />
                <Text style={[styles.statusBadgeText, { color: badge.text }]}>{badge.label}</Text>
              </View>
              {dateText ? (
                <Text style={[styles.dateText, { color: colors.textSecondary }]}>{dateText}</Text>
              ) : null}
            </View>
          </View>

          <View style={[styles.amountPill, { backgroundColor: isDarkMode ? 'rgba(239,68,68,0.14)' : '#fef2f2', flexDirection: rowDir }]}>
            <Text style={styles.amountText}>-{amount.toLocaleString('en-US')}</Text>
            <Image
              source={require('../../../../../assets/images/symbols/saudi_riyal.webp')}
              style={[styles.riyalMini, { tintColor: '#ef4444' }]}
              resizeMode="contain"
            />
          </View>
        </View>

        {/* Report Card — ONLY shown when a report actually exists */}
        {reportBody ? (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.sectionHeaderRow, { flexDirection: rowDir }]}>
              <View style={[styles.sectionIconBox, { backgroundColor: colors.primaryLight }]}>
                <Ionicons name="document-text-outline" size={16} color={colors.primary} />
              </View>
              <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
                {copy.reportLabel}
              </Text>
            </View>
            <View style={[styles.reportSurface, { backgroundColor: surfaceBg, borderColor: surfaceBorder }]}>
              <Text style={[styles.reportText, { color: colors.textPrimary, textAlign: alignTxt }]}>
                {reportBody}
              </Text>
            </View>
          </View>
        ) : null}

        {/* Steps Timeline (Main Focus) */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.sectionHeaderRow, { flexDirection: rowDir }]}>
            <View style={[styles.sectionIconBox, { backgroundColor: isDarkMode ? 'rgba(16,185,129,0.14)' : '#ecfdf5' }]}>
              <Ionicons name="git-commit-outline" size={17} color="#10b981" />
            </View>
            <Text style={[styles.sectionHeading, { color: colors.textPrimary }]}>
              {copy.stepsTitle}
            </Text>
          </View>

          <View style={{ marginTop: 4 }}>
            {steps.map((step, idx) => {
              const isLast = idx === steps.length - 1;
              const dotColor =
                step.state === 'done'
                  ? '#10b981'
                  : step.state === 'active'
                    ? colors.primary
                    : isDarkMode ? '#334155' : '#cbd5e1';
              const lineColor =
                step.state === 'done'
                  ? '#10b98155'
                  : isDarkMode ? '#27272a' : '#e5e7eb';

              return (
                <View key={step.key} style={[styles.stepRow, { flexDirection: rowDir }]}>
                  <View style={styles.stepRail}>
                    <View
                      style={[
                        styles.stepDot,
                        {
                          backgroundColor: step.state === 'upcoming' ? 'transparent' : dotColor,
                          borderColor: dotColor,
                        },
                      ]}
                    >
                      {step.state === 'done' ? (
                        <Ionicons name="checkmark" size={13} color="#ffffff" />
                      ) : step.state === 'active' ? (
                        <View style={styles.stepActiveInner} />
                      ) : null}
                    </View>
                    {!isLast ? (
                      <View style={[styles.stepConnector, { backgroundColor: lineColor }]} />
                    ) : null}
                  </View>

                  <View
                    style={[
                      styles.stepCard,
                      {
                        backgroundColor: surfaceBg,
                        borderColor: step.state === 'active' ? colors.primary + '45' : surfaceBorder,
                        marginBottom: isLast ? 0 : 10,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.stepTitle,
                        {
                          color: step.state === 'upcoming' ? colors.textSecondary : colors.textPrimary,
                          textAlign: alignTxt,
                        },
                      ]}
                    >
                      {step.title}
                    </Text>

                    {step.paymentAmount ? (
                      <View style={[styles.stepFieldRow, { flexDirection: rowDir }]}>
                        <Text style={[styles.stepFieldLabel, { color: colors.textSecondary }]}>
                          {step.amountLabel || tl.paymentLabel}:
                        </Text>
                        <Text style={[styles.stepFieldValue, { color: step.amountColor || '#10b981' }]}>
                          {step.paymentAmount}
                        </Text>
                      </View>
                    ) : null}

                    {step.remainingAmount ? (
                      <View style={[styles.stepFieldRow, { flexDirection: rowDir }]}>
                        <Text style={[styles.stepFieldLabel, { color: colors.textSecondary }]}>
                          {tl.remainingLabel}:
                        </Text>
                        <Text style={[styles.stepFieldValue, { color: '#f59e0b' }]}>
                          {step.remainingAmount}
                        </Text>
                      </View>
                    ) : null}

                    {step.extraDetails ? (
                      <Text style={[styles.stepExtraText, { color: colors.textSecondary, textAlign: alignTxt }]}>
                        {step.extraDetails}
                      </Text>
                    ) : null}

                    {step.timeText || step.dateText ? (
                      <View style={[styles.stepTimeDateBar, { flexDirection: rowDir }]}>
                        {step.timeText ? (
                          <View style={[styles.timeDateItem, { flexDirection: rowDir }]}>
                            <Ionicons name="time-outline" size={12} color={colors.textSecondary} />
                            <Text style={[styles.timeDateText, { color: colors.textSecondary }]}>
                              {step.timeText}
                            </Text>
                          </View>
                        ) : null}
                        {step.dateText ? (
                          <View style={[styles.timeDateItem, { flexDirection: rowDir }]}>
                            <Ionicons name="calendar-outline" size={12} color={colors.textSecondary} />
                            <Text style={[styles.timeDateText, { color: colors.textSecondary }]}>
                              {step.dateText}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <ViolationDisputeModal
        visible={showDisputeModal}
        item={item}
        employee={employee}
        onDisputeSubmitted={() => {
          setDisputedIds((prev) => ({ ...prev, [item.id]: true }));
          onRefresh?.();
        }}
        onClose={() => setShowDisputeModal(false)}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        lang={lang}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, gap: 12 },
  compactStrip: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  stripReason: { fontSize: 14.5, fontWeight: '800' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 999, borderWidth: 1, alignItems: 'center', gap: 4 },
  statusBadgeText: { fontSize: 10.5, fontWeight: '700' },
  dateText: { fontSize: 11.5, fontWeight: '600' },
  amountPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, alignItems: 'center', gap: 4 },
  amountText: { fontSize: 16, fontWeight: '900', color: '#ef4444' },
  riyalMini: { width: 13, height: 13 },
  card: { borderRadius: 20, borderWidth: 1, padding: 14, gap: 10 },
  sectionHeaderRow: { alignItems: 'center', gap: 8 },
  sectionIconBox: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  sectionHeading: { fontSize: 14, fontWeight: '800' },
  stepRow: { gap: 10, alignItems: 'stretch' },
  stepRail: { width: 22, alignItems: 'center', paddingTop: 12 },
  stepDot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  stepActiveInner: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#ffffff' },
  stepConnector: { width: 2, flex: 1, minHeight: 14, marginVertical: 3 },
  stepCard: { flex: 1, borderRadius: 14, borderWidth: 1, padding: 11, gap: 4 },
  stepTitle: { fontSize: 13.5, fontWeight: '800' },
  stepFieldRow: { alignItems: 'center', gap: 5 },
  stepFieldLabel: { fontSize: 12, fontWeight: '600' },
  stepFieldValue: { fontSize: 12.5, fontWeight: '800' },
  stepExtraText: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  stepTimeDateBar: { marginTop: 4, alignItems: 'center', gap: 12 },
  timeDateItem: { alignItems: 'center', gap: 4 },
  timeDateText: { fontSize: 11, fontWeight: '600' },
  reportSurface: { borderRadius: 13, borderWidth: 1, padding: 12 },
  reportText: { fontSize: 13.5, fontWeight: '600', lineHeight: 22 },
});
