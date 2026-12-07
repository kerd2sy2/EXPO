import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmployeeProfile, ThemeColors } from '../../types/delegate';
import { hasGroceryPermission } from './groceryApi';

interface ProfileGroceryCardProps {
  employee: EmployeeProfile;
  colors: ThemeColors;
  isDarkMode: boolean;
  onPress: () => void;
}

export const ProfileGroceryCard: React.FC<ProfileGroceryCardProps> = ({
  employee,
  colors,
  isDarkMode,
  onPress,
}) => {
  if (!hasGroceryPermission(employee)) {
    return null;
  }

  const iconInk = isDarkMode ? '#F5F5F5' : '#212121';
  const groupBg = isDarkMode ? 'rgba(255,255,255,0.035)' : '#f8f9fa';
  const groupBorder = isDarkMode ? 'rgba(255,255,255,0.08)' : '#e5e7eb';
  const iconBg = isDarkMode ? 'rgba(255,141,76,0.16)' : '#ffe8d9';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}
    >
      <View
        style={[
          styles.groupSurface,
          {
            backgroundColor: groupBg,
            borderColor: groupBorder,
          },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={onPress}
          style={styles.row}
        >
          <View style={styles.rightGroup}>
            <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
              <Ionicons name="storefront-outline" size={18} color={iconInk} />
            </View>

            <View style={styles.textBlock}>
              <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
                حساب البقالة
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]} numberOfLines={1}>
                أخدت بضاعة، دفعتله، واعرف اللي عليك
              </Text>
            </View>
          </View>

          <Ionicons name="chevron-back" size={16} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    marginBottom: 18,
  },
  groupSurface: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  row: {
    paddingVertical: 12,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rightGroup: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: { flex: 1, alignItems: 'flex-end' },
  title: { fontSize: 13.5, fontWeight: '700', textAlign: 'right' },
  subtitle: { fontSize: 11, marginTop: 1, textAlign: 'right' },
});
