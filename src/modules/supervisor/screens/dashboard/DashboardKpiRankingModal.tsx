import React, { useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableOpacity,
  FlatList,
  Image,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeColors, WorkSession } from '../../../../types/delegate';
import { DelegateWithStatus } from '../../services/supervisorApi';

export type KpiRankingMetric = 'orders' | 'km' | 'fuel';

interface DashboardKpiRankingModalProps {
  visible: boolean;
  metric: KpiRankingMetric;
  onChangeMetric: (m: KpiRankingMetric) => void;
  sessions: WorkSession[];
  allDelegates: DelegateWithStatus[];
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onClose: () => void;
}

interface RankedDelegateRow {
  id: string;
  name: string;
  keyNumber: string;
  plateNumber: string;
  orders: number;
  km: number;
  fuel: number;
  value: number;
}

const isSessionFromToday = (s: WorkSession): boolean => {
  const rawDate = s.start_time || (s as any).created_at;
  if (!rawDate) return false;
  try {
    const now = new Date();
    const sDate = new Date(rawDate);
    const cutoff = 10;
    let startWindow: Date;
    let endWindow: Date;
    if (now.getHours() < cutoff) {
      const yDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      startWindow = new Date(yDate.getFullYear(), yDate.getMonth(), yDate.getDate(), 0, 0, 0, 0);
      endWindow = new Date(now.getFullYear(), now.getMonth(), now.getDate(), cutoff, 0, 0, 0);
    } else {
      startWindow = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      endWindow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, cutoff, 0, 0, 0);
    }
    return sDate >= startWindow && sDate < endWindow;
  } catch {
    return false;
  }
};

