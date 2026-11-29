import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Language, ThemeColors } from '../../../../types/delegate';
import {
  ADVANCES_COPY,
  EmployeeAdvanceItem,
  getAdvanceStatusMeta,
} from './advanceTypes';

interface AdvanceDetailModalProps {
  item: EmployeeAdvanceItem | null;
  onClose: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang: Language;
}

const DETAIL_COPY: Record<
  Language,
  {
    timelineTitle: string;
    stepRequested: string;
    stepApproved: string;
    stepRejected: string;
    stepDisbursed: string;
    approvedBy: string;
    rejectedBy: string;
    disbursedBy: string;
    scheduledFor: string;
    notDeducted: string;
    deductedFromSalary: string;
    notesLabel: string;
    waitingApproval: string;
    waitingDisbursement: string;
  }
> = {
  ar: {
    timelineTitle: 'سجل خطوات السلفة',
    stepRequested: 'تم تقديم طلب السلفة',
    stepApproved: 'تمت موافقة الإدارة',
    stepRejected: 'تم رفض الطلب',
    stepDisbursed: 'تم تسليم المبلغ للمندوب',
    approvedBy: 'الموافقة بواسطة:',
    rejectedBy: 'الرفض بواسطة:',
    disbursedBy: 'المشرف المسلّم:',
    scheduledFor: 'موعد الصرف المحدد:',
    notDeducted: 'لا تُخصم من الراتب',
    deductedFromSalary: 'تُخصم من الراتب المتوقع عند الصرف',
    notesLabel: 'الملاحظات',
    waitingApproval: 'بانتظار مراجعة وموافقة الإدارة',
    waitingDisbursement: 'بانتظار تسليم المبلغ من مشرف الفرع',
  },
  en: {
    timelineTitle: 'Advance Timeline',
    stepRequested: 'Advance Request Submitted',
    stepApproved: 'Approved by Management',
    stepRejected: 'Request Rejected',
    stepDisbursed: 'Cash Disbursed to Driver',
    approvedBy: 'Approved by:',
    rejectedBy: 'Rejected by:',
    disbursedBy: 'Disbursed by Supervisor:',
    scheduledFor: 'Scheduled Disbursement:',
    notDeducted: 'Not deducted from salary',
    deductedFromSalary: 'Deducted from expected salary upon disbursement',
    notesLabel: 'Notes',
    waitingApproval: 'Waiting for management approval',
    waitingDisbursement: 'Waiting for branch supervisor disbursement',
  },
  ur: {
    timelineTitle: 'سلفہ کے مراحل',
    stepRequested: 'درخواست جمع کرائی گئی',
    stepApproved: 'انتظامیہ کی منظوری',
    stepRejected: 'درخواست مسترد',
    stepDisbursed: 'سپروائزر نے رقم حوالے کی',
    approvedBy: 'منظور کنندہ:',
    rejectedBy: 'مسترد کنندہ:',
    disbursedBy: 'رقم دینے والا سپروائزر:',
    scheduledFor: 'ادائیگی کا وقت:',
    notDeducted: 'تنخواہ سے منہا نہیں',
    deductedFromSalary: 'ادائیگی پر تنخواہ سے منہا',
    notesLabel: 'نوٹس',
    waitingApproval: 'انتظامیہ کی منظوری کا انتظار ہے',
    waitingDisbursement: 'سپروائزر سے رقم ملنے کا انتظار ہے',
  },
  bn: {
    timelineTitle: 'অগ্রিমের ধাপসমূহ',
    stepRequested: 'অগ্রিমের আবেদন জমা হয়েছে',
    stepApproved: 'ম্যানেজমেন্ট অনুমোদন করেছে',
    stepRejected: 'আবেদন প্রত্যাখ্যাত হয়েছে',
    stepDisbursed: 'সুপারভাইজার টাকা হস্তান্তর করেছেন',
    approvedBy: 'অনুমোদনকারী:',
    rejectedBy: 'প্রত্যাখ্যানকারী:',
    disbursedBy: 'হস্তান্তরকারী সুপারভাইজার:',
    scheduledFor: 'প্রদানের সময়:',
    notDeducted: 'বেতন থেকে কর্তন নয়',
    deductedFromSalary: 'প্রদানের পর প্রত্যাশিত বেতন থেকে কর্তন',
    notesLabel: 'নোট',
    waitingApproval: 'ম্যানেজমেন্টের অনুমোদনের অপেক্ষায়',
    waitingDisbursement: 'সুপারভাইজারের কাছ থেকে গ্রহণের অপেক্ষায়',
  },
};

