import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ThemeColors } from '../../../../types/delegate';
import { CustodyDayData } from '../../../../shared/services/custodyApi';
import { toArabicDigits, formatArabicNumber } from '../../../../utils/formatters';
import { AAMS_BUTTON_GRADIENT } from '../../../../constants/delegateTheme';

interface AhdaDayExpensesSummaryCardProps {
  currentDay: CustodyDayData | null;
  colors?: ThemeColors;
  isDarkMode?: boolean;
  loadingPdf?: boolean;
  onPress: () => void;
  onPressPdf?: () => void;
  onLongPressPdf?: () => void;
}

const AhdaDayExpensesSummaryCardComponent: React.FC<AhdaDayExpensesSummaryCardProps> = ({
  currentDay,
  colors,
  isDarkMode = false,
  loadingPdf = false,
  onPress,
  onPressPdf,
  onLongPressPdf,
}) => {
  const activeExpenses = (currentDay?.expenses || []).filter((e) => !e.is_excluded);
  const activeTotal = currentDay?.expenses
    ? activeExpenses.reduce((s, e) => s + (e.amount || 0), 0)
    : (currentDay?.total_expenses ?? 0);
  const totalCount = currentDay?.expenses?.length || 0;
  const excludedCount = totalCount - activeExpenses.length;

  return (
    <View style={styles.rowWrapper}>
      {/* Main Full-Width Invoices Card (Tap -> Day Invoices, Long-Press -> PDF Preview) */}
      <TouchableOpacity
        style={[styles.simpleInvoicesCard, AAMS_BUTTON_GRADIENT, { opacity: loadingPdf ? 0.78 : 1 }]}
        disabled={loadingPdf}
        onPress={onPress}
        onLongPress={() => {
          try {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          } catch (_) {}
          (onLongPressPdf || onPressPdf)?.();
        }}
        delayLongPress={350}
        activeOpacity={0.85}
      >
        <View style={styles.simpleInvoicesRight}>
          <View style={styles.simpleInvoicesIconCircle}>
            {loadingPdf ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Ionicons name="receipt-outline" size={23} color="#ffffff" />
            )}
          </View>
          <View style={{ flex: 1, alignItems: 'flex-end', justifyContent: 'center' }}>
            <Text style={styles.simpleInvoicesTitle}>
              فواتير اليوم
            </Text>
            <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 4, marginTop: 2 }}>
              <Text style={styles.simpleInvoicesSub}>
                {excludedCount > 0
                  ? `${toArabicDigits(activeExpenses.length)} فواتير معتمدة (${toArabicDigits(excludedCount)} مستبعدة) • ${formatArabicNumber(activeTotal, 2)}`
                  : `${toArabicDigits(totalCount)} فواتير مسجلة • ${formatArabicNumber(activeTotal, 2)}`}
              </Text>
              <Image
                source={require('../../../../../assets/images/symbols/saudi_riyal.webp')}
                style={{ width: 12, height: 12, tintColor: 'rgba(255, 255, 255, 0.88)' }}
                resizeMode="contain"
              />
            </View>
          </View>
        </View>
        <Ionicons name="chevron-back" size={20} color="rgba(255, 255, 255, 0.9)" />
      </TouchableOpacity>
    </View>
  );
};

export const AhdaDayExpensesSummaryCard = React.memo(AhdaDayExpensesSummaryCardComponent);

const styles = StyleSheet.create({
  rowWrapper: {
    flexDirection: 'row-reverse',
    alignItems: 'stretch',
    gap: 8,
    marginBottom: 12,
  },
  simpleInvoicesCard: {
    flex: 1,
    minHeight: 76,
    backgroundColor: '#ea580c',
    borderRadius: 20,
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.24,
    shadowRadius: 8,
    elevation: 4,
  },
  simpleInvoicesRight: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  simpleInvoicesIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  simpleInvoicesTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'right',
    marginBottom: 2,
  },
  simpleInvoicesSub: {
    fontSize: 12.5,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'right',
  },
  pdfBtn: {
    width: 50,
    backgroundColor: '#ea580c',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 3,
  },
});
