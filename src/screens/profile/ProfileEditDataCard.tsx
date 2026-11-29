import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmployeeProfile, Language, ThemeColors } from '../../types/delegate';
import { ModuleErrorBoundary } from '../../components/error-boundaries/ModuleErrorBoundary';
import { profileScreenStyles as styles } from './profileScreenStyles';

export type ProfileEditFieldMode = 'phone' | 'iqama' | 'license';

interface ProfileEditDataCardProps {
  employee: EmployeeProfile;
  rawPhone: string;
  lang: Language;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onEditField: (mode: ProfileEditFieldMode) => void;
}

const LABELS: Record<Language, { phone: string; iqama: string; license: string; notSet: string; addPhone: string }> = {
  ar: { phone: 'رقم الهاتف', iqama: 'انتهاء الإقامة', license: 'انتهاء الرخصة', notSet: 'غير محدد', addPhone: 'إضافة رقم' },
  en: { phone: 'Phone Number', iqama: 'Iqama Expiry', license: 'License Expiry', notSet: 'Not set', addPhone: 'Add Phone' },
  ur: { phone: 'فون نمبر', iqama: 'اقامہ میعاد', license: 'لائسنس میعاد', notSet: 'مقرر نہیں', addPhone: 'نمبر شامل کریں' },
  bn: { phone: 'ফোন নম্বর', iqama: 'ইকামার মেয়াদ', license: 'লাইসেন্স মেয়াদ', notSet: 'নির্ধারিত নয়', addPhone: 'নম্বর যোগ করুন' },
};

const formatArabicUnit = (n: number, one: string, two: string, few: string, many: string): string => {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
};

const getExpiryCountdown = (
  dateStr: string | undefined,
  lang: Language
): { text: string; tone: 'ok' | 'warn' | 'danger' | 'none' } => {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}/.test(dateStr.trim())) {
    return { text: '', tone: 'none' };
  }
  const [ty, tm, td] = dateStr.trim().slice(0, 10).split('-').map(Number);
  const target = new Date(ty, tm - 1, td);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const abs = Math.abs(diffDays);
    const txt =
      lang === 'en' ? `Expired ${abs}d ago`
      : lang === 'ur' ? `${abs} دن پہلے ختم`
      : lang === 'bn' ? `${abs} দিন আগে শেষ`
      : `منتهية منذ ${formatArabicUnit(abs, 'يوم', 'يومين', 'أيام', 'يوم')}`;
    return { text: txt, tone: 'danger' };
  }
  if (diffDays === 0) {
    const txt = lang === 'en' ? 'Expires today' : lang === 'ur' ? 'آج ختم' : lang === 'bn' ? 'আজ শেষ' : 'تنتهي اليوم';
    return { text: txt, tone: 'danger' };
  }

  const tone: 'ok' | 'warn' | 'danger' = diffDays <= 15 ? 'danger' : diffDays <= 45 ? 'warn' : 'ok';

  // Exact calendar years / months / days difference
  let years = ty - today.getFullYear();
  let months = (tm - 1) - today.getMonth();
  let days = td - today.getDate();
  if (days < 0) {
    const prevMonthLastDay = new Date(ty, tm - 1, 0).getDate();
    days += prevMonthLastDay;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  if (lang === 'en') {
    if (years > 0) return { text: months > 0 ? `${years}y ${months}m left` : `${years}y left`, tone };
    if (months > 0) return { text: days > 0 ? `${months}m ${days}d left` : `${months}m left`, tone };
    return { text: `${diffDays}d left`, tone };
  }
  if (lang === 'ur') {
    if (years > 0) return { text: months > 0 ? `${years} سال ${months} ماہ باقی` : `${years} سال باقی`, tone };
    if (months > 0) return { text: days > 0 ? `${months} ماہ ${days} دن باقی` : `${months} ماہ باقی`, tone };
    return { text: `${diffDays} دن باقی`, tone };
  }
  if (lang === 'bn') {
    if (years > 0) return { text: months > 0 ? `${years} বছর ${months} মাস বাকি` : `${years} বছর বাকি`, tone };
    if (months > 0) return { text: days > 0 ? `${months} মাস ${days} দিন বাকি` : `${months} মাস বাকি`, tone };
    return { text: `${diffDays} দিন বাকি`, tone };
  }

  if (years > 0) {
    const yStr = formatArabicUnit(years, 'سنة', 'سنتين', 'سنوات', 'سنة');
    if (months > 0) return { text: `باقي ${yStr} و${formatArabicUnit(months, 'شهر', 'شهرين', 'أشهر', 'شهر')}`, tone };
    return { text: `باقي ${yStr}`, tone };
  }
  if (months > 0) {
    const mStr = formatArabicUnit(months, 'شهر', 'شهرين', 'أشهر', 'شهر');
    if (days > 0) return { text: `باقي ${mStr} و${formatArabicUnit(days, 'يوم', 'يومين', 'أيام', 'يوم')}`, tone };
    return { text: `باقي ${mStr}`, tone };
  }
  return { text: `باقي ${formatArabicUnit(diffDays, 'يوم', 'يومين', 'أيام', 'يوم')}`, tone };
};

