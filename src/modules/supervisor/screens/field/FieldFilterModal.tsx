import React from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { FieldFilter } from './fieldHelpers';

interface FieldFilterModalProps {
  visible: boolean;
  activeFilter: FieldFilter;
  counts: { all: number; today: number; working: number; finished: number };
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onSelectFilter: (f: FieldFilter) => void;
  onClose: () => void;
}

export const FieldFilterModal: React.FC<FieldFilterModalProps> = React.memo(({
  visible,
  activeFilter,
  counts,
  colors,
  isDarkMode,
  isRTL,
  onSelectFilter,
  onClose,
}) => {
  const rowDir = isRTL ? 'row-reverse' : 'row';

  const options: Array<{
    key: FieldFilter;
    label: string;
    subtitle: string;
    count: number;
    color: string;
    bgLight: string;
    bgDark: string;
    icon: keyof typeof Ionicons.glyphMap;
  }> = [
    {
      key: 'all',
      label: 'جميع المناديب',
      subtitle: 'كافة مناديب الفرع (الكل)',
      count: counts.all,
      color: '#3b82f6',
      bgLight: '#eff6ff',
      bgDark: 'rgba(59, 130, 246, 0.15)',
      icon: 'people',
    },
    {
      key: 'today',
      label: 'مناديب اليوم',
      subtitle: 'جميع من سجلوا حضورهم اليوم (يعملون + أنهوا)',
      count: counts.today,
      color: colors.primary,
      bgLight: '#fff7ed',
      bgDark: 'rgba(234, 88, 12, 0.15)',
      icon: 'people-outline',
    },
    {
      key: 'working',
      label: 'يعملون الآن',
      subtitle: 'المناديب المتواجدون في الميدان حالياً',
      count: counts.working,
      color: '#10b981',
      bgLight: '#ecfdf5',
      bgDark: 'rgba(16, 185, 129, 0.15)',
      icon: 'bicycle-outline',
    },
    {
      key: 'finished',
      label: 'أنهوا الشفت',
      subtitle: 'المناديب الذين أنهوا وردية اليوم',
      count: counts.finished,
      color: '#f59e0b',
      bgLight: '#fffbeb',
      bgDark: 'rgba(245, 158, 11, 0.15)',
      icon: 'checkmark-done-outline',
    },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.handle} />
          <Text style={[styles.title, { color: colors.textPrimary }]}>تصفية متابعة الميدان</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            اختر الفئة المطلوبة لعرض المناديب
          </Text>

          <View style={styles.list}>
            {options.map((opt) => {
              const selected = activeFilter === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  activeOpacity={0.8}
                  onPress={() => {
                    onSelectFilter(opt.key);
                    onClose();
                  }}
                  style={[
                    styles.row,
                    {
                      flexDirection: rowDir,
                      backgroundColor: selected
                        ? isDarkMode
                          ? opt.bgDark
                          : opt.bgLight
                        : colors.bg,
                      borderColor: selected ? opt.color : colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.iconWrap,
                      { backgroundColor: isDarkMode ? opt.bgDark : opt.bgLight },
                    ]}
                  >
                    <Ionicons name={opt.icon} size={20} color={opt.color} />
                  </View>
                  <View style={[styles.textWrap, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
                    <Text style={[styles.rowTitle, { color: colors.textPrimary }]}>{opt.label}</Text>
                    <Text style={[styles.rowSub, { color: colors.textSecondary }]}>{opt.subtitle}</Text>
                  </View>
                  <View style={[styles.countBadge, { backgroundColor: opt.color }]}>
                    <Text style={styles.countText}>{opt.count}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
});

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
    paddingBottom: 28,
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
  subtitle: { fontSize: 12.5, fontWeight: '600', textAlign: 'center', marginTop: 3, marginBottom: 16 },
  list: { gap: 10 },
  row: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    alignItems: 'center',
    gap: 10,
  },
  iconWrap: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  textWrap: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 14.5, fontWeight: '800' },
  rowSub: { fontSize: 11.5, fontWeight: '600' },
  countBadge: { minWidth: 32, height: 28, borderRadius: 10, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
  countText: { color: '#ffffff', fontSize: 13, fontWeight: '900' },
});
