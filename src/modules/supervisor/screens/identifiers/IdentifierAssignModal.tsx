import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableOpacity,
  TextInput,
  FlatList,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeColors } from '@shared/theme';
import { DelegateWithStatus } from '../../services/supervisorApi';
import { targetApi } from '../../../../services/core/targetApi';
import { PLATFORM_LOGOS } from '../../modals/edit-employee/helpers';
import { EnrichedIdentifier } from './identifiersHelpers';

interface IdentifierAssignModalProps {
  item: EnrichedIdentifier | null;
  employees: DelegateWithStatus[];
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const PLATFORM_LABELS: Record<'ninja' | 'keeta' | 'hungerstation', string> = {
  ninja: 'نينجا',
  keeta: 'كيتا',
  hungerstation: 'هنقرستيشن',
};

export const IdentifierAssignModal: React.FC<IdentifierAssignModalProps> = ({
  item,
  employees,
  colors,
  isDarkMode,
  isRTL,
  onClose,
  onSuccess,
}) => {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (item) {
      setSearch('');
      setSavingId(null);
      setErrorMsg('');
    }
  }, [item?.id]);

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = employees.filter((e) => {
      if (!q) return true;
      return (
        (e.name || '').toLowerCase().includes(q) ||
        (e.key_number || '').toLowerCase().includes(q) ||
        (e.phone || '').toLowerCase().includes(q) ||
        (e.motorcycle_number || '').toLowerCase().includes(q)
      );
    });
    return list.sort((a, b) => {
      const aLinked = item?.linkedEmployee?.id === a.id ? 1 : 0;
      const bLinked = item?.linkedEmployee?.id === b.id ? 1 : 0;
      if (bLinked !== aLinked) return bLinked - aLinked;
      return (a.name || '').localeCompare(b.name || '', 'ar');
    });
  }, [employees, search, item?.linkedEmployee?.id]);

  if (!item) return null;

  const identKey = item.id || item.code || item.name;

  const handleAssign = async (employeeId: string | null) => {
    if (savingId) return;
    setErrorMsg('');
    setSavingId(employeeId || '__unlink__');
    try {
      await targetApi.linkIdentifierEmployee(identKey, employeeId);
      onSuccess();
      onClose();
    } catch (e: any) {
      setErrorMsg(e?.message || 'تعذر حفظ الربط، حاول مرة أخرى');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <Modal visible={Boolean(item)} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.flex1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={savingId ? undefined : onClose} />
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
                borderColor: colors.border,
                paddingBottom: Math.max(insets.bottom + 10, 18),
              },
            ]}
          >
            <View style={[styles.handleBar, { backgroundColor: colors.border }]} />

            {/* Identifier Header */}
            <View style={[styles.headerRow, { flexDirection: rowDir }]}>
              <View style={[styles.logoBox, { backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9' }]}>
                <Image source={PLATFORM_LOGOS[item.platformKey]} style={styles.logoImg} resizeMode="contain" />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.sheetTitle, { color: colors.textPrimary, textAlign }]} numberOfLines={1}>
                  {item.linkedEmployeeName ? 'تغيير أو فك ربط المعرف' : 'ربط المعرف بمندوب'}
                </Text>
                <Text style={[styles.sheetSub, { color: colors.textSecondary, textAlign }]} numberOfLines={1}>
                  {PLATFORM_LABELS[item.platformKey]}  •  {item.code || item.name}
                </Text>
              </View>
            </View>

            {/* Unlink current holder button */}
            {Boolean(item.linkedEmployeeName) && (
              <TouchableOpacity
                activeOpacity={0.8}
                disabled={Boolean(savingId)}
                onPress={() => handleAssign(null)}
                style={[
                  styles.unlinkBtn,
                  {
                    flexDirection: rowDir,
                    backgroundColor: isDarkMode ? 'rgba(239,68,68,0.14)' : '#fef2f2',
                    borderColor: isDarkMode ? 'rgba(239,68,68,0.35)' : '#fecaca',
                  },
                ]}
              >
                {savingId === '__unlink__' ? (
                  <ActivityIndicator size="small" color="#ef4444" />
                ) : (
                  <Ionicons name="unlink-outline" size={18} color="#ef4444" />
                )}
                <Text style={styles.unlinkText} numberOfLines={1}>
                  فك ربط المندوب الحالي ({item.linkedEmployeeName})
                </Text>
              </TouchableOpacity>
            )}

            {Boolean(errorMsg) && (
              <Text style={[styles.errorText, { textAlign }]}>{errorMsg}</Text>
            )}

            {/* Search Input */}
            <View
              style={[
                styles.searchBox,
                {
                  flexDirection: rowDir,
                  backgroundColor: isDarkMode ? '#1e293b' : '#f8fafc',
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons name="search-outline" size={17} color={colors.textSecondary} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="ابحث باسم المندوب، رقم المفتاح، أو الجوال..."
                placeholderTextColor={colors.textSecondary}
                style={[styles.searchInput, { color: colors.textPrimary, textAlign }]}
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons name="close-circle" size={17} color={colors.textSecondary} />
                </TouchableOpacity>
              )}
            </View>

            {/* Branch Delegates List */}
            <FlatList
              data={filteredEmployees}
              keyExtractor={(e) => e.id}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
              renderItem={({ item: emp }) => {
                const isCurrent = item.linkedEmployee?.id === emp.id;
                const isBusy = savingId === emp.id;
                return (
                  <TouchableOpacity
                    activeOpacity={0.78}
                    disabled={Boolean(savingId) || isCurrent}
                    onPress={() => handleAssign(emp.id)}
                    style={[
                      styles.empRow,
                      {
                        flexDirection: rowDir,
                        backgroundColor: isCurrent
                          ? isDarkMode ? 'rgba(234, 88, 12, 0.14)' : '#fff7ed'
                          : isDarkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                        borderColor: isCurrent ? colors.primary + '60' : colors.border,
                      },
                    ]}
                  >
                    <View style={[styles.avatarCircle, { backgroundColor: isDarkMode ? '#1e293b' : '#e2e8f0' }]}>
                      <Ionicons name="person-outline" size={17} color={iconInk} />
                    </View>
                    <View style={styles.flex1}>
                      <Text style={[styles.empName, { color: colors.textPrimary, textAlign }]} numberOfLines={1}>
                        {emp.name}
                      </Text>
                      <Text style={[styles.empMeta, { color: colors.textSecondary, textAlign }]} numberOfLines={1}>
                        {emp.key_number ? `مفتاح ${emp.key_number}` : 'بدون مفتاح'}
                        {emp.motorcycle_number ? `  •  ${emp.motorcycle_number}` : ''}
                      </Text>
                    </View>

                    {isBusy ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : isCurrent ? (
                      <View style={[styles.statusPill, { backgroundColor: colors.primary + '1e' }]}>
                        <Text style={[styles.statusPillText, { color: colors.primary }]}>مربوط حالياً</Text>
                      </View>
                    ) : (
                      <View style={[styles.statusPill, { backgroundColor: '#16a34a1a' }]}>
                        <Text style={[styles.statusPillText, { color: '#16a34a' }]}>ربط</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                  لا يوجد مناديب مطابقون للبحث
                </Text>
              }
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { maxHeight: '84%', borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 10 },
  handleBar: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  headerRow: { alignItems: 'center', gap: 12, marginBottom: 12 },
  logoBox: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  logoImg: { width: 26, height: 26, borderRadius: 6 },
  sheetTitle: { fontSize: 15.5, fontWeight: '800' },
  sheetSub: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  unlinkBtn: { alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 11, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, marginBottom: 10 },
  unlinkText: { fontSize: 12.5, fontWeight: '800', color: '#ef4444', flexShrink: 1 },
  errorText: { fontSize: 12, fontWeight: '700', color: '#ef4444', marginBottom: 8 },
  searchBox: { alignItems: 'center', gap: 8, height: 42, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, marginBottom: 10 },
  searchInput: { flex: 1, fontSize: 13, fontWeight: '600', height: '100%' },
  listContent: { gap: 8, paddingBottom: 8 },
  empRow: { alignItems: 'center', gap: 10, padding: 11, borderRadius: 13, borderWidth: 1 },
  avatarCircle: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  empName: { fontSize: 13.5, fontWeight: '800' },
  empMeta: { fontSize: 11, fontWeight: '600', marginTop: 1 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusPillText: { fontSize: 11.5, fontWeight: '800' },
  emptyText: { textAlign: 'center', paddingVertical: 30, fontSize: 13, fontWeight: '600' },
});
