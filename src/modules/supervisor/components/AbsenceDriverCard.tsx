import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ThemeColors } from '../../../types/delegate';
import { DelegateWithStatus } from '../services/supervisorApi';
import { EmployeeWorkStatus, getAbsenceStatusMeta } from './AbsenceStatusModal';
import { MONDAY_DAY_OFF_TARGET } from '../../../utils/attendanceCalendarHelper';

interface AbsenceDriverCardProps {
  delegate: DelegateWithStatus;
  weeklyOrders: number;
  isMondayDayOff: boolean;
  isSelectedMonday: boolean;
  statusCode: string;
  isSaving: boolean;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onPress: () => void;
  onLongPress: () => void;
}

export const AbsenceDriverCard: React.FC<AbsenceDriverCardProps> = React.memo(({
  delegate,
  weeklyOrders,
  isMondayDayOff,
  statusCode,
  isSaving,
  colors,
  isDarkMode,
  isRTL,
  onPress,
  onLongPress,
}) => {
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const meta = getAbsenceStatusMeta(statusCode);
  const resolvedMetaColor = meta ? (meta.color === '#212121' && isDarkMode ? '#f5f5f5' : meta.color) : '#ef4444';
  const resolvedPillText = meta ? (meta.color === '#212121' && isDarkMode ? '#121212' : '#ffffff') : '#ef4444';

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      disabled={isMondayDayOff || isSaving}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={260}
      style={[
        styles.empCard,
        {
          flexDirection: rowDir,
          backgroundColor: colors.card,
          borderColor: isMondayDayOff ? '#86efac' : meta ? resolvedMetaColor : colors.border,
        },
      ]}
    >
      <View style={[styles.keyBadge, { backgroundColor: colors.primaryLight }]}>
        <Text style={[styles.keyText, { color: colors.textPrimary }]}>
          {delegate.key_number || '—'}
        </Text>
      </View>

      <View style={[styles.empInfo, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
        <Text style={[styles.empName, { color: colors.textPrimary }]} numberOfLines={1}>
          {delegate.name}
        </Text>
        <Text style={[styles.empSub, { color: colors.textSecondary }]} numberOfLines={1}>
          {isMondayDayOff
            ? `إجازة إثنين مستحقة (${weeklyOrders}/${MONDAY_DAY_OFF_TARGET} طلب)`
            : meta
              ? `${meta.label} • اضغط للتغيير`
              : 'اضغط لاختيار الحالة أو العذر'}
        </Text>
      </View>

      {isMondayDayOff ? (
        <View style={[styles.statusChip, { backgroundColor: '#dcfce7' }]}>
          <Text style={[styles.statusChipText, { color: '#15803d' }]}>بدون شفت</Text>
        </View>
      ) : isSaving ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : (
        <View
          style={[
            styles.actionPill,
            { backgroundColor: meta ? resolvedMetaColor : 'rgba(239, 68, 68, 0.12)' },
          ]}
        >
          <Text style={[styles.actionPillText, { color: resolvedPillText }]}>
            {meta ? meta.shortLabel : 'تحديد الحالة'}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
});

interface ExcludedDriversSectionProps {
  drivers: DelegateWithStatus[];
  getWorkStatus: (d: DelegateWithStatus) => EmployeeWorkStatus;
  colors: ThemeColors;
  isRTL: boolean;
  onPressDriver: (d: DelegateWithStatus) => void;
}

export const ExcludedDriversSection: React.FC<ExcludedDriversSectionProps> = React.memo(({
  drivers,
  getWorkStatus,
  colors,
  isRTL,
  onPressDriver,
}) => {
  if (drivers.length === 0) return null;
  const rowDir = isRTL ? 'row-reverse' : 'row';

  return (
    <View style={styles.excludedWrap}>
      <Text
        style={[
          styles.excludedHeader,
          { color: colors.textSecondary, textAlign: isRTL ? 'right' : 'left' },
        ]}
      >
        خارج القوة الأساسية ({drivers.length}) — اضغط للإرجاع
      </Text>
      {drivers.map((d) => {
        const isSick = getWorkStatus(d) === 'SICK_LEAVE';
        const badgeColor = isSick ? '#0284c7' : '#7c3aed';
        return (
          <TouchableOpacity
            key={String(d.id)}
            activeOpacity={0.8}
            onPress={() => onPressDriver(d)}
            style={[
              styles.empCard,
              { flexDirection: rowDir, backgroundColor: colors.card, borderColor: badgeColor, opacity: 0.92 },
            ]}
          >
            <View
              style={[
                styles.keyBadge,
                { backgroundColor: isSick ? 'rgba(2,132,199,0.14)' : 'rgba(124,58,237,0.14)' },
              ]}
            >
              <Text style={[styles.keyText, { color: badgeColor }]}>{d.key_number || '—'}</Text>
            </View>
            <View style={[styles.empInfo, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
              <Text style={[styles.empName, { color: colors.textPrimary }]} numberOfLines={1}>
                {d.name}
              </Text>
              <Text style={[styles.empSub, { color: badgeColor }]} numberOfLines={1}>
                {isSick
                  ? 'إجازة مرضية (مستبعد من القوة الأساسية)'
                  : 'مشكلة إقامة/رخصة (مستبعد من القوة الأساسية)'}
              </Text>
            </View>
            <View style={[styles.actionPill, { backgroundColor: badgeColor }]}>
              <Text style={[styles.actionPillText, { color: '#ffffff' }]}>
                {isSick ? 'مرضي' : 'وثائق'}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  empCard: { borderRadius: 16, borderWidth: 1, padding: 12, alignItems: 'center', gap: 10 },
  keyBadge: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  keyText: { fontSize: 13.5, fontWeight: '900' },
  empInfo: { flex: 1, gap: 3, minWidth: 0 },
  empName: { fontSize: 14, fontWeight: '800' },
  empSub: { fontSize: 11.5, fontWeight: '600' },
  statusChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  statusChipText: { fontSize: 12, fontWeight: '800' },
  actionPill: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 10 },
  actionPillText: { fontSize: 12, fontWeight: '800' },
  excludedWrap: { marginTop: 14, gap: 8 },
  excludedHeader: { fontSize: 12.5, fontWeight: '800', marginBottom: 2 },
});
