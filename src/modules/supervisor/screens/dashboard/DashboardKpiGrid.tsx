import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../../../types/delegate';
import { dashboardStyles as styles } from './dashboardStyles';

interface DashboardKpiGridProps {
  displayedOrdersCount: number;
  displayedKmCount: string;
  displayedFuelCount: string;
  oilDueCount: number;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onPressOrders: () => void;
  onPressKm: () => void;
  onPressFuel: () => void;
  onPressOilDue: () => void;
}

export const DashboardKpiGrid: React.FC<DashboardKpiGridProps> = ({
  displayedOrdersCount,
  displayedKmCount,
  displayedFuelCount,
  oilDueCount,
  colors,
  isDarkMode,
  isRTL,
  onPressOrders,
  onPressKm,
  onPressFuel,
  onPressOilDue,
}) => {
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';
  const ordersBg = isDarkMode ? 'rgba(16, 185, 129, 0.18)' : '#dcfce7';
  const kmBg = isDarkMode ? 'rgba(59, 130, 246, 0.18)' : '#dbeafe';
  const fuelBg = isDarkMode ? 'rgba(245, 158, 11, 0.18)' : '#fef3c7';
  const oilBg = oilDueCount > 0
    ? isDarkMode ? 'rgba(239, 68, 68, 0.18)' : '#fee2e2'
    : isDarkMode ? 'rgba(255, 141, 76, 0.16)' : '#ffe8d9';

  return (
    <>
      <View style={[styles.kpiRow, { flexDirection: rowDir }]}>
        <TouchableOpacity
          activeOpacity={0.78}
          onPress={onPressOrders}
          style={[
            styles.kpiCard,
            { backgroundColor: colors.card, borderColor: colors.border, flexDirection: rowDir },
          ]}
        >
          <View style={[styles.kpiIconBox, { backgroundColor: ordersBg }]}>
            <Ionicons name="bag-check-outline" size={19} color={iconInk} />
          </View>
          <View style={styles.kpiTextCol}>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]} numberOfLines={1}>
              طلبات اليوم
            </Text>
            <Text style={[styles.kpiNumber, { color: colors.textPrimary }]} numberOfLines={1}>
              {displayedOrdersCount}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.78}
          onPress={onPressKm}
          style={[
            styles.kpiCard,
            { backgroundColor: colors.card, borderColor: colors.border, flexDirection: rowDir },
          ]}
        >
          <View style={[styles.kpiIconBox, { backgroundColor: kmBg }]}>
            <Ionicons name="speedometer-outline" size={19} color={iconInk} />
          </View>
          <View style={styles.kpiTextCol}>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]} numberOfLines={1}>
              كيلومترات اليوم
            </Text>
            <Text style={[styles.kpiNumber, { color: colors.textPrimary }]} numberOfLines={1}>
              {displayedKmCount} كم
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={[styles.kpiRow, { flexDirection: rowDir, marginBottom: 18 }]}>
        <TouchableOpacity
          activeOpacity={0.78}
          onPress={onPressFuel}
          style={[
            styles.kpiCard,
            { backgroundColor: colors.card, borderColor: colors.border, flexDirection: rowDir },
          ]}
        >
          <View style={[styles.kpiIconBox, { backgroundColor: fuelBg }]}>
            <Ionicons name="flame-outline" size={19} color={iconInk} />
          </View>
          <View style={styles.kpiTextCol}>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]} numberOfLines={1}>
              بنزين اليوم
            </Text>
            <View style={[styles.riyalValueRow, { flexDirection: 'row', direction: 'ltr' }]}>
              <Image
                source={require('../../../../../assets/images/symbols/saudi_riyal.webp')}
                style={[styles.riyalSymbolImg, { tintColor: colors.textPrimary }]}
                resizeMode="contain"
              />
              <Text style={[styles.kpiNumber, { color: colors.textPrimary, marginTop: 0 }]} numberOfLines={1}>
                {displayedFuelCount}
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.78}
          onPress={onPressOilDue}
          style={[
            styles.kpiCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              flexDirection: rowDir,
            },
          ]}
        >
          <View style={[styles.kpiIconBox, { backgroundColor: oilBg }]}>
            <Ionicons name="construct-outline" size={19} color={iconInk} />
          </View>
          <View style={styles.kpiTextCol}>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]} numberOfLines={1}>
              تغيير زيت
            </Text>
            <Text style={[styles.kpiNumber, { color: colors.textPrimary }]} numberOfLines={1}>
              {oilDueCount}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </>
  );
};
