import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ThemeColors } from '../../types/delegate';
import { AAMS_BUTTON_GRADIENT } from '../../constants/delegateTheme';
import { toArabicDigits } from '../../utils/formatters';
import { GrocerySummary, GroceryTransactionType } from './groceryApi';

interface GrocerySummaryCardProps {
  summary: GrocerySummary;
  colors: ThemeColors;
  isDarkMode: boolean;
  onPressAction: (type: GroceryTransactionType) => void;
}

const SAUDI_RIYAL_ICON = require('../../../assets/images/symbols/saudi_riyal.webp');

export const GrocerySummaryCard: React.FC<GrocerySummaryCardProps> = ({
  summary,
  colors,
  isDarkMode,
  onPressAction,
}) => {
  const owed = Number(summary.balance_owed || 0);
  const iconInk = isDarkMode ? '#F5F5F5' : '#212121';
  const iconTint =
    owed > 0
      ? isDarkMode
        ? 'rgba(255, 141, 76, 0.16)'
        : '#fff1e6'
      : isDarkMode
      ? 'rgba(16, 185, 129, 0.16)'
      : '#dcfce7';
  const statusTitle =
    owed > 0 ? 'عليا للبقال' : owed < 0 ? 'ليا عند البقال' : 'الحساب خالص';

  const surfaceBg = isDarkMode ? 'rgba(255, 255, 255, 0.035)' : '#f8f9fa';
  const surfaceBorder = isDarkMode ? 'rgba(255, 255, 255, 0.07)' : '#edf0f4';
  const payBtnBg = isDarkMode ? 'rgba(255, 255, 255, 0.06)' : '#f3f4f6';

  const renderAmount = (
    value: number,
    mainColor: string,
    mainSize: number,
    fracSize: number,
    showZeroDecimals: boolean
  ) => {
    const safe = Number.isFinite(value) ? value : 0;
    const absVal = Math.abs(safe);
    const hasFractions = Math.abs(absVal % 1) > 0.0001;
    const [intPart, fracPart] = absVal.toFixed(2).split('.');
    const formattedInt = toArabicDigits(Number(intPart).toLocaleString('en-US'));
    const showFrac = hasFractions || showZeroDecimals;

    return (
      <Text
        style={{
          fontSize: mainSize,
          fontWeight: mainSize >= 26 ? '900' : '800',
          color: mainColor,
          letterSpacing: mainSize >= 26 ? -0.6 : 0,
        }}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
      >
        {formattedInt}
        {showFrac ? (
          <Text
            style={{
              fontSize: fracSize,
              fontWeight: '700',
              color: hasFractions ? mainColor : colors.textSecondary,
              opacity: hasFractions ? 0.85 : 0.55,
            }}
          >
            .{toArabicDigits(fracPart)}
          </Text>
        ) : null}
      </Text>
    );
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}
    >
      {/* Top Row: Icon + Status on Right, Balance + ريال on Left */}
      <View style={styles.heroHeader}>
        <View style={styles.heroRightGroup}>
          <View style={[styles.heroIconBox, { backgroundColor: iconTint }]}>
            <Ionicons name="storefront-outline" size={21} color={iconInk} />
          </View>
          <Text style={[styles.heroLabel, { color: colors.textPrimary }]}>{statusTitle}</Text>
        </View>

        <View style={styles.balanceRow}>
          <Text style={[styles.currencyText, { color: colors.textSecondary }]}>ريال</Text>
          {renderAmount(owed, colors.textPrimary, 26, 15, true)}
        </View>
      </View>

      {/* Compact 2-Column Summary Strip */}
      <View
        style={[
          styles.metricsStrip,
          { backgroundColor: surfaceBg, borderColor: surfaceBorder },
        ]}
      >
        <View style={styles.metricCol}>
          <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>أخدت بضاعة</Text>
          <View style={styles.metricValueRow}>
            <Image
              source={SAUDI_RIYAL_ICON}
              style={{ width: 12, height: 12, tintColor: colors.textPrimary }}
              resizeMode="contain"
            />
            {renderAmount(summary.total_purchases, colors.textPrimary, 15, 11, false)}
          </View>
        </View>

        <View style={[styles.metricDivider, { backgroundColor: colors.border }]} />

        <View style={styles.metricCol}>
          <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>دفعتله</Text>
          <View style={styles.metricValueRow}>
            <Image
              source={SAUDI_RIYAL_ICON}
              style={{ width: 12, height: 12, tintColor: '#16a34a' }}
              resizeMode="contain"
            />
            {renderAmount(summary.total_payments, '#16a34a', 15, 11, false)}
          </View>
        </View>
      </View>

      {/* Sleek Horizontal Action Buttons */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => onPressAction('PURCHASE')}
          style={[styles.primaryBtn, AAMS_BUTTON_GRADIENT as any]}
        >
          <Ionicons name="basket-outline" size={18} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>أخدت بضاعة</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => onPressAction('PAYMENT')}
          style={[styles.paymentBtn]}
        >
          <Ionicons name="cash-outline" size={18} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>دفعتله</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 16,
  },
  heroHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroRightGroup: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  heroLabel: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'right',
  },
  heroIconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  currencyText: {
    fontSize: 13,
    fontWeight: '700',
  },
  metricsStrip: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  metricCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  metricDivider: {
    width: 1,
    height: 28,
  },
  metricLabel: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionsRow: {
    flexDirection: 'row-reverse',
    gap: 10,
  },
  primaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  paymentBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#16a34a',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
