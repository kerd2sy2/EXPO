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

const KEETA_LOGO = require('../../../../assets/images/platforms/keeta.png');
const NINJA_LOGO = require('../../../../assets/images/platforms/ninja.png');
const HUNGER_LOGO = require('../../../../assets/images/platforms/HungerStation.png');

function getPlatformLogo(key: MultiAppKey) {
  if (key === 'ninja') return NINJA_LOGO;
  if (key === 'keeta') return KEETA_LOGO;
  return HUNGER_LOGO;
}

const FILTER_TABS: Array<{ key: 'all' | MultiAppKey; label: string }> = [
  { key: 'all', label: 'الكل' },
  { key: 'ninja', label: 'نينجا' },
  { key: 'keeta', label: 'كيتا' },
  { key: 'hunger', label: 'هنجر' },
];

export interface SupervisorIdentOption {
  id?: string;
  code?: string;
  name?: string;
  app_name?: string;
  image_url?: string;
}

interface SessionEditIdentifierPickerProps {
  initialAppKey: MultiAppKey | 'all';
  currentCode: string;
  identifiers: SupervisorIdentOption[];
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onSelect: (code: string, appKey: MultiAppKey) => void;
  onClose: () => void;
}

export const SessionEditIdentifierPicker: React.FC<SessionEditIdentifierPickerProps> = ({
  initialAppKey,
  currentCode,
  identifiers,
  colors,
  isDarkMode,
  isRTL,
  onSelect,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState<'all' | MultiAppKey>(initialAppKey);
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return identifiers
      .filter((it) => {
        const k = normalizeAppKey(it.app_name);
        if (selectedPlatform !== 'all' && k && k !== selectedPlatform) return false;
        if (!q) return true;
        return (
          (it.name || '').toLowerCase().includes(q) ||
          (it.code || '').toLowerCase().includes(q) ||
          (it.app_name || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 80);
  }, [identifiers, selectedPlatform, search]);

  return (
    <View style={[styles.page, { backgroundColor: 'transparent' }]}>
      <View style={styles.searchWrap}>
        <View
          style={[
            styles.searchBox,
            { flexDirection: rowDir, backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <TouchableOpacity onPress={onClose} style={styles.backBtn} activeOpacity={0.75}>
            <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={19} color={colors.textPrimary} />
          </TouchableOpacity>
          <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary, textAlign: alignTxt }]}
            placeholder="ابحث بالاسم أو رقم المعرف..."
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

        {/* Platform Filter Pills: switch freely between All / Ninja / Keeta / HungerStation */}
        <View style={[styles.filterRow, { flexDirection: rowDir }]}>
          {FILTER_TABS.map((tab) => {
            const active = selectedPlatform === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.8}
                onPress={() => setSelectedPlatform(tab.key)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active
                      ? colors.primary
                      : isDarkMode
                        ? 'rgba(255,255,255,0.06)'
                        : colors.card,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                {tab.key !== 'all' ? (
                  <Image source={getPlatformLogo(tab.key)} style={styles.chipLogo} resizeMode="cover" />
                ) : null}
                <Text
                  style={[
                    styles.filterChipText,
                    { color: active ? '#ffffff' : colors.textPrimary },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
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
          const resolvedKey: MultiAppKey =
            normalizeAppKey(it.app_name) ||
            (selectedPlatform !== 'all' ? selectedPlatform : 'hunger');
          const selected = code.toLowerCase() === currentCode.trim().toLowerCase();
          const photo = formatImageUrl(it.image_url);
          return (
            <TouchableOpacity
              key={it.id || `${code}_${idx}`}
              activeOpacity={0.8}
              onPress={() => onSelect(code, resolvedKey)}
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
              <View style={styles.avatarWrap}>
                <View style={[styles.avatar, { backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9', borderColor: colors.border }]}>
                  {photo ? (
                    <Image source={{ uri: photo }} style={styles.avatarImg} resizeMode="cover" />
                  ) : (
                    <Ionicons name="person" size={18} color={colors.textSecondary} />
                  )}
                </View>
                <View
                  style={[
                    styles.logoBadge,
                    { backgroundColor: colors.card, borderColor: colors.border },
                    isRTL ? { left: -3 } : { right: -3 },
                  ]}
                >
                  <Image source={getPlatformLogo(resolvedKey)} style={styles.logoImg} resizeMode="cover" />
                </View>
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
  backBtn: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  searchWrap: { paddingHorizontal: 16, paddingVertical: 10, gap: 10 },
  searchBox: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '600', height: '100%' },
  filterRow: { gap: 7, alignItems: 'center' },
  filterChip: {
    flex: 1,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 6,
  },
  chipLogo: { width: 16, height: 16, borderRadius: 4 },
  filterChipText: { fontSize: 12, fontWeight: '800' },
  itemRow: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 10,
  },
  avatarWrap: { position: 'relative', width: 40, height: 40 },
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
  logoBadge: {
    position: 'absolute',
    bottom: -1,
    width: 18,
    height: 18,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImg: { width: 14, height: 14, borderRadius: 4 },
  itemName: { fontSize: 14, fontWeight: '800' },
  itemCode: { fontSize: 11.5, fontWeight: '600', marginTop: 1 },
});
