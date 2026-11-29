import React from 'react';
import { View, Text, Modal, Pressable, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeColors } from '@shared/theme';
import { IdentifierCounts, IdentifierStatusFilter } from './identifiersHelpers';

interface IdentifierFilterModalProps {
  visible: boolean;
  activeFilter: IdentifierStatusFilter;
  counts: IdentifierCounts;
  onSelectFilter: (f: IdentifierStatusFilter) => void;
  onClose: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

/** Compact 2-column bottom-sheet filter modal for supervisor Identifiers screen. */
export const IdentifierFilterModal: React.FC<IdentifierFilterModalProps> = ({
  visible,
  activeFilter,
  counts,
  onSelectFilter,
  onClose,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const insets = useSafeAreaInsets();
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const tileBg = isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc';

  if (!visible) return null;

  const options: {
    key: IdentifierStatusFilter;
    label: string;
    count: number;
    icon: string;
    color: string;
  }[] = [
    { key: 'ALL_ACTIVE', label: 'كل النشطة', count: counts.totalActive, icon: 'apps-outline', color: colors.primary },
    { key: 'WORKING_NOW', label: 'شغال الآن', count: counts.workingNow, icon: 'radio-button-on', color: '#16a34a' },
    { key: 'AVAILABLE_NOT_WORKING', label: 'متاح (مش شغال)', count: counts.availableNotWorking, icon: 'pause-circle-outline', color: '#0284c7' },
    { key: 'UNLINKED', label: 'فاضي', count: counts.unlinked, icon: 'person-add-outline', color: '#d97706' },
    { key: 'PRIMARY', label: 'الرئيسية', count: counts.primary, icon: 'star-outline', color: '#10b981' },
    { key: 'SUSPENDED', label: 'موقوف / مقيّد', count: counts.suspended, icon: 'ban-outline', color: '#ef4444' },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom + 10, 20),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <Text style={[styles.title, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}>
            تصفية المعرفات
          </Text>

          <View style={[styles.grid, { flexDirection: rowDir }]}>
            {options.map((opt) => {
              const selected = activeFilter === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  activeOpacity={0.78}
                  onPress={() => {
                    onSelectFilter(opt.key);
                    onClose();
                  }}
                  style={[
                    styles.tile,
                    {
                      flexDirection: rowDir,
                      borderColor: selected ? opt.color : colors.border,
                      backgroundColor: selected ? `${opt.color}14` : tileBg,
                    },
                  ]}
                >
                  <View style={[styles.iconBox, { backgroundColor: `${opt.color}18` }]}>
                    <Ionicons name={opt.icon as any} size={17} color={opt.color} />
                  </View>
                  <Text
                    style={[styles.label, { color: selected ? opt.color : colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}
                    numberOfLines={1}
                  >
                    {opt.label}
                  </Text>
                  <View style={[styles.badge, { backgroundColor: `${opt.color}20` }]}>
                    <Text style={[styles.badgeText, { color: opt.color }]}>{opt.count}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 14.5,
    fontWeight: '800',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  grid: {
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  tile: {
    width: '48.7%',
    borderRadius: 13,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 9,
    alignItems: 'center',
    gap: 7,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
    fontSize: 12,
    fontWeight: '800',
  },
  badge: {
    minWidth: 26,
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 8,
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 11.5,
    fontWeight: '900',
  },
});
