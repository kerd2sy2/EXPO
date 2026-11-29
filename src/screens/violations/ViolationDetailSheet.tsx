import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Pressable,
  Image,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors, Language } from '../../types/delegate';
import { DelegateViolation } from '../../services/api';
import { formatViolationDate, isPenaltyViolation } from './violationsHelpers';
import {
  buildViolationTimelineSteps,
  TIMELINE_LABELS,
} from './violationTimelineHelper';

interface ViolationDetailSheetProps {
  item: DelegateViolation | null;
  onClose: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  t: any;
  lang: Language;
}

const SHEET_COPY: Record<
  Language,
  {
    penaltyTitle: string;
    violationTitle: string;
    stepsTitle: string;
    reportLabel: string;
    noNotes: string;
  }
> = {
  ar: {
    penaltyTitle: 'جزاء إداري',
    violationTitle: 'مخالفة مرورية',
    stepsTitle: 'مراحل التحديث والخصم',
    reportLabel: 'التقرير',
    noNotes: 'لا يوجد تقرير مسجل',
  },
  en: {
    penaltyTitle: 'Administrative Penalty',
    violationTitle: 'Traffic Violation',
    stepsTitle: 'Status Timeline',
    reportLabel: 'Report',
    noNotes: 'No report recorded',
  },
  ur: {
    penaltyTitle: 'انتظامی جرمانہ',
    violationTitle: 'ٹریفک خلاف ورزی',
    stepsTitle: 'کٹوتی کے مراحل',
    reportLabel: 'رپورٹ',
    noNotes: 'کوئی رپورٹ درج نہیں',
  },
  bn: {
    penaltyTitle: 'প্রশাসনিক জরিমানা',
    violationTitle: 'ট্রাফিক লঙ্ঘন',
    stepsTitle: 'অগ্রগতির ধাপসমূহ',
    reportLabel: 'রিপোর্ট',
    noNotes: 'কোনো রিপোর্ট নেই',
  },
};

