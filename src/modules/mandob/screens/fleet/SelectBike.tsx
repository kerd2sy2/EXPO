import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Language, ThemeColors } from '../../../../types/delegate';

interface SelectBikeScreenProps {
  onOpenCameraScanner: () => void;
  onOpenSearchPage: () => void;
  onOpenManualPage: () => void;
  topOffset: number;
  colors: ThemeColors;
  isDarkMode: boolean;
  lang: Language;
}

const COPY: Record<
  Language,
  {
    cameraBtn: string;
    cameraSub: string;
    manualBtn: string;
    manualSub: string;
    searchBtn: string;
    searchSub: string;
  }
> = {
  ar: {
    cameraBtn: 'تصوير اللوحة',
    cameraSub: 'مسح تلقائي سريع بالكاميرا',
    manualBtn: 'إدخال يدوي',
    manualSub: 'كتابة أرقام وحروف اللوحة بنفسك',
    searchBtn: 'بحث بالرقم',
    searchSub: 'اختر اللوحة من القائمة بالبحث',
  },
  en: {
    cameraBtn: 'Scan Plate',
    cameraSub: 'Quick automatic camera scan',
    manualBtn: 'Manual Entry',
    manualSub: 'Type plate numbers and letters',
    searchBtn: 'Search Plate',
    searchSub: 'Find and pick from fleet list',
  },
  ur: {
    cameraBtn: 'کیمرے سے تصویر',
    cameraSub: 'کیمرے سے پلیٹ خودکار اسکین کریں',
    manualBtn: 'دستی اندراج',
    manualSub: 'پلیٹ کے نمبر اور حروف خود لکھیں',
    searchBtn: 'موٹرسائیکل تلاش کریں',
    searchSub: 'نمبر سے تلاش کر کے فہرست سے منتخب کریں',
  },
  bn: {
    cameraBtn: 'ক্যামেরা দিয়ে স্ক্যান',
    cameraSub: 'ক্যামেরা দিয়ে স্বয়ংক্রিয়ভাবে প্লেট স্ক্যান করুন',
    manualBtn: 'ম্যানুয়াল এন্ট্রি',
    manualSub: 'নিজেই প্লেটের নম্বর ও অক্ষর লিখুন',
    searchBtn: 'বাইক খুঁজুন',
    searchSub: 'নম্বর দিয়ে খুঁজে তালিকা থেকে নির্বাচন করুন',
  },
};

export const SelectBikeScreen: React.FC<SelectBikeScreenProps> = ({
  onOpenCameraScanner,
  onOpenSearchPage,
  onOpenManualPage,
  topOffset,
  colors,
  isDarkMode,
  lang,
}) => {
  const labels = COPY[lang] || COPY.ar;

  return (
    <View style={[styles.container, { paddingTop: topOffset + 18 }]}>
      {/* Card 1: Scan with Camera */}
      <TouchableOpacity
        style={[
          styles.featureCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
        activeOpacity={0.82}
        onPress={onOpenCameraScanner}
      >
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: isDarkMode ? 'rgba(249, 115, 22, 0.16)' : '#fff7ed' },
          ]}
        >
          <Ionicons name="camera" size={30} color={colors.primary} />
        </View>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
          {labels.cameraBtn}
        </Text>
        <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
          {labels.cameraSub}
        </Text>
      </TouchableOpacity>

      {/* Card 2: Search Plate Page */}
      <TouchableOpacity
        style={[
          styles.featureCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
        activeOpacity={0.82}
        onPress={onOpenSearchPage}
      >
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: isDarkMode ? 'rgba(16, 185, 129, 0.16)' : '#ecfdf5' },
          ]}
        >
          <Ionicons
            name="search"
            size={30}
            color={isDarkMode ? '#34d399' : '#059669'}
          />
        </View>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
          {labels.searchBtn}
        </Text>
        <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
          {labels.searchSub}
        </Text>
      </TouchableOpacity>

      {/* Card 3: Manual Plate Entry Page */}
      <TouchableOpacity
        style={[
          styles.featureCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
        activeOpacity={0.82}
        onPress={onOpenManualPage}
      >
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: isDarkMode ? 'rgba(56, 189, 248, 0.16)' : '#f0f9ff' },
          ]}
        >
          <Ionicons
            name="create-outline"
            size={30}
            color={isDarkMode ? '#38bdf8' : '#0284c7'}
          />
        </View>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
          {labels.manualBtn}
        </Text>
        <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
          {labels.manualSub}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 18,
    paddingBottom: 16,
    justifyContent: 'center',
    gap: 14,
  },
  featureCard: {
    flex: 1,
    minHeight: 132,
    maxHeight: 190,
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 4,
  },
  cardSub: {
    fontSize: 13,
    textAlign: 'center',
  },
});