export const DashboardKpiRankingModal: React.FC<DashboardKpiRankingModalProps> = ({
  visible,
  metric,
  onChangeMetric,
  sessions,
  allDelegates,
  colors,
  isDarkMode,
  isRTL,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const textAlign = isRTL ? 'right' : 'left';
  const iconInk = isDarkMode ? '#f5f5f5' : '#212121';

  const metricMeta = useMemo(() => {
    if (metric === 'km') {
      return {
        title: 'ترتيب المناديب — كيلومترات اليوم',
        icon: 'speedometer-outline' as const,
        tint: isDarkMode ? 'rgba(59, 130, 246, 0.18)' : '#dbeafe',
        accent: '#3b82f6',
        unit: 'كم',
      };
    }
    if (metric === 'fuel') {
      return {
        title: 'ترتيب المناديب — بنزين اليوم',
        icon: 'flame-outline' as const,
        tint: isDarkMode ? 'rgba(245, 158, 11, 0.18)' : '#fef3c7',
        accent: '#f59e0b',
        unit: 'ر.س',
      };
    }
    return {
      title: 'ترتيب المناديب — طلبات اليوم',
      icon: 'bag-check-outline' as const,
      tint: isDarkMode ? 'rgba(16, 185, 129, 0.18)' : '#dcfce7',
      accent: '#10b981',
      unit: 'طلب',
    };
  }, [metric, isDarkMode]);

  const { rankedRows, totalMetric, activeDriversCount, maxVal } = useMemo(() => {
    const map = new Map<string, RankedDelegateRow>();

    allDelegates.forEach((d) => {
      if (!d?.id) return;
      map.set(String(d.id), {
        id: String(d.id),
        name: d.name || 'مندوب',
        keyNumber: (d.key_number || '').trim(),
        plateNumber: (d.motorcycle_number || '').trim(),
        orders: 0,
        km: 0,
        fuel: 0,
        value: 0,
      });
    });

    sessions.forEach((s) => {
      const isCompleted = s.status === 'COMPLETED' || Boolean(s.end_time);
      if (!isCompleted || !isSessionFromToday(s)) return;

      const empId = String(s.employee_id || (s as any).employee?.id || '');
      if (!empId) return;

      let entry = map.get(empId);
      if (!entry) {
        entry = {
          id: empId,
          name: (s as any).employee?.name || (s as any).employee_name || 'مندوب',
          keyNumber: ((s as any).employee?.key_number || '').trim(),
          plateNumber: (s.motorcycle_number || (s as any).employee?.motorcycle_number || '').trim(),
          orders: 0,
          km: 0,
          fuel: 0,
          value: 0,
        };
        map.set(empId, entry);
      }

      const orders = Number(s.orders_count ?? (s as any).total_orders) || 0;
      const explicitDist = Number((s as any).total_km ?? s.distance ?? 0);
      const startKm = Number(s.start_km ?? 0);
      const endKm = Number(s.end_km ?? 0);
      const dist = explicitDist > 0 ? explicitDist : endKm > startKm ? endKm - startKm : 0;
      const fuel = Number(s.fuel_cost) || 0;

      entry.orders += orders;
      entry.km += dist;
      entry.fuel += fuel;
    });

    const rows = Array.from(map.values()).map((r) => ({
      ...r,
      value: metric === 'orders' ? r.orders : metric === 'km' ? r.km : r.fuel,
    }));

    rows.sort((a, b) => {
      if (b.value !== a.value) return b.value - a.value;
      return a.name.localeCompare(b.name, 'ar');
    });

    const sum = rows.reduce((acc, r) => acc + r.value, 0);
    const active = rows.filter((r) => r.value > 0).length;
    const top = rows.length > 0 ? Math.max(rows[0].value, 1) : 1;

    return {
      rankedRows: rows,
      totalMetric: sum,
      activeDriversCount: active,
      maxVal: top,
    };
  }, [sessions, allDelegates, metric]);

  if (!visible) return null;

  const formatMetricVal = (val: number) => {
    if (metric === 'km') {
      return val % 1 === 0 ? String(val) : val.toFixed(1);
    }
    return String(Math.round(val));
  };

  const renderRankBadge = (index: number, hasValue: boolean) => {
    if (!hasValue) {
      return (
        <View style={[styles.rankCircle, { backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9' }]}>
          <Text style={[styles.rankNum, { color: colors.textSecondary }]}>{index + 1}</Text>
        </View>
      );
    }
    const medalColors = ['#f59e0b', '#94a3b8', '#cd7f32'];
    if (index < 3) {
      return (
        <View style={[styles.rankCircle, { backgroundColor: `${medalColors[index]}22`, borderColor: `${medalColors[index]}60`, borderWidth: 1 }]}>
          <Text style={[styles.rankNum, { color: medalColors[index] }]}>{index + 1}</Text>
        </View>
      );
    }
    return (
      <View style={[styles.rankCircle, { backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9' }]}>
        <Text style={[styles.rankNum, { color: colors.textPrimary }]}>{index + 1}</Text>
      </View>
    );
  };

  const tabs: { id: KpiRankingMetric; label: string }[] = [
    { id: 'orders', label: 'الطلبات' },
    { id: 'km', label: 'الكيلومترات' },
    { id: 'fuel', label: 'البنزين' },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: isDarkMode ? '#121212' : '#FFFFFF',
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom + 10, 18),
            },
          ]}
        >
          <View style={[styles.handleBar, { backgroundColor: colors.border }]} />

          {/* Header */}
          <View style={[styles.headerRow, { flexDirection: rowDir }]}>
            <View style={[styles.headerIconBox, { backgroundColor: metricMeta.tint }]}>
              <Ionicons name={metricMeta.icon} size={20} color={iconInk} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sheetTitle, { color: colors.textPrimary, textAlign }]} numberOfLines={1}>
                {metricMeta.title}
              </Text>
              <Text style={[styles.sheetSub, { color: colors.textSecondary, textAlign }]}>
                الإجمالي: {formatMetricVal(totalMetric)} {metricMeta.unit} • {activeDriversCount} من {rankedRows.length} مندوب
              </Text>
            </View>
          </View>

          {/* Metric Switcher Pills */}
          <View style={[styles.tabsRow, { flexDirection: rowDir, backgroundColor: isDarkMode ? '#1e293b' : '#f1f5f9' }]}>
            {tabs.map((tab) => {
              const active = metric === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  activeOpacity={0.8}
                  onPress={() => onChangeMetric(tab.id)}
                  style={[
                    styles.tabPill,
                    active && { backgroundColor: isDarkMode ? '#0f172a' : '#ffffff', shadowOpacity: 0.06 },
                  ]}
                >
                  <Text
                    style={[
                      styles.tabPillText,
                      { color: active ? colors.primary : colors.textSecondary },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Delegates Ranked List */}
          <FlatList
            data={rankedRows}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            renderItem={({ item, index }) => {
              const pct = item.value > 0 ? Math.max(6, Math.round((item.value / maxVal) * 100)) : 0;
              return (
                <View
                  style={[
                    styles.rowCard,
                    {
                      backgroundColor: isDarkMode ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={[styles.rowTop, { flexDirection: rowDir }]}>
                    {renderRankBadge(index, item.value > 0)}

                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[styles.driverName, { color: colors.textPrimary, textAlign }]} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={[styles.driverMeta, { color: colors.textSecondary, textAlign }]} numberOfLines={1}>
                        {item.keyNumber ? `مفتاح ${item.keyNumber}` : 'بدون مفتاح'}
                        {item.plateNumber ? `  •  ${item.plateNumber}` : ''}
                      </Text>
                    </View>

                    <View style={[styles.valuePill, { backgroundColor: item.value > 0 ? metricMeta.tint : isDarkMode ? '#1e293b' : '#e2e8f0' }]}>
                      {metric === 'fuel' && (
                        <Image
                          source={require('../../../../../assets/images/symbols/saudi_riyal.webp')}
                          style={[styles.riyalIcon, { tintColor: item.value > 0 ? iconInk : colors.textSecondary }]}
                          resizeMode="contain"
                        />
                      )}
                      <Text style={[styles.valueText, { color: item.value > 0 ? iconInk : colors.textSecondary }]}>
                        {formatMetricVal(item.value)}
                        {metric === 'km' ? ' كم' : metric === 'orders' ? ' طلب' : ''}
                      </Text>
                    </View>
                  </View>

                  {pct > 0 && (
                    <View style={[styles.barTrack, { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.06)' : '#e2e8f0' }]}>
                      <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: metricMeta.accent }]} />
                    </View>
                  )}
                </View>
              );
            }}
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Ionicons name="people-outline" size={32} color={colors.textSecondary} />
                <Text style={[styles.emptyText, { color: colors.textSecondary }]}>لا يوجد مناديب مسجلون حالياً</Text>
              </View>
            }
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.45)', justifyContent: 'flex-end' },
  sheet: { maxHeight: '82%', borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 10 },
  handleBar: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  headerRow: { alignItems: 'center', gap: 12, marginBottom: 12 },
  headerIconBox: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  sheetTitle: { fontSize: 15.5, fontWeight: '800' },
  sheetSub: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  tabsRow: { borderRadius: 12, padding: 3, gap: 4, marginBottom: 12 },
  tabPill: { flex: 1, paddingVertical: 7, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  tabPillText: { fontSize: 12.5, fontWeight: '800' },
  listContent: { gap: 8, paddingBottom: 8 },
  rowCard: { borderRadius: 14, borderWidth: 1, padding: 11, gap: 8 },
  rowTop: { alignItems: 'center', gap: 10 },
  rankCircle: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rankNum: { fontSize: 12.5, fontWeight: '900' },
  driverName: { fontSize: 13.5, fontWeight: '800' },
  driverMeta: { fontSize: 11, fontWeight: '600', marginTop: 1 },
  valuePill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  valueText: { fontSize: 12.5, fontWeight: '900' },
  riyalIcon: { width: 12, height: 12 },
  barTrack: { height: 4, borderRadius: 2, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 2 },
  emptyBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, gap: 8 },
  emptyText: { fontSize: 13, fontWeight: '600' },
});