export const ViolationDetailSheet: React.FC<ViolationDetailSheetProps> = ({
  item,
  onClose,
  colors,
  isDarkMode,
  isRTL,
  t,
  lang,
}) => {
  if (!item) return null;

  const copy = SHEET_COPY[lang] || SHEET_COPY.ar;
  const tl = TIMELINE_LABELS[lang] || TIMELINE_LABELS.ar;
  const isPenalty = isPenaltyViolation(item.reason);
  const amount = Number(item.amount || 0);
  const unit = t.sar || 'ر.س';
  const dateText = formatViolationDate(item.violation_date, lang);
  const steps = buildViolationTimelineSteps(item, lang, unit);

  const surfaceBg = isDarkMode ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc';
  const surfaceBorder = isDarkMode ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0';
  const rowDir = isRTL ? 'row-reverse' : 'row';

  return (
    <Modal
      visible={Boolean(item)}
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
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={[styles.handleBar, { backgroundColor: colors.border }]} />

          {/* Natural Header: Reason + Amount & Date + Close */}
          <View
            style={[
              styles.naturalHeader,
              { borderBottomColor: colors.border, flexDirection: rowDir },
            ]}
          >
            <View style={[styles.headerTitleCol, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
              <Text
                style={[styles.headerTitle, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}
                numberOfLines={2}
              >
                {item.reason || (isPenalty ? copy.penaltyTitle : copy.violationTitle)}
              </Text>
              <View style={[styles.headerMetaRow, { flexDirection: rowDir }]}>
                <View style={[styles.amountInline, { flexDirection: rowDir }]}>
                  <Text style={[styles.amountInlineText, { color: '#ef4444' }]}>
                    -{amount.toLocaleString('en-US')}
                  </Text>
                  <Image
                    source={require('../../../assets/images/symbols/saudi_riyal.webp')}
                    style={[styles.riyalMini, { tintColor: '#ef4444' }]}
                    resizeMode="contain"
                  />
                </View>
                {dateText ? (
                  <Text style={[styles.headerDateText, { color: colors.textSecondary }]}>
                    • {dateText}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.bodyContent}
          >
            {/* Structured Step-by-Step Operations Timeline */}
            <View style={[styles.blockCard, { backgroundColor: surfaceBg, borderColor: surfaceBorder }]}>
              <Text
                style={[
                  styles.blockHeading,
                  { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' },
                ]}
              >
                {copy.stepsTitle}
              </Text>

              {steps.map((step, idx) => {
                const isLast = idx === steps.length - 1;
                const dotColor =
                  step.state === 'done'
                    ? '#10b981'
                    : step.state === 'active'
                      ? '#f59e0b'
                      : isDarkMode ? '#334155' : '#cbd5e1';
                const lineColor =
                  step.state === 'done'
                    ? '#10b981'
                    : isDarkMode ? '#334155' : '#e2e8f0';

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
                          <Ionicons name="checkmark" size={12} color="#ffffff" />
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
                        styles.stepContentCol,
                        !isLast && { paddingBottom: 16 },
                      ]}
                    >
                      {/* 1. Title */}
                      <Text
                        style={[
                          styles.stepTitle,
                          {
                            color: step.state === 'upcoming' ? colors.textSecondary : colors.textPrimary,
                            textAlign: isRTL ? 'right' : 'left',
                          },
                        ]}
                      >
                        {step.title}
                      </Text>

                      {/* 2. Deduction Amount (Step 1) or Payment Amount (Installments) */}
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

                      {/* 3. Remaining Amount */}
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

                      {/* Extra Details (for reason/note edits) */}
                      {step.extraDetails ? (
                        <Text
                          style={[
                            styles.stepExtraText,
                            { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' },
                          ]}
                        >
                          {step.extraDetails}
                        </Text>
                      ) : null}

                      {/* 4. Time & 5. Date */}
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

            {/* Report */}
            <View style={[styles.blockCard, { backgroundColor: surfaceBg, borderColor: surfaceBorder }]}>
              <Text
                style={[
                  styles.blockHeading,
                  { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' },
                ]}
              >
                {copy.reportLabel}
              </Text>
              <Text
                style={[
                  styles.blockBody,
                  {
                    color: item.notes?.trim() ? colors.textPrimary : colors.textSecondary,
                    textAlign: isRTL ? 'right' : 'left',
                  },
                ]}
              >
                {item.notes?.trim() || copy.noNotes}
              </Text>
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
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, paddingTop: 10, paddingBottom: 24, maxHeight: '82%' },
  handleBar: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 10 },
  naturalHeader: { paddingHorizontal: 18, paddingBottom: 14, borderBottomWidth: 1, alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  headerTitleCol: { flex: 1, gap: 3 },
  headerTitle: { fontSize: 16.5, fontWeight: '800' },
  headerMetaRow: { alignItems: 'center', gap: 6 },
  amountInline: { alignItems: 'center', gap: 3 },
  amountInlineText: { fontSize: 13.5, fontWeight: '800' },
  riyalMini: { width: 12, height: 12 },
  headerDateText: { fontSize: 12.5, fontWeight: '600' },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  bodyContent: { paddingHorizontal: 18, paddingTop: 14, gap: 12 },
  blockCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  blockHeading: { fontSize: 12, fontWeight: '700' },
  blockBody: { fontSize: 14, fontWeight: '700', lineHeight: 21 },
  stepRow: { gap: 10, alignItems: 'stretch' },
  stepRail: { width: 22, alignItems: 'center', paddingTop: 2 },
  stepDot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  stepActiveInner: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#ffffff' },
  stepConnector: { width: 2, flex: 1, minHeight: 16, marginVertical: 2 },
  stepContentCol: { flex: 1, gap: 3 },
  stepTitle: { fontSize: 13.5, fontWeight: '800', marginBottom: 1 },
  stepFieldRow: { alignItems: 'center', gap: 5 },
  stepFieldLabel: { fontSize: 12, fontWeight: '600' },
  stepFieldValue: { fontSize: 12.5, fontWeight: '800' },
  stepExtraText: { fontSize: 12, fontWeight: '600', marginTop: 1 },
  stepTimeDateBar: { marginTop: 3, alignItems: 'center', gap: 12 },
  timeDateItem: { alignItems: 'center', gap: 4 },
  timeDateText: { fontSize: 11, fontWeight: '600' },
});
