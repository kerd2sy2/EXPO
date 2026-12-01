import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { ThemeColors } from '../../../types/delegate';
import { operationsApi, VehicleItem } from '../../../services/shift/operations';
import { toEnglishDigits } from '@shared/utils/plateUtils';

interface SessionEditVehiclePickerProps {
  currentPlate: string;
  vehicles: VehicleItem[];
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onSelect: (plate: string, vehicleType?: string) => void;
  onClose: () => void;
}

export const SessionEditVehiclePicker: React.FC<SessionEditVehiclePickerProps> = ({
  currentPlate,
  vehicles,
  colors,
  isDarkMode,
  isRTL,
  onSelect,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const [remoteResults, setRemoteResults] = useState<VehicleItem[]>([]);
  const [searchingRemote, setSearchingRemote] = useState(false);

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const normalizedCurrent = toEnglishDigits(currentPlate || '').replace(/\s+/g, '').toLowerCase();

  useEffect(() => {
    const digits = toEnglishDigits(search).replace(/\D/g, '');
    if (digits.length < 3) {
      setRemoteResults([]);
      setSearchingRemote(false);
      return;
    }
    let active = true;
    const timer = setTimeout(async () => {
      try {
        setSearchingRemote(true);
        const found = await operationsApi.searchVehiclesByPlate(digits);
        if (active) setRemoteResults(found);
      } catch {
        if (active) setRemoteResults([]);
      } finally {
        if (active) setSearchingRemote(false);
      }
    }, 260);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);

  const mergedList = useMemo(() => {
    const q = toEnglishDigits(search).trim().toLowerCase();
    const qCompact = q.replace(/\s+/g, '');
    const seen = new Set<string>();
    const combined: VehicleItem[] = [];

    for (const v of [...vehicles, ...remoteResults]) {
      const key = toEnglishDigits(v.plate_number || '').replace(/\s+/g, '').toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      combined.push(v);
    }

    if (!q) return combined.slice(0, 80);

    return combined
      .filter((v) => {
        const plate = toEnglishDigits(v.plate_number || '').toLowerCase();
        const plateCompact = plate.replace(/\s+/g, '');
        const brand = (v.brand || '').toLowerCase();
        const model = (v.model || '').toLowerCase();
        return (
          plate.includes(q) ||
          plateCompact.includes(qCompact) ||
          brand.includes(q) ||
          model.includes(q)
        );
      })
      .slice(0, 80);
  }, [vehicles, remoteResults, search]);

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
            <Ionicons
              name={isRTL ? 'arrow-forward' : 'arrow-back'}
              size={19}
              color={colors.textPrimary}
            />
          </TouchableOpacity>
          <Ionicons name="search-outline" size={18} color={colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary, textAlign: alignTxt }]}
            placeholder="ابحث برقم اللوحة أو الماركة..."
            placeholderTextColor={colors.textSecondary}
            value={search}
            onChangeText={setSearch}
          />
          {searchingRemote ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : search.length > 0 ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.listBody}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {mergedList.length === 0 ? (
          <View style={styles.emptyBox}>
            <MaterialCommunityIcons name="motorbike-off" size={34} color={colors.textSecondary} />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              لا توجد مركبات مطابقة للبحث
            </Text>
          </View>
        ) : (
          mergedList.map((v) => {
            const plateNorm = toEnglishDigits(v.plate_number || '').replace(/\s+/g, '').toLowerCase();
            const isSelected = Boolean(normalizedCurrent && plateNorm === normalizedCurrent);
            const subtitle = [v.brand, v.model, v.current_km ? `${v.current_km} كم` : '']
              .filter(Boolean)
              .join(' • ');

            return (
              <TouchableOpacity
                key={v.id || v.plate_number}
                activeOpacity={0.8}
                onPress={() => onSelect(v.plate_number.trim(), v.type || 'motorcycle')}
                style={[
                  styles.itemRow,
                  {
                    flexDirection: rowDir,
                    backgroundColor: isSelected
                      ? isDarkMode
                        ? 'rgba(234,88,12,0.16)'
                        : '#fff7ed'
                      : colors.card,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.iconCircle,
                    {
                      backgroundColor: isSelected
                        ? colors.primary + '22'
                        : isDarkMode
                          ? 'rgba(255,255,255,0.06)'
                          : '#f1f5f9',
                    },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={v.type === 'car' ? 'car-outline' : 'motorbike'}
                    size={20}
                    color={isSelected ? colors.primary : colors.textSecondary}
                  />
                </View>

                <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                  <Text style={[styles.plateText, { color: colors.textPrimary }]}>
                    {v.plate_number}
                  </Text>
                  {subtitle ? (
                    <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
                      {subtitle}
                    </Text>
                  ) : null}
                </View>

                {isSelected ? (
                  <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
                ) : null}
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  page: { flex: 1 },
  searchWrap: { paddingTop: 76, paddingHorizontal: 16, paddingBottom: 10 },
  searchBox: {
    height: 48,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInput: { flex: 1, fontSize: 14, fontWeight: '600', paddingVertical: 0 },
  listBody: { paddingHorizontal: 16, paddingBottom: 32, gap: 9 },
  itemRow: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    alignItems: 'center',
    gap: 11,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plateText: { fontSize: 15, fontWeight: '800' },
  metaText: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  emptyBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, gap: 10 },
  emptyText: { fontSize: 14, fontWeight: '700' },
  bikeCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  bikeHead: { alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  bikeLeft: { alignItems: 'center', gap: 8, flex: 1 },
  bikeIconBox: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  bikeTitle: { fontSize: 14.5, fontWeight: '800' },
  bikePlateVal: { fontSize: 13, fontWeight: '700', marginTop: 2 },
  bikeChangeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  bikeChangeText: { fontSize: 11.5, fontWeight: '800' },
});

interface SessionEditVehicleCardProps {
  motorcycleNumber: string;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onPressChange: () => void;
}

export const SessionEditVehicleCard: React.FC<SessionEditVehicleCardProps> = ({
  motorcycleNumber,
  colors,
  isDarkMode,
  isRTL,
  onPressChange,
}) => {
  const rowDir = isRTL ? 'row-reverse' : 'row';
  return (
    <View style={[styles.bikeCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.bikeHead, { flexDirection: rowDir }]}>
        <View style={[styles.bikeLeft, { flexDirection: rowDir }]}>
          <View
            style={[
              styles.bikeIconBox,
              { backgroundColor: isDarkMode ? 'rgba(14,165,233,0.18)' : '#e0f2fe' },
            ]}
          >
            <MaterialCommunityIcons name="motorbike" size={19} color="#0284c7" />
          </View>
          <View style={{ alignItems: isRTL ? 'flex-end' : 'flex-start', flex: 1 }}>
            <Text style={[styles.bikeTitle, { color: colors.textPrimary }]}>الدباب / المركبة</Text>
            <Text
              style={[
                styles.bikePlateVal,
                { color: motorcycleNumber ? colors.textPrimary : colors.textSecondary },
              ]}
              numberOfLines={1}
            >
              {motorcycleNumber || 'غير محدد'}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          activeOpacity={0.78}
          onPress={onPressChange}
          style={[
            styles.bikeChangeBtn,
            { borderColor: colors.primary + '55', backgroundColor: colors.primary + '14' },
          ]}
        >
          <Ionicons name="swap-horizontal" size={13} color={colors.primary} />
          <Text style={[styles.bikeChangeText, { color: colors.primary }]}>تغيير الدباب</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
