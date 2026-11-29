import React from 'react';
import { View, Text, TouchableOpacity, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '@shared/theme';
import { SaudiPlateView } from '@shared/components';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { editEmployeeStyles as styles } from './styles';

interface EmployeeVehicleSectionProps {
  keyNumber: string;
  setKeyNumber: (v: string) => void;
  motorcycleNumber: string;
  setMotorcycleNumber: (v: string) => void;
  vehicleType: string;
  setVehicleType: (v: string) => void;
  plateComponents: { digits: string; letters: string };
  onOpenPlatePicker: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

const VEHICLE_TYPES = [
  { key: 'motorcycle', label: 'دباب', icon: 'bicycle' },
  { key: 'car', label: 'سيارة', icon: 'car-sport' },
] as const;

/** Prominent plate showcase on top with equal-width key number & vehicle type row underneath. */
export const EmployeeVehicleSection: React.FC<EmployeeVehicleSectionProps> = ({
  keyNumber,
  setKeyNumber,
  motorcycleNumber,
  setMotorcycleNumber,
  vehicleType,
  setVehicleType,
  plateComponents,
  onOpenPlatePicker,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const inputBg = isDarkMode ? '#1e293b' : '#f8fafc';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const hasPlate = Boolean(motorcycleNumber.trim());

  return (
    <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {/* Header */}
      <View style={[styles.cardTitleRow, { flexDirection: rowDir, justifyContent: 'space-between' }]}>
        <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8 }}>
          <View style={[styles.cardIconWrap, { backgroundColor: '#ea580c18' }]}>
            <Ionicons name={vehicleType === 'car' ? 'car-sport' : 'bicycle'} size={18} color="#ea580c" />
          </View>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>بيانات المركبة</Text>
        </View>

        {hasPlate && (
          <TouchableOpacity
            onPress={() => setMotorcycleNumber('')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.7}
            style={{
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 8,
              backgroundColor: '#ef444414',
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#ef4444' }}>مسح اللوحة</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Prominent Centered Plate Showcase (tap to pick/change plate) */}
      <TouchableOpacity
        onPress={onOpenPlatePicker}
        activeOpacity={0.82}
        style={{
          borderRadius: 14,
          borderWidth: 1,
          borderColor: hasPlate ? colors.primary + '45' : colors.border,
          backgroundColor: inputBg,
          paddingVertical: 14,
          paddingHorizontal: 12,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
        }}
      >
        <SaudiPlateView
          digits={plateComponents.digits}
          letters={plateComponents.letters}
          editable={false}
          scale={0.62}
          isDarkMode={isDarkMode}
        />

        <View
          style={{
            flexDirection: rowDir,
            alignItems: 'center',
            gap: 5,
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 20,
            backgroundColor: colors.primary + '16',
          }}
        >
          <Ionicons name="swap-horizontal" size={13} color={colors.primary} />
          <Text style={{ fontSize: 11, fontWeight: '800', color: colors.primary }}>
            {hasPlate ? 'تغيير اللوحة من الأسطول' : 'اختر اللوحة من الأسطول'}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Equal 50/50 Row: Key Number + Vehicle Type Segmented Control */}
      <View style={{ flexDirection: rowDir, gap: 10, marginTop: 14 }}>
        {/* Half 1: Key Number */}
        <View style={{ flex: 1 }}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary, textAlign: alignTxt }]}>
            رقم المفتاح
          </Text>
          <View
            style={{
              height: 44,
              borderWidth: 1,
              borderRadius: 11,
              borderColor: colors.border,
              backgroundColor: inputBg,
              flexDirection: rowDir,
              alignItems: 'center',
              paddingHorizontal: 10,
              gap: 6,
            }}
          >
            <Ionicons name="key-outline" size={17} color="#d97706" />
            <TextInput
              style={{
                flex: 1,
                height: '100%',
                color: colors.textPrimary,
                textAlign: 'center',
                fontWeight: '800',
                fontSize: 15,
              }}
              value={keyNumber}
              onChangeText={(val) => setKeyNumber(toEnglishDigits(val))}
              placeholder="مثلاً: 12"
              placeholderTextColor={colors.textSecondary}
              keyboardType="numeric"
            />
          </View>
        </View>

        {/* Half 2: Vehicle Type Segmented Toggle */}
        <View style={{ flex: 1 }}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary, textAlign: alignTxt }]}>
            نوع المركبة
          </Text>
          <View
            style={{
              height: 44,
              borderRadius: 11,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: inputBg,
              padding: 3,
              flexDirection: rowDir,
              gap: 4,
            }}
          >
            {VEHICLE_TYPES.map((item) => {
              const selected = vehicleType === item.key;
              return (
                <TouchableOpacity
                  key={item.key}
                  onPress={() => setVehicleType(item.key)}
                  activeOpacity={0.8}
                  style={{
                    flex: 1,
                    borderRadius: 8,
                    backgroundColor: selected ? colors.primary : 'transparent',
                    flexDirection: rowDir,
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                  }}
                >
                  <Ionicons
                    name={item.icon as any}
                    size={15}
                    color={selected ? '#ffffff' : colors.textSecondary}
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: selected ? '800' : '600',
                      color: selected ? '#ffffff' : colors.textSecondary,
                    }}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
};
