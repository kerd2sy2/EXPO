import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { VehicleItem } from '../../../../services/shift/operations';
import { formatImageUrl } from '../../../../services/api';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { SaudiMotorcyclePlate } from '../../../../components/ui/SaudiMotorcyclePlate';
import {
  DeliveryPlatformKey,
  NormalizedIdentifier,
  PLATFORM_LOGOS,
  getPlatformColor,
  getPlatformLabelAr,
} from '../../modals/edit-employee/helpers';
import { quickShiftStyles as s } from './quickShiftStyles';

const PLATFORM_KEYS: DeliveryPlatformKey[] = ['keeta', 'hungerstation', 'ninja'];

const splitPlate = (raw?: string) => {
  const str = toEnglishDigits(raw || '');
  const digits = (str.match(/\d+/g) || []).join('').slice(0, 4);
  const letters = str.replace(/[\d\s\-_/]+/g, '').trim();
  return { digits, letters };
};

export interface SelectedPlatformItem {
  appKey: DeliveryPlatformKey;
  code: string;
}

interface QuickShiftBikeAndAppsCardProps {
  bikeNum: string;
  bikePickerOpen: boolean;
  onToggleBikePicker: () => void;
  bikeSearch: string;
  onChangeBikeSearch: (val: string) => void;
  filteredVehicles: VehicleItem[];
  onSelectVehicle: (veh: VehicleItem) => void;
  selectedApps: SelectedPlatformItem[];
  identifierByKey: Map<string, NormalizedIdentifier>;
  onToggleApp: (key: DeliveryPlatformKey) => void;
  onOpenIdentifierPicker: (key: DeliveryPlatformKey) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

export const QuickShiftBikeAndAppsCard: React.FC<QuickShiftBikeAndAppsCardProps> = React.memo(({
  bikeNum,
  bikePickerOpen,
  onToggleBikePicker,
  bikeSearch,
  onChangeBikeSearch,
  filteredVehicles,
  onSelectVehicle,
  selectedApps,
  identifierByKey,
  onToggleApp,
  onOpenIdentifierPicker,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const surfaceBg = isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc';
  const activePlate = splitPlate(bikeNum);

  return (
    <>
      {/* 1. Bike Plate + Switcher */}
      <View style={[s.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[s.cardTopRow, { flexDirection: rowDir }]}>
          <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8 }}>
            <View style={[s.iconBox, { backgroundColor: surfaceBg }]}>
              <Ionicons name="bicycle-outline" size={18} color={isDarkMode ? '#f5f5f5' : '#212121'} />
            </View>
            <Text style={[s.cardTitle, { color: colors.textPrimary }]}>الدباب المربوط</Text>
          </View>
          <TouchableOpacity onPress={onToggleBikePicker} style={s.actionChip} activeOpacity={0.78}>
            <Ionicons name={bikePickerOpen ? 'chevron-up' : 'swap-horizontal-outline'} size={15} color={colors.primary} />
            <Text style={[s.actionChipText, { color: colors.primary }]}>
              {bikePickerOpen ? 'إخفاء' : 'تغيير الدباب'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={s.plateCenter}>
          {activePlate.digits || activePlate.letters ? (
            <SaudiMotorcyclePlate
              digits={activePlate.digits}
              letters={activePlate.letters}
              editable={false}
              isDarkMode={isDarkMode}
              scale={0.82}
            />
          ) : (
            <TouchableOpacity onPress={onToggleBikePicker} style={[s.emptyPlateBtn, { borderColor: colors.border }]}>
              <Ionicons name="bicycle-outline" size={22} color={colors.primary} />
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSecondary }}>
                اضغط لاختيار دباب من الفرع
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {bikePickerOpen && (
          <View style={[s.pickerBox, { borderColor: colors.border, backgroundColor: surfaceBg }]}>
            <TextInput
              style={[s.searchInput, { backgroundColor: colors.card, borderRadius: 10, paddingHorizontal: 10, marginBottom: 8, color: colors.textPrimary, textAlign: isRTL ? 'right' : 'left' }]}
              placeholder="اكتب 3 أرقام من لوحة الدباب..."
              placeholderTextColor={colors.textSecondary}
              keyboardType="number-pad"
              value={bikeSearch}
              onChangeText={onChangeBikeSearch}
            />
            {toEnglishDigits(bikeSearch).replace(/\D/g, '').length < 3 ? (
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textSecondary, textAlign: 'center', paddingVertical: 10 }}>
                اكتب 3 أرقام من رقم اللوحة لإظهار الدبابات المشابهة
              </Text>
            ) : filteredVehicles.length === 0 ? (
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textSecondary, textAlign: 'center', paddingVertical: 10 }}>
                لا توجد دبابات مطابقة للبحث
              </Text>
            ) : (
            <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
              {filteredVehicles.map((veh) => {
                const p = splitPlate(veh.plate_number);
                const isSel = veh.plate_number?.trim() === bikeNum.trim();
                return (
                  <TouchableOpacity
                    key={veh.id}
                    onPress={() => onSelectVehicle(veh)}
                    style={[
                      s.vehicleRow,
                      {
                        flexDirection: rowDir,
                        backgroundColor: isSel ? 'rgba(234,88,12,0.1)' : colors.card,
                        borderColor: isSel ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <SaudiMotorcyclePlate digits={p.digits} letters={p.letters} editable={false} isDarkMode={isDarkMode} scale={0.44} />
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: colors.textPrimary }}>
                      {veh.current_km ? `${veh.current_km.toLocaleString()} كم` : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            )}
          </View>
        )}
      </View>

      {/* 2. Multi-Apps + Identifier Name & Photo */}
      <View style={[s.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[s.cardTopRow, { flexDirection: rowDir }]}>
          <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8 }}>
            <View style={[s.iconBox, { backgroundColor: surfaceBg }]}>
              <Ionicons name="apps-outline" size={18} color={isDarkMode ? '#f5f5f5' : '#212121'} />
            </View>
            <Text style={[s.cardTitle, { color: colors.textPrimary }]}>التطبيقات والمعرّفات</Text>
          </View>
        </View>

        <View style={[s.appsRow, { flexDirection: rowDir }]}>
          {PLATFORM_KEYS.map((key) => {
            const active = selectedApps.some((a) => a.appKey === key);
            const color = getPlatformColor(key);
            const label = key === 'keeta' ? 'كيتا' : key === 'ninja' ? 'نينجا' : 'هنجر';
            return (
              <TouchableOpacity
                key={key}
                activeOpacity={0.78}
                onPress={() => onToggleApp(key)}
                style={[
                  s.appToggleChip,
                  {
                    backgroundColor: active ? color : surfaceBg,
                    borderColor: active ? color : colors.border,
                  },
                ]}
              >
                <Image source={PLATFORM_LOGOS[key]} style={{ width: 18, height: 18, borderRadius: 5 }} resizeMode="contain" />
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: active ? '#ffffff' : colors.textPrimary }}>
                  {label}
                </Text>
                <Ionicons name={active ? 'checkmark-circle' : 'add-circle-outline'} size={15} color={active ? '#ffffff' : colors.textSecondary} />
              </TouchableOpacity>
            );
          })}
        </View>

        {selectedApps.map((entry) => {
          const match =
            identifierByKey.get(`${entry.appKey}:${entry.code}`) ||
            identifierByKey.get(entry.code);
          const photoUri = match?.imageUrl ? formatImageUrl(match.imageUrl) : null;
          const displayName = match?.driverName || (entry.code ? 'معرّف مربوط' : 'اختر المعرّف');

          return (
            <TouchableOpacity
              key={entry.appKey}
              activeOpacity={0.78}
              onPress={() => onOpenIdentifierPicker(entry.appKey)}
              style={[s.appIdRow, { backgroundColor: surfaceBg, borderColor: colors.border, flexDirection: rowDir }]}
            >
              <View style={{ position: 'relative' }}>
                {photoUri ? (
                  <Image
                    source={{ uri: photoUri }}
                    style={{ width: 42, height: 42, borderRadius: 21, borderWidth: 1.5, borderColor: colors.border }}
                  />
                ) : (
                  <View
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 21,
                      backgroundColor: colors.card,
                      borderWidth: 1,
                      borderColor: colors.border,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Image source={PLATFORM_LOGOS[entry.appKey]} style={{ width: 24, height: 24, borderRadius: 6 }} resizeMode="contain" />
                  </View>
                )}
                {photoUri && (
                  <Image
                    source={PLATFORM_LOGOS[entry.appKey]}
                    style={{
                      width: 17,
                      height: 17,
                      borderRadius: 5,
                      position: 'absolute',
                      bottom: -2,
                      right: -2,
                      borderWidth: 1,
                      borderColor: colors.card,
                    }}
                    resizeMode="contain"
                  />
                )}
              </View>

              <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                <Text style={{ fontSize: 13.5, fontWeight: '800', color: colors.textPrimary }} numberOfLines={1}>
                  {displayName}
                </Text>
                <Text style={{ fontSize: 11.5, fontWeight: '600', color: colors.textSecondary, marginTop: 2 }}>
                  {getPlatformLabelAr(entry.appKey)}
                </Text>
              </View>

              <View style={s.actionChip}>
                <Ionicons name="swap-horizontal-outline" size={14} color={colors.primary} />
                <Text style={[s.actionChipText, { color: colors.primary }]}>
                  {entry.code ? 'تغيير' : 'اختيار'}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </>
  );
});
