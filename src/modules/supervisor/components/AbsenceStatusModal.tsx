import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../types/delegate';

export type AbsenceStatusCode =
  | 'absent'
  | 'no_shift'
  | 'sick_with_report'
  | 'sick_without_report'
  | 'doc_issue'
  | 'present';

export type EmployeeWorkStatus = 'ACTIVE' | 'SICK_LEAVE' | 'DOC_ISSUE';

export interface AbsenceStatusMeta {
  code: AbsenceStatusCode;
  label: string;
  shortLabel: string;
  subtitle: string;
  color: string;
  bgLight: string;
  bgDark: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export const ABSENCE_STATUS_OPTIONS: AbsenceStatusMeta[] = [
  {
    code: 'absent',
    label: 'غياب',
    shortLabel: 'غياب',
    subtitle: 'غياب بدون عذر — خصم 50 ريال',
    color: '#ef4444',
    bgLight: '#fef2f2',
    bgDark: 'rgba(239, 68, 68, 0.14)',
    icon: 'close-circle-outline',
  },
  {
    code: 'sick_with_report',
    label: 'مريض (بتقرير)',
    shortLabel: 'مريض',
    subtitle: 'إجازة مرضية بتقرير طبي معتمد',
    color: '#2563eb',
    bgLight: '#eff6ff',
    bgDark: 'rgba(37, 99, 235, 0.16)',
    icon: 'medkit-outline',
  },
  {
    code: 'sick_without_report',
    label: 'مريض (بدون تقرير)',
    shortLabel: 'مريض',
    subtitle: 'إجازة مرضية بدون تقديم تقرير طبي',
    color: '#2563eb',
    bgLight: '#eff6ff',
    bgDark: 'rgba(37, 99, 235, 0.16)',
    icon: 'bandage-outline',
  },
  {
    code: 'no_shift',
    label: 'بدون شفت',
    shortLabel: 'بدون شفت',
    subtitle: 'لا يوجد شفت في هذا اليوم — بدون خصم',
    color: '#212121',
    bgLight: '#f3f4f6',
    bgDark: 'rgba(255, 255, 255, 0.10)',
    icon: 'time-outline',
  },
  {
    code: 'doc_issue',
    label: 'بدون شفت (مشكلة وثائق)',
    shortLabel: 'بدون شفت',
    subtitle: 'متوقف عن العمل بسبب الإقامة أو الرخصة',
    color: '#212121',
    bgLight: '#f3f4f6',
    bgDark: 'rgba(255, 255, 255, 0.10)',
    icon: 'document-text-outline',
  },
];

export const getAbsenceStatusMeta = (status?: string): AbsenceStatusMeta | null => {
  const s = String(status || '').toLowerCase();
  return ABSENCE_STATUS_OPTIONS.find((o) => o.code === s) || null;
};

interface AbsenceStatusModalProps {
  visible: boolean;
  employeeName: string;
  currentStatus?: string;
  currentWorkStatus?: string;
  dateKey: string;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onSelectStatus: (code: AbsenceStatusCode, note: string) => void;
  onChangeWorkStatus: (workStatus: EmployeeWorkStatus) => void;
  onClose: () => void;
}

export const AbsenceStatusModal: React.FC<AbsenceStatusModalProps> = ({
  visible,
  employeeName,
  currentStatus,
  currentWorkStatus,
  dateKey,
  colors,
  isDarkMode,
  isRTL,
  onSelectStatus,
  onChangeWorkStatus,
  onClose,
}) => {
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const workStatus = String(currentWorkStatus || 'ACTIVE').toUpperCase() as EmployeeWorkStatus;
  const isExcluded = workStatus === 'SICK_LEAVE' || workStatus === 'DOC_ISSUE';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: isDarkMode ? '#121212' : '#FFFFFF', borderColor: colors.border }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.handle} />
          <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
            {employeeName}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            تصنيف حالة يوم {dateKey}
          </Text>

          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            <View style={styles.optionsList}>
              {ABSENCE_STATUS_OPTIONS.map((opt) => {
                const selected = String(currentStatus || '').toLowerCase() === opt.code;
                const dotColor = opt.color === '#212121' && isDarkMode ? '#f5f5f5' : opt.color;
                return (
                  <TouchableOpacity
                    key={opt.code}
                    activeOpacity={0.8}
                    onPress={() => onSelectStatus(opt.code, opt.label)}
                    style={[
                      styles.optionRow,
                      {
                        flexDirection: rowDir,
                        backgroundColor: selected
                          ? isDarkMode
                            ? opt.bgDark
                            : opt.bgLight
                          : isDarkMode
                            ? 'rgba(255,255,255,0.04)'
                            : '#f8f9fa',
                        borderColor: selected ? dotColor : colors.border,
                      },
                    ]}
                  >
                    <View style={[styles.colorDot, { backgroundColor: dotColor }]} />
                    <View style={[styles.optTextWrap, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                      <Text style={[styles.optLabel, { color: colors.textPrimary }]}>
                        {opt.label}
                      </Text>
                      <Text style={[styles.optSub, { color: colors.textSecondary }]}>
                        {opt.subtitle}
                      </Text>
                    </View>
                    {selected && <Ionicons name="checkmark-circle" size={20} color={dotColor} />}
                  </TouchableOpacity>
                );
              })}

              {Boolean(currentStatus && currentStatus !== 'present') && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => onSelectStatus('present', '')}
                  style={[
                    styles.clearBtn,
                    { flexDirection: rowDir, borderColor: colors.border, backgroundColor: colors.bg },
                  ]}
                >
                  <Ionicons name="refresh-outline" size={18} color="#16a34a" />
                  <Text style={[styles.clearBtnText, { color: '#16a34a' }]}>
                    إلغاء تسجيل الغياب لهذا اليوم
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <Text style={[styles.sectionTitle, { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' }]}>
              القوة الأساسية في الميدان (استبعاد مؤقت من حساب القوة)
            </Text>

            <View style={styles.workStatusCol}>
              {isExcluded ? (
                <TouchableOpacity
                  activeOpacity={0.82}
                  onPress={() => onChangeWorkStatus('ACTIVE')}
                  style={[styles.wsBtn, { flexDirection: rowDir, backgroundColor: '#16a34a' }]}
                >
                  <Ionicons name="checkmark-done-outline" size={19} color="#ffffff" />
                  <Text style={styles.wsBtnTextLight}>إرجاع الموظف للقوة الأساسية (نشط)</Text>
                </TouchableOpacity>
              ) : (
                <>
                  <TouchableOpacity
                    activeOpacity={0.82}
                    onPress={() => onChangeWorkStatus('SICK_LEAVE')}
                    style={[
                      styles.wsBtn,
                      {
                        flexDirection: rowDir,
                        backgroundColor: isDarkMode ? 'rgba(2,132,199,0.16)' : '#e0f2fe',
                        borderWidth: 1,
                        borderColor: '#0284c7',
                      },
                    ]}
                  >
                    <Ionicons name="medkit-outline" size={19} color="#0284c7" />
                    <Text style={[styles.wsBtnText, { color: '#0284c7' }]}>
                      إجازة مرضية (استبعاد من القوة الأساسية)
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.82}
                    onPress={() => onChangeWorkStatus('DOC_ISSUE')}
                    style={[
                      styles.wsBtn,
                      {
                        flexDirection: rowDir,
                        backgroundColor: isDarkMode ? 'rgba(124,58,237,0.16)' : '#ede9fe',
                        borderWidth: 1,
                        borderColor: '#7c3aed',
                      },
                    ]}
                  >
                    <Ionicons name="card-outline" size={19} color="#7c3aed" />
                    <Text style={[styles.wsBtnText, { color: '#7c3aed' }]}>
                      مشكلة إقامة أو رخصة (استبعاد من القوة الأساسية)
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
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
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 24,
    maxHeight: '85%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#94a3b8',
    alignSelf: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 17, fontWeight: '900', textAlign: 'center' },
  subtitle: { fontSize: 12.5, fontWeight: '600', textAlign: 'center', marginTop: 3, marginBottom: 14 },
  scroll: { flexGrow: 0 },
  optionsList: { gap: 8 },
  optionRow: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 11,
    alignItems: 'center',
    gap: 10,
  },
  colorDot: { width: 12, height: 12, borderRadius: 6, marginHorizontal: 4 },
  optTextWrap: { flex: 1, gap: 2 },
  optLabel: { fontSize: 14, fontWeight: '800' },
  optSub: { fontSize: 11.5, fontWeight: '600' },
  clearBtn: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
  },
  clearBtnText: { fontSize: 13, fontWeight: '800' },
  divider: { height: 1, marginVertical: 14 },
  sectionTitle: { fontSize: 12, fontWeight: '800', marginBottom: 10 },
  workStatusCol: { gap: 8, paddingBottom: 4 },
  wsBtn: {
    borderRadius: 13,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  wsBtnText: { fontSize: 13, fontWeight: '800' },
  wsBtnTextLight: { fontSize: 13.5, fontWeight: '800', color: '#ffffff' },
});
