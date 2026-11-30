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
import { formatImageUrl } from '../../../../services/api';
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

const getEmpPlatformCode = (emp: DelegateWithStatus, platform: 'ninja' | 'keeta' | 'hungerstation'): string => {
  const key = platform === 'ninja' ? 'NINJA' : platform === 'keeta' ? 'KEETA' : 'HUNGER';
  try {
    const raw = (emp as any).assigned_apps;
    if (typeof raw === 'string' && raw.trim().startsWith('{')) {
      const parsed = JSON.parse(raw);
      if (parsed?.[key]) return String(parsed[key]).trim();
    }
  } catch {}
  const legacyApp = String(emp.application_type || '').toLowerCase();
  if (
    (platform === 'ninja' && (legacyApp.includes('ninja') || legacyApp.includes('نينجا'))) ||
    (platform === 'keeta' && (legacyApp.includes('keeta') || legacyApp.includes('كيتا'))) ||
    (platform === 'hungerstation' && (legacyApp.includes('hunger') || legacyApp.includes('هنقر')))
  ) {
    return String(emp.application_id || '').trim();
  }
  return '';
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
    if (!item) return [];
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
      const aCur = item.linkedEmployee?.id === a.id ? 2 : 0;
      const bCur = item.linkedEmployee?.id === b.id ? 2 : 0;
      if (bCur !== aCur) return bCur - aCur;
      // Put delegates who don't have an ID on this platform yet at the top
      const aFree = getEmpPlatformCode(a, item.platformKey) ? 0 : 1;
      const bFree = getEmpPlatformCode(b, item.platformKey) ? 0 : 1;
      if (bFree !== aFree) return bFree - aFree;
      return (a.name || '').localeCompare(b.name || '', 'ar');
    });
  }, [employees, search, item]);

  if (!item) return null;

  const identKey = item.id || item.code || item.name;

  const handleAssign = async (employeeId: string) => {
    if (savingId) return;
    setErrorMsg('');
    setSavingId(employeeId);
    try {
      await targetApi.linkIdentifierEmployee(identKey, employeeId);
      onClose();
      onSuccess();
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
                paddingBottom: Math.max(insets.bottom + 12, 20),
              },
            ]}
          >
            <View style={[styles.handleBar, { backgroundColor: colors.border }]} />

            {/* Clean Header */}
            <View style={[styles.headerRow, { flexDirection: rowDir }]}>
              <View style={[styles.logoBox, { backgroundColor: isDarkMode ? 'rgba(234,88,12,0.16)' : '#fff7ed' }]}>
                <Image source={PLATFORM_LOGOS[item.platformKey]} style={styles.logoImg} resizeMode="contain" />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.sheetTitle, { color: colors.textPrimary, textAlign }]} numberOfLines={1}>
                  {item.linkedEmployeeName ? 'اختر المندوب البديل' : 'اختر المندوب للربط'}
                </Text>
                <Text style={[styles.sheetSub, { color: colors.textSecondary, textAlign }]} numberOfLines={1}>
                  {PLATFORM_LABELS[item.platformKey]}  •  #{item.code || item.name}
                </Text>
              </View>
            </View>

            {Boolean(errorMsg) && <Text style={[styles.errorText, { textAlign }]}>{errorMsg}</Text>}

            {/* Search Input */}
            <View
              style={[
                styles.searchBox,
                {
                  flexDirection: rowDir,
                  backgroundColor: isDarkMode ? '#1c1c1e' : '#f4f4f5',
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons name="search-outline" size={17} color={colors.textSecondary} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="ابحث بالاسم أو رقم المفتاح..."
                placeholderTextColor={colors.textSecondary}
                style={[styles.searchInput, { color: colors.textPrimary, textAlign }]}
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons name="close-circle" size={17} color={colors.textSecondary} />
                </TouchableOpacity>
              )}
            </View>

            {/* Smooth Branch Delegates List */}
            <FlatList
              data={filteredEmployees}
              keyExtractor={(e) => e.id}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              initialNumToRender={12}
              maxToRenderPerBatch={12}
              windowSize={7}
              contentContainerStyle={styles.listContent}
              renderItem={({ item: emp }) => {
                const isCurrent = item.linkedEmployee?.id === emp.id;
                const isBusy = savingId === emp.id;
                const existingCode = getEmpPlatformCode(emp, item.platformKey);
                const photoUri = formatImageUrl(emp.personal_image);
                const initial = (emp.name || 'م').trim().charAt(0);

                return (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    disabled={Boolean(savingId) || isCurrent}
                    onPress={() => handleAssign(emp.id)}
                    style={[
                      styles.empRow,
                      {
                        flexDirection: rowDir,
                        backgroundColor: isCurrent
                          ? isDarkMode ? 'rgba(234, 88, 12, 0.14)' : '#fff7ed'
                          : isDarkMode ? 'rgba(255,255,255,0.03)' : '#fafafa',
                        borderColor: isCurrent ? '#ea580c60' : colors.border,
                      },
                    ]}
                  >
                    <View style={[styles.avatarCircle, { backgroundColor: isDarkMode ? '#27272a' : '#e4e4e7' }]}>
                      {photoUri ? (
                        <Image source={{ uri: photoUri }} style={styles.avatarImg} resizeMode="cover" />
                      ) : (
                        <Text style={[styles.avatarInitial, { color: iconInk }]}>{initial}</Text>
                      )}
                    </View>

                    <View style={styles.flex1}>
                      <Text style={[styles.empName, { color: colors.textPrimary, textAlign }]} numberOfLines={1}>
                        {emp.name}
                      </Text>
                      <Text style={[styles.empMeta, { color: colors.textSecondary, textAlign }]} numberOfLines={1}>
                        {emp.key_number ? `مفتاح ${emp.key_number}` : 'بدون مفتاح'}
                        {existingCode && !isCurrent ? `  •  لديه #${existingCode}` : '  •  متاح'}
                      </Text>
                    </View>

                    {isBusy ? (
                      <ActivityIndicator size="small" color="#ea580c" />
                    ) : isCurrent ? (
                      <View style={[styles.statusPill, { backgroundColor: '#ea580c1f' }]}>
                        <Text style={[styles.statusPillText, { color: '#ea580c' }]}>الحالي</Text>
                      </View>
                    ) : (
                      <View style={[styles.selectCircle, { backgroundColor: isDarkMode ? 'rgba(234,88,12,0.16)' : '#fff7ed' }]}>
                        <Ionicons name="checkmark" size={16} color="#ea580c" />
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
  sheet: { maxHeight: '78%', borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 10 },
  handleBar: { width: 42, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  headerRow: { alignItems: 'center', gap: 12, marginBottom: 12 },
  logoBox: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  logoImg: { width: 26, height: 26, borderRadius: 6 },
  sheetTitle: { fontSize: 16, fontWeight: '800' },
  sheetSub: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  errorText: { fontSize: 12, fontWeight: '700', color: '#ef4444', marginBottom: 8 },
  searchBox: { alignItems: 'center', gap: 8, height: 44, borderRadius: 14, borderWidth: 1, paddingHorizontal: 13, marginBottom: 12 },
  searchInput: { flex: 1, fontSize: 13.5, fontWeight: '600', height: '100%' },
  listContent: { gap: 8, paddingBottom: 8 },
  empRow: { alignItems: 'center', gap: 11, padding: 11, borderRadius: 15, borderWidth: 1 },
  avatarCircle: { width: 40, height: 40, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  avatarImg: { width: 40, height: 40 },
  avatarInitial: { fontSize: 15, fontWeight: '800' },
  empName: { fontSize: 13.5, fontWeight: '800' },
  empMeta: { fontSize: 11.5, fontWeight: '600', marginTop: 2 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9 },
  statusPillText: { fontSize: 11.5, fontWeight: '800' },
  selectCircle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  emptyText: { textAlign: 'center', paddingVertical: 30, fontSize: 13, fontWeight: '600' },
});
