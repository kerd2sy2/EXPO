import React from 'react';
import { View, Text, TextInput, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { toEnglishDigits } from '@shared/utils/plateUtils';
import { quickShiftStyles as s } from './quickShiftStyles';

interface QuickShiftMetricsCardsProps {
  isEndMode: boolean;
  kmValue: string;
  onChangeKm: (val: string) => void;
  loadingKm: boolean;
  lastKnownKm: number | null;
  startKm?: number;
  ordersValue: string;
  onChangeOrders: (val: string) => void;
  fuelValue: string;
  onChangeFuel: (val: string) => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
}

export const QuickShiftMetricsCards: React.FC<QuickShiftMetricsCardsProps> = React.memo(({
  isEndMode,
  kmValue,
  onChangeKm,
  loadingKm,
  lastKnownKm,
  startKm,
  ordersValue,
  onChangeOrders,
  fuelValue,
  onChangeFuel,
  colors,
  isDarkMode,
  isRTL,
}) => {
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const surfaceBg = isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc';
  const placeholderCol = isDarkMode ? 'rgba(255,255,255,0.2)' : '#cbd5e1';

  return (
    <>
      <View style={[s.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[s.cardTopRow, { flexDirection: rowDir }]}>
          <View style={{ flexDirection: rowDir, alignItems: 'center', gap: 8 }}>
            <View style={[s.iconBox, { backgroundColor: surfaceBg }]}>
              <Ionicons name="speedometer-outline" size={18} color={isDarkMode ? '#f5f5f5' : '#212121'} />
            </View>
            <Text style={[s.cardTitle, { color: colors.textPrimary }]}>
              {isEndMode ? 'عداد النهاية' : 'عداد البداية'}
            </Text>
          </View>
          {!isEndMode ? (
            loadingKm ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : lastKnownKm ? (
              <View style={s.lastKmPill}>
                <Text style={s.lastKmText}>آخر عداد: {lastKnownKm.toLocaleString()}</Text>
              </View>
            ) : null
          ) : startKm ? (
            <View style={s.lastKmPill}>
              <Text style={s.lastKmText}>البداية: {Number(startKm).toLocaleString()}</Text>
            </View>
          ) : null}
        </View>
        <View style={[s.odometerWrap, { backgroundColor: surfaceBg, borderColor: colors.border, flexDirection: rowDir }]}>
          <TextInput
            style={[s.odometerInput, { color: colors.textPrimary }]}
            placeholder="00000"
            placeholderTextColor={placeholderCol}
            keyboardType="numeric"
            value={kmValue}
            onChangeText={(v) => onChangeKm(toEnglishDigits(v))}
          />
          <View style={[s.unitPill, { backgroundColor: colors.card }]}>
            <Text style={[s.unitText, { color: colors.textSecondary }]}>كم</Text>
          </View>
        </View>
      </View>

      {isEndMode && (
        <>
          <View style={[s.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[s.cardTopRow, { flexDirection: rowDir }]}>
              <Text style={[s.cardTitle, { color: colors.textPrimary }]}>عدد الطلبات</Text>
            </View>
            <View style={[s.odometerWrap, { backgroundColor: surfaceBg, borderColor: colors.border, flexDirection: rowDir }]}>
              <TextInput
                style={[s.odometerInput, { color: colors.textPrimary }]}
                placeholder="0"
                placeholderTextColor={placeholderCol}
                keyboardType="numeric"
                value={ordersValue}
                onChangeText={(v) => onChangeOrders(toEnglishDigits(v))}
              />
              <View style={[s.unitPill, { backgroundColor: colors.card }]}>
                <Text style={[s.unitText, { color: colors.textSecondary }]}>طلب</Text>
              </View>
            </View>
          </View>

          <View style={[s.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[s.cardTopRow, { flexDirection: rowDir }]}>
              <Text style={[s.cardTitle, { color: colors.textPrimary }]}>البنزين</Text>
            </View>
            <View style={[s.odometerWrap, { backgroundColor: surfaceBg, borderColor: colors.border, flexDirection: rowDir }]}>
              <TextInput
                style={[s.odometerInput, { color: colors.textPrimary }]}
                placeholder="0"
                placeholderTextColor={placeholderCol}
                keyboardType="decimal-pad"
                value={fuelValue}
                onChangeText={(v) => onChangeFuel(toEnglishDigits(v))}
              />
              <View style={[s.unitPill, { backgroundColor: colors.card }]}>
                <Text style={[s.unitText, { color: colors.textSecondary }]}>ريال</Text>
              </View>
            </View>
          </View>
        </>
      )}
    </>
  );
});