function formatDateTime(iso: string | undefined, lang: Language): string {
  if (!iso) return '';
  try {
    const normalized = iso.includes('T') ? iso : iso.replace(' ', 'T');
    const d = new Date(normalized);
    if (isNaN(d.getTime())) return iso.replace('T', ' ');
    return d.toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const AdvanceDetailModal: React.FC<AdvanceDetailModalProps> = ({
  item,
  onClose,
  colors,
  isDarkMode,
  isRTL,
  lang,
}) => {
  const insets = useSafeAreaInsets();
  const copy = ADVANCES_COPY[lang] || ADVANCES_COPY.ar;
  const dc = DETAIL_COPY[lang] || DETAIL_COPY.ar;
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';

  if (!item) return null;

  const st = getAdvanceStatusMeta(item.status, copy);
  const rawStatus = String(item.status || 'pending').toLowerCase();
  const isInternet = item.type === 'internet_advance';
  const amt = Number(item.amount) || 0;

  type StepEntry = {
    key: string;
    title: string;
    actor?: string;
    details?: string;
    date?: string;
    color: string;
    pending?: boolean;
  };

  const steps: StepEntry[] = [
    {
      key: 'requested',
      title: dc.stepRequested,
      date: formatDateTime(item.created_at, lang),
      color: colors.primary,
    },
  ];

  if (rawStatus === 'rejected') {
    steps.push({
      key: 'rejected',
      title: dc.stepRejected,
      actor: item.rejected_by_name ? `${dc.rejectedBy} ${item.rejected_by_name}` : undefined,
      date: formatDateTime(item.rejected_at, lang),
      color: '#dc2626',
    });
  } else if (rawStatus === 'approved' || rawStatus === 'disbursed') {
    steps.push({
      key: 'approved',
      title: dc.stepApproved,
      actor: item.approved_by_name ? `${dc.approvedBy} ${item.approved_by_name}` : undefined,
      details: item.disbursement_at
        ? `${dc.scheduledFor} ${formatDateTime(item.disbursement_at, lang)}`
        : undefined,
      date: formatDateTime(item.approved_at, lang),
      color: '#2563eb',
    });

    if (rawStatus === 'disbursed') {
      steps.push({
        key: 'disbursed',
        title: dc.stepDisbursed,
        actor: item.disbursed_by_name ? `${dc.disbursedBy} ${item.disbursed_by_name}` : undefined,
        date: formatDateTime(item.disbursed_at, lang),
        color: '#059669',
      });
    } else {
      steps.push({
        key: 'waiting_disburse',
        title: dc.waitingDisbursement,
        color: '#94a3b8',
        pending: true,
      });
    }
  } else {
    steps.push({
      key: 'waiting_approve',
      title: dc.waitingApproval,
      color: '#94a3b8',
      pending: true,
    });
  }

  const surfaceBg = isDarkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc';

  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
              borderColor: colors.border,
              overflow: 'hidden',
              paddingBottom: Math.max(insets.bottom, 18),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.border }]} />

          <View style={[styles.headerRow, { flexDirection: rowDir }]}>
            <View style={{ flex: 1, flexDirection: rowDir, alignItems: 'center', gap: 10 }}>
              <View
                style={[
                  styles.iconBox,
                  {
                    backgroundColor: isInternet
                      ? isDarkMode
                        ? 'rgba(37,99,235,0.16)'
                        : '#eff6ff'
                      : isDarkMode
                        ? 'rgba(16,185,129,0.16)'
                        : '#ecfdf5',
                  },
                ]}
              >
                <Ionicons
                  name={isInternet ? 'wifi' : 'cash-outline'}
                  size={22}
                  color={isDarkMode ? '#f5f5f5' : '#212121'}
                />
              </View>
              <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                <Text style={[styles.amountTitle, { color: colors.textPrimary }]}>
                  {amt.toLocaleString('en-US')} {copy.sar}
                </Text>
                <Text style={{ fontSize: 12, fontWeight: '600', color: isInternet ? '#2563eb' : colors.textSecondary }}>
                  {isInternet ? dc.notDeducted : dc.deductedFromSalary}
                </Text>
              </View>
            </View>
            <View style={[styles.badge, { backgroundColor: st.bg }]}>
              <Text style={[styles.badgeTxt, { color: st.color }]}>{st.label}</Text>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} nestedScrollEnabled contentContainerStyle={{ paddingBottom: 8 }}>
            {!!item.notes && (
              <View style={[styles.box, { backgroundColor: surfaceBg, borderColor: colors.border }]}>
                <Text style={[styles.boxLabel, { color: colors.textSecondary, textAlign }]}>{dc.notesLabel}</Text>
                <Text style={[styles.boxText, { color: colors.textPrimary, textAlign }]}>{item.notes}</Text>
              </View>
            )}

            <Text style={[styles.sectionTitle, { color: colors.textSecondary, textAlign }]}>
              {dc.timelineTitle}
            </Text>

            <View style={[styles.timelineCard, { backgroundColor: surfaceBg, borderColor: colors.border }]}>
              {steps.map((step, idx) => {
                const isLast = idx === steps.length - 1;
                return (
                  <View key={step.key} style={[styles.tlRow, { flexDirection: rowDir }]}>
                    <View style={styles.tlRail}>
                      <View
                        style={[
                          styles.tlDot,
                          {
                            backgroundColor: step.pending ? 'transparent' : step.color,
                            borderWidth: step.pending ? 2 : 0,
                            borderColor: step.color,
                          },
                        ]}
                      />
                      {!isLast && <View style={[styles.tlLine, { backgroundColor: colors.border }]} />}
                    </View>
                    <View style={[styles.tlBody, { paddingBottom: isLast ? 2 : 16 }]}>
                      <Text
                        style={[
                          styles.tlTitle,
                          { color: step.pending ? colors.textSecondary : colors.textPrimary, textAlign },
                        ]}
                      >
                        {step.title}
                      </Text>
                      {!!step.actor && (
                        <Text style={[styles.tlActor, { color: step.color, textAlign }]}>
                          {step.actor}
                        </Text>
                      )}
                      {!!step.details && (
                        <Text style={[styles.tlDetails, { color: colors.textSecondary, textAlign }]}>
                          {step.details}
                        </Text>
                      )}
                      {!!step.date && (
                        <Text style={[styles.tlDate, { color: colors.textSecondary, textAlign }]}>
                          {step.date}
                        </Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 18,
    paddingTop: 10,
    maxHeight: '84%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 14,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeTxt: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  box: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    marginBottom: 14,
  },
  boxLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 4,
  },
  boxText: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 8,
  },
  timelineCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  tlRow: {
    gap: 12,
  },
  tlRail: {
    width: 14,
    alignItems: 'center',
    paddingTop: 4,
  },
  tlDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
  },
  tlLine: {
    width: 2,
    flex: 1,
    marginTop: 4,
  },
  tlBody: {
    flex: 1,
  },
  tlTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  tlActor: {
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 3,
  },
  tlDetails: {
    fontSize: 12,
    marginTop: 3,
  },
  tlDate: {
    fontSize: 11.5,
    marginTop: 4,
  },
});