export const ProfileEditDataCard: React.FC<ProfileEditDataCardProps> = React.memo(
  ({ employee, rawPhone, lang, colors, isDarkMode, isRTL, onEditField }) => {
    const l = LABELS[lang] || LABELS.ar;

    const cards = [
      {
        mode: 'phone' as ProfileEditFieldMode,
        label: l.phone,
        value: rawPhone || l.addPhone,
        icon: 'call-outline' as const,
        iconColor: '#10b981',
        iconBg: isDarkMode ? 'rgba(16,185,129,0.16)' : '#ecfdf5',
        countdown: { text: '', tone: 'none' as const },
      },
      {
        mode: 'iqama' as ProfileEditFieldMode,
        label: l.iqama,
        value: employee.iqama_expiration_date ? employee.iqama_expiration_date.slice(0, 10) : l.notSet,
        icon: 'id-card-outline' as const,
        iconColor: '#3b82f6',
        iconBg: isDarkMode ? 'rgba(59,130,246,0.16)' : '#eff6ff',
        countdown: getExpiryCountdown(employee.iqama_expiration_date, lang),
      },
      {
        mode: 'license' as ProfileEditFieldMode,
        label: l.license,
        value: employee.license_expiration_date ? employee.license_expiration_date.slice(0, 10) : l.notSet,
        icon: 'car-outline' as const,
        iconColor: '#f59e0b',
        iconBg: isDarkMode ? 'rgba(245,158,11,0.16)' : '#fffbeb',
        countdown: getExpiryCountdown(employee.license_expiration_date, lang),
      },
    ];

    return (
      <ModuleErrorBoundary moduleName="بيانات الملف الشخصي" colors={colors}>
        <View style={{ marginBottom: 6 }}>
          {cards.map((card) => {
            const pillColors =
              card.countdown.tone === 'danger'
                ? { bg: isDarkMode ? 'rgba(239,68,68,0.18)' : '#fef2f2', txt: '#ef4444' }
                : card.countdown.tone === 'warn'
                  ? { bg: isDarkMode ? 'rgba(245,158,11,0.18)' : '#fffbeb', txt: '#d97706' }
                  : { bg: isDarkMode ? 'rgba(16,185,129,0.16)' : '#ecfdf5', txt: '#10b981' };

            return (
              <TouchableOpacity
                key={card.mode}
                activeOpacity={0.82}
                onPress={() => onEditField(card.mode)}
                style={[
                  localStyles.fieldCard,
                  { backgroundColor: colors.card, borderColor: colors.border, flexDirection: isRTL ? 'row-reverse' : 'row' },
                ]}
              >
                <View style={[styles.infoIconBox, { backgroundColor: card.iconBg, width: 38, height: 38, borderRadius: 12 }]}>
                  <Ionicons name={card.icon} size={19} color={isDarkMode ? '#f5f5f5' : '#212121'} />
                </View>
                <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                  <Text style={[localStyles.fieldTitle, { color: colors.textSecondary }]}>{card.label}</Text>
                  <View style={[localStyles.fieldValRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                    <Text style={[localStyles.fieldVal, { color: colors.textPrimary }]}>{card.value}</Text>
                    {card.countdown.text ? (
                      <View style={[localStyles.countdownPill, { backgroundColor: pillColors.bg }]}>
                        <Text style={[localStyles.countdownTxt, { color: pillColors.txt }]}>{card.countdown.text}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
                <Ionicons name="create-outline" size={17} color={colors.primary} />
              </TouchableOpacity>
            );
          })}
        </View>
      </ModuleErrorBoundary>
    );
  }
);

const localStyles = StyleSheet.create({
  fieldCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: 12,
    alignItems: 'center',
    gap: 12,
  },
  fieldTitle: { fontSize: 12, fontWeight: '600', marginBottom: 3 },
  fieldValRow: { alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  fieldVal: { fontSize: 14.5, fontWeight: '800' },
  countdownPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 9 },
  countdownTxt: { fontSize: 11.5, fontWeight: '800' },
});
