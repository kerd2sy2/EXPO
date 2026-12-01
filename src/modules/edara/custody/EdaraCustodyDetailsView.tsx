import React, { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  BackHandler,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ThemeColors } from '../../../types/delegate';
import { CustodyDayData } from '../../supervisor/custody/services/custodyApi';
import { CoinovaAmbientScrollWash, CoinovaHeaderBackdrop } from '../../../components/common/CoinovaHeaderBackdrop';
import { EmptyStateView } from '../../../components/common/EmptyStateView';
import { HOME_HEADER_HEIGHT, useCollapsibleHomeHeader } from '../../../hooks/app/useCollapsibleHomeHeader';
import {
  calcDayActiveExpenses,
  CustodyMonthSummary,
  formatMoney,
  getCategoryLabelAr,
  groupCustodyByMonth,
} from './edaraCustodyHelpers';
import { edaraCustodyStyles as styles } from './edaraCustodyStyles';

interface EdaraCustodyDetailsViewProps {
  custodyDays: CustodyDayData[];
  refreshing: boolean;
  onRefresh: () => void;
  onBack: () => void;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  topInset: number;
}

export const EdaraCustodyDetailsView: React.FC<EdaraCustodyDetailsViewProps> = ({
  custodyDays,
  refreshing,
  onRefresh,
  onBack,
  colors,
  isDarkMode,
  isRTL,
  topInset,
}) => {
  const [selectedMonthKey, setSelectedMonthKey] = useState<string | null>(null);
  const [expandedDayId, setExpandedDayId] = useState<string | null>(null);

  const months = useMemo(() => groupCustodyByMonth(custodyDays), [custodyDays]);
  const selectedMonth: CustodyMonthSummary | null = useMemo(
    () => (selectedMonthKey ? months.find((m) => m.monthKey === selectedMonthKey) || null : null),
    [months, selectedMonthKey]
  );

  const { headerTranslateY, headerContentOpacity, handleHomeScroll } = useCollapsibleHomeHeader(
    selectedMonth ? `custody-month-${selectedMonth.monthKey}` : 'custody-months'
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedMonthKey) {
        setSelectedMonthKey(null);
        setExpandedDayId(null);
        return true;
      }
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [selectedMonthKey, onBack]);

  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';
  const surfaceBg = isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc';
  const surfaceBorder = isDarkMode ? 'rgba(255,255,255,0.08)' : '#e5e7eb';

  const handleHeaderBack = () => {
    if (selectedMonth) {
      setSelectedMonthKey(null);
      setExpandedDayId(null);
    } else {
      onBack();
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: 'transparent' }]}>
      <CoinovaAmbientScrollWash isDarkMode={isDarkMode} headerTranslateY={headerTranslateY} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topInset + HOME_HEADER_HEIGHT + 14 },
        ]}
        showsVerticalScrollIndicator={false}
        onScroll={handleHomeScroll}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
            progressViewOffset={topInset + HOME_HEADER_HEIGHT}
          />
        }
      >
        {!selectedMonth ? (
          months.length === 0 ? (
            <EmptyStateView variant="empty" title="لا توجد بيانات عهدة مسجلة" colors={colors} />
          ) : (
            months.map((m) => (
              <TouchableOpacity
                key={m.monthKey}
                activeOpacity={0.82}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                  setSelectedMonthKey(m.monthKey);
                  setExpandedDayId(null);
                }}
                style={[styles.monthCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={[styles.monthTopRow, { flexDirection: rowDir }]}>
                  <View style={[styles.monthTitleGroup, { flexDirection: rowDir }]}>
                    <View
                      style={[
                        styles.monthIconBox,
                        { backgroundColor: isDarkMode ? 'rgba(234,88,12,0.18)' : '#fff7ed' },
                      ]}
                    >
                      <Ionicons name="calendar-outline" size={20} color="#ea580c" />
                    </View>
                    <View style={{ flex: 1, alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
                      <Text style={[styles.monthName, { color: colors.textPrimary }]}>{m.monthLabel}</Text>
                      <Text style={[styles.monthRange, { color: colors.textSecondary }]}>{m.rangeLabel}</Text>
                    </View>
                  </View>
                  <Ionicons
                    name={isRTL ? 'chevron-back' : 'chevron-forward'}
                    size={19}
                    color={colors.textSecondary}
                  />
                </View>

                <View
                  style={[
                    styles.spentHeroBox,
                    { flexDirection: rowDir, backgroundColor: surfaceBg, borderColor: surfaceBorder },
                  ]}
                >
                  <Text style={[styles.spentHeroLabel, { color: colors.textSecondary }]}>
                    إجمالي مصروف العهدة
                  </Text>
                  <Text style={[styles.spentHeroValue, { color: '#ea580c' }]}>
                    {formatMoney(m.totalSpent)} ر.س
                  </Text>
                </View>

                <View style={[styles.monthFooterRow, { flexDirection: rowDir }]}>
                  <View
                    style={[
                      styles.miniPill,
                      {
                        flexDirection: rowDir,
                        backgroundColor: isDarkMode ? 'rgba(16,185,129,0.14)' : '#ecfdf5',
                      },
                    ]}
                  >
                    <Ionicons name="arrow-down-circle-outline" size={13} color="#16a34a" />
                    <Text style={[styles.miniPillText, { color: '#16a34a' }]}>
                      المضاف: {formatMoney(m.totalAdded)} ر.س
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.miniPill,
                      {
                        flexDirection: rowDir,
                        backgroundColor: isDarkMode ? 'rgba(255,255,255,0.06)' : '#f1f5f9',
                      },
                    ]}
                  >
                    <Ionicons name="receipt-outline" size={13} color={colors.textSecondary} />
                    <Text style={[styles.miniPillText, { color: colors.textSecondary }]}>
                      {m.recordedDaysCount} يوم • {m.invoicesCount} فاتورة
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )
        ) : (
          <>
            {/* Month Top Summary Banner */}
            <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={[styles.summaryMetricsRow, { flexDirection: rowDir }]}>
                <View style={[styles.summaryMetricBox, { backgroundColor: surfaceBg, borderColor: surfaceBorder }]}>
                  <Text style={[styles.summaryMetricLbl, { color: colors.textSecondary }]}>إجمالي المصروف</Text>
                  <Text style={[styles.summaryMetricVal, { color: '#ea580c' }]}>
                    {formatMoney(selectedMonth.totalSpent)}
                  </Text>
                </View>
                <View style={[styles.summaryMetricBox, { backgroundColor: surfaceBg, borderColor: surfaceBorder }]}>
                  <Text style={[styles.summaryMetricLbl, { color: colors.textSecondary }]}>إجمالي المضاف</Text>
                  <Text style={[styles.summaryMetricVal, { color: '#16a34a' }]}>
                    {formatMoney(selectedMonth.totalAdded)}
                  </Text>
                </View>
                <View style={[styles.summaryMetricBox, { backgroundColor: surfaceBg, borderColor: surfaceBorder }]}>
                  <Text style={[styles.summaryMetricLbl, { color: colors.textSecondary }]}>الرصيد المتبقي</Text>
                  <Text style={[styles.summaryMetricVal, { color: colors.textPrimary }]}>
                    {formatMoney(selectedMonth.closingBalance)}
                  </Text>
                </View>
              </View>

              {selectedMonth.categories.length > 0 ? (
                <View style={[styles.catChipsWrap, { flexDirection: rowDir }]}>
                  {selectedMonth.categories.map((c) => (
                    <View
                      key={c.key}
                      style={[
                        styles.catChip,
                        { flexDirection: rowDir, backgroundColor: surfaceBg, borderColor: surfaceBorder },
                      ]}
                    >
                      <View style={[styles.catDot, { backgroundColor: c.color }]} />
                      <Text style={[styles.catChipText, { color: colors.textPrimary }]}>
                        {c.label}: {formatMoney(c.amount)} ر.س
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>

            {/* Monthly Timeline (خط سير الشهر من يوم 1 إلى 30/31) */}
            <Text style={[styles.timelineSectionTitle, { color: colors.textSecondary, textAlign: alignTxt }]}>
              خط سير الشهر ({selectedMonth.rangeLabel})
            </Text>

            {selectedMonth.days.map((day, idx) => {
              const dayNum = String(day.date || '').split('-')[2] || String(idx + 1);
              const daySpent = calcDayActiveExpenses(day);
              const activeExpenses = (day.expenses || []).filter((e) => !e.is_excluded);
              const isExpanded = expandedDayId === day.id;
              const isLast = idx === selectedMonth.days.length - 1;

              return (
                <View key={day.id || day.date} style={[styles.timelineRow, { flexDirection: rowDir }]}>
                  <View style={styles.railCol}>
                    <View
                      style={[
                        styles.dayCircle,
                        {
                          backgroundColor: daySpent > 0 ? '#ea580c' : colors.card,
                          borderColor: daySpent > 0 ? '#ea580c' : colors.border,
                        },
                      ]}
                    >
                      <Text style={[styles.dayCircleText, { color: daySpent > 0 ? '#ffffff' : colors.textSecondary }]}>
                        {dayNum}
                      </Text>
                    </View>
                    {!isLast ? (
                      <View style={[styles.railLine, { backgroundColor: colors.border }]} />
                    ) : null}
                  </View>

                  <TouchableOpacity
                    activeOpacity={0.82}
                    onPress={() => setExpandedDayId(isExpanded ? null : day.id)}
                    style={[styles.dayCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                  >
                    <View style={[styles.dayHeaderRow, { flexDirection: rowDir }]}>
                      <Text style={[styles.dayDateText, { color: colors.textPrimary }]}>{day.date}</Text>
                      <Text style={[styles.daySpentText, { color: '#ea580c' }]}>
                        -{formatMoney(daySpent)} ر.س
                      </Text>
                    </View>

                    <View style={[styles.daySubRow, { flexDirection: rowDir }]}>
                      <Text style={[styles.dayMetaText, { color: '#16a34a' }]}>
                        مضاف: +{formatMoney(day.added_amount || 0)}
                      </Text>
                      <Text style={[styles.dayMetaText, { color: colors.textSecondary }]}>
                        الرصيد: {formatMoney(day.closing_balance || 0)} ر.س
                      </Text>
                      <Text style={[styles.dayMetaText, { color: colors.primary }]}>
                        {activeExpenses.length} فاتورة {isExpanded ? '▲' : '▼'}
                      </Text>
                    </View>

                    {isExpanded && activeExpenses.length > 0 ? (
                      <View style={[styles.expensesList, { borderTopColor: colors.border }]}>
                        {activeExpenses.map((exp) => (
                          <View key={exp.id} style={[styles.expenseLine, { flexDirection: rowDir }]}>
                            <Text
                              style={[styles.expenseTitle, { color: colors.textPrimary, textAlign: alignTxt }]}
                              numberOfLines={1}
                            >
                              {getCategoryLabelAr(exp.category)}
                              {exp.recipient_name ? ` • ${exp.recipient_name}` : ''}
                            </Text>
                            <Text style={[styles.expenseAmt, { color: colors.textSecondary }]}>
                              {formatMoney(exp.amount)} ر.س
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : null}
                  </TouchableOpacity>
                </View>
              );
            })}
          </>
        )}
      </ScrollView>

      {/* Collapsible Floating Header */}
      <Animated.View
        style={[
          styles.headerAnimated,
          {
            height: topInset + HOME_HEADER_HEIGHT,
            paddingTop: topInset,
            transform: [{ translateY: headerTranslateY }],
          },
        ]}
      >
        <CoinovaHeaderBackdrop isDarkMode={isDarkMode} />
        <Animated.View style={[styles.headerInner, { flexDirection: rowDir, opacity: headerContentOpacity }]}>
          <TouchableOpacity onPress={handleHeaderBack} style={styles.backBtn} activeOpacity={0.75}>
            <Ionicons name={isRTL ? 'arrow-forward' : 'arrow-back'} size={20} color="#ffffff" />
          </TouchableOpacity>
          <View style={[styles.headerTitleWrap, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {selectedMonth ? selectedMonth.monthLabel : 'تفاصيل العهدة'}
            </Text>
            <Text style={styles.headerSub} numberOfLines={1}>
              {selectedMonth ? selectedMonth.rangeLabel : 'خط سير ومصروفات العهدة لكل شهر'}
            </Text>
          </View>
        </Animated.View>
      </Animated.View>
    </View>
  );
};
