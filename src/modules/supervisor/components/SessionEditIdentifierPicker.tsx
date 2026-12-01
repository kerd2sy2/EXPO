import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../types/delegate';
import { formatImageUrl } from '../../../services/api';
import { MultiAppKey, normalizeAppKey } from '../../../utils/assignedAppsHelper';

export interface SupervisorIdentOption {
  id?: string;
  code?: string;
  name?: string;
  app_name?: string;
  image_url?: string;
}

interface SessionEditIdentifierPickerProps {
  appKey: MultiAppKey;
  appLabel: string;
  currentCode: string;
  identifiers: SupervisorIdentOption[];
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onSelect: (code: string) => void;
  onClose: () => void;
}

export const SessionEditIdentifierPicker: React.FC<SessionEditIdentifierPickerProps> = ({
  appKey,
  appLabel,
  currentCode,
  identifiers,
  colors,
  isDarkMode,
  isRTL,
  onSelect,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return identifiers
      .filter((it) => {
        const k = normalizeAppKey(it.app_name);
        if (k && k !== appKey) return false;
        if (!q) return true;
        return (
          (it.name || '').toLowerCase().includes(q) ||
          (it.code || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [identifiers, appKey, search]);

  return (
    <View style={[styles.page, { backgroundColor: colors.bg }]}>
      <View style={[styles.header, { flexDirection: rowDir, borderBottomColor: colors.border, backgroundColor: colors.card }]}>
        <TouchableOpacity onPress={onClose} style={styles.backBtn} activeOpacity={0.75}>
          <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
            اختيار معرف {appLabel}
          </Text>
        </View>
      </View>

      <View style={styles.searchWrap}>
        <View
          style={[
            styles.searchBox,
            { flexDirection: rowDir, backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary, textAlign: alignTxt }]}
            placeholder="ابحث بالاسم أو الكود..."
            placeholderTextColor={colors.textSecondary}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 8 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {filtered.map((it, idx) => {
          const code = String(it.code || it.name || '').trim();
          const selected = code.toLowerCase() === currentCode.trim().toLowerCase();
          const photo = formatImageUrl(it.image_url);
          return (
            <TouchableOpacity
              key={it.id || `${code}_${idx}`}
              activeOpacity={0.8}
              onPress={() => onSelect(code)}
              style={[
                styles.itemRow,
                {
                  flexDirection: rowDir,
                  backgroundColor: selected
                    ? isDarkMode ? 'rgba(234,88,12,0.16)' : '#fff7ed'
                    : colors.card,
                  borderColor: selected ? colors.primary : colors.border,
                },
              ]}
            >
              <View style={[styles.avatar, { backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9', borderColor: colors.border }]}>
                {photo ? (
                  <Image source={{ uri: photo }} style={styles.avatarImg} resizeMode="cover" />
                ) : (
                  <Ionicons name="person" size={18} color={colors.textSecondary} />
                )}
              </View>
              <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                <Text style={[styles.itemName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {it.name || code}
                </Text>
                {it.code ? (
                  <Text style={[styles.itemCode, { color: colors.textSecondary }]}>#{it.code}</Text>
                ) : null}
              </View>
              {selected ? <Ionicons name="checkmark-circle" size={20} color={colors.primary} /> : null}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  page: { flex: 1, paddingTop: 64 },
  header: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    alignItems: 'center',
    gap: 10,
  },
  backBtn: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 15.5, fontWeight: '800' },
  searchWrap: { paddingHorizontal: 16, paddingVertical: 10 },
  searchBox: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '600', height: '100%' },
  itemRow: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  itemName: { fontSize: 14, fontWeight: '800' },
  itemCode: { fontSize: 11.5, fontWeight: '600', marginTop: 1 },
});
