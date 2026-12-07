import React from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { DelegateWithStatus } from '../../services/supervisorApi';
import { quickShiftStyles as s } from './quickShiftStyles';
import { useKeyboardHeight } from '../../../../hooks/app/useKeyboardHeight';

interface QuickShiftEmployeeListProps {
  delegates: DelegateWithStatus[];
  workingMap: Map<string, DelegateWithStatus>;
  search: string;
  onChangeSearch: (q: string) => void;
  onSelect: (emp: DelegateWithStatus) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

export const QuickShiftEmployeeList: React.FC<QuickShiftEmployeeListProps> = React.memo(({
  delegates,
  workingMap,
  search,
  onChangeSearch,
  onSelect,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const surfaceBg = isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc';
  const keyboardHeight = useKeyboardHeight(true, true);

  return (
    <>
      <View style={[s.searchWrap, { backgroundColor: colors.card, borderColor: colors.border, flexDirection: rowDir }]}>
        <Ionicons name="search-outline" size={19} color={colors.textSecondary} />
        <TextInput
          style={[s.searchInput, { color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}
          placeholder="ابحث بالاسم، المفتاح، اللوحة، أو المعرف..."
          placeholderTextColor={colors.textSecondary}
          value={search}
          onChangeText={onChangeSearch}
        />
      </View>

      <FlatList
        data={delegates}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[
          s.listContent,
          keyboardHeight > 0 ? { paddingBottom: keyboardHeight + 24 } : undefined,
        ]}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          const w = workingMap.get(String(item.id));
          const working = Boolean(w && (w.active_session_id || w.shift_start_time || w.active_session));
          const plate = w?.active_motorcycle || item.active_motorcycle || item.motorcycle_number;
          return (
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => onSelect(item)}
              style={[s.empRow, { backgroundColor: colors.card, borderColor: colors.border, flexDirection: rowDir }]}
            >
              <View style={[s.empAvatar, { backgroundColor: working ? 'rgba(16,185,129,0.14)' : surfaceBg }]}>
                <Ionicons
                  name={working ? 'bicycle' : 'person-outline'}
                  size={20}
                  color={working ? '#10b981' : isDarkMode ? '#f5f5f5' : '#212121'}
                />
              </View>
              <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                <Text style={[s.empName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={[s.empMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                  {[item.key_number ? `مفتاح #${item.key_number}` : '', plate || 'بدون دباب'].filter(Boolean).join(' • ')}
                </Text>
              </View>
              <View
                style={[
                  s.statusBadge,
                  { backgroundColor: working ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.12)' },
                ]}
              >
                <Text style={[s.statusText, { color: working ? '#ef4444' : '#10b981' }]}>
                  {working ? 'إنهاء شفت' : 'بدء شفت'}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </>
  );
});
