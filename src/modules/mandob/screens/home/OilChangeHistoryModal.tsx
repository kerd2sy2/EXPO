import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmployeeProfile, Language, ThemeColors } from '../../../../types/delegate';
import { apiRequest } from '../../../../services/api/apiClientCore';
import { OilStatusSnapshot } from './oilStatusCache';

interface OilHistoryEvent {
  id: string;
  type: 'oil_change' | 'shift';
  timestamp: string;
  end_time?: string;
  odometer_km?: number;
  start_km?: number;
  end_km?: number;
  distance?: number;
  cycle_km?: number;
  status?: string;
}

interface OilHistoryResponse {
  events: OilHistoryEvent[];
}

interface OilChangeHistoryModalProps {
  visible: boolean;
  onClose: () => void;
  employee: EmployeeProfile;
  bike: string;
  snapshot: OilStatusSnapshot | null;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  lang?: Language;
}

const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

function formatDateTime(iso?: string, isAr = true): { dateLabel: string; timeLabel: string } {
  if (!iso) return { dateLabel: '—', timeLabel: '' };
  const d = new Date(iso.includes('T') ? iso : iso.replace(' ', 'T'));
  if (isNaN(d.getTime())) return { dateLabel: iso, timeLabel: '' };
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const day = isAr ? AR_DAYS[d.getDay()] : d.toLocaleDateString('en-US', { weekday: 'short' });
  let h = d.getHours();
  const min = String(d.getMinutes()).padStart(2, '0');
  const ampm = isAr ? (h >= 12 ? 'م' : 'ص') : (h >= 12 ? 'PM' : 'AM');
  h = h % 12 || 12;
  return {
    dateLabel: `${day} ${dd}/${mm}/${yyyy}`,
    timeLabel: `${h}:${min} ${ampm}`,
  };
}

function fmtKm(v?: number): string {
  if (typeof v !== 'number' || !isFinite(v)) return '0';
  return Math.round(v).toLocaleString('en-US');
}

export const OilChangeHistoryModal: React.FC<OilChangeHistoryModalProps> = ({
  visible,
  onClose,
  employee,
  bike,
  colors,
  isDarkMode,
  isRTL,
  lang = 'ar',
}) => {
  const insets = useSafeAreaInsets();
  const isAr = lang !== 'en';
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState<OilHistoryResponse | null>(null);

  useEffect(() => {
    if (!visible || !bike) return;
    let active = true;
    setLoading(true);
    setError('');
    const qs = new URLSearchParams();
    if (employee?.id) qs.set('employee_id', employee.id);
    qs.set('motorcycle_number', bike);
    apiRequest(`/work/oil-history?${qs.toString()}`)
      .then((res: OilHistoryResponse) => {
        if (active) setData(res);
      })
      .catch((err: any) => {
        if (active) setError(err?.message || (isAr ? 'تعذر تحميل السجل' : 'Failed to load history'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visible, employee?.id, bike, isAr]);

  const events = data?.events || [];
  const sheetBg = isDarkMode ? '#121212' : '#FFFFFF';
  const bubbleBg = isDarkMode ? 'rgba(255,255,255,0.04)' : '#f8fafc';
  const oilBubbleBg = isDarkMode ? 'rgba(16,185,129,0.1)' : '#ecfdf5';
  const oilBubbleBorder = isDarkMode ? 'rgba(16,185,129,0.28)' : '#a7f3d0';
  const lineBg = isDarkMode ? 'rgba(255,255,255,0.12)' : '#e2e8f0';
  const rowDir = isRTL ? 'row-reverse' : 'row';
  const alignTxt = isRTL ? 'right' : 'left';

  const renderStep = ({ item, index }: { item: OilHistoryEvent; index: number }) => {
    const isLast = index === events.length - 1;
    const startDt = formatDateTime(item.timestamp, isAr);
    const endDt = item.end_time ? formatDateTime(item.end_time, isAr) : null;
    const isOil = item.type === 'oil_change';
    const isActiveShift = !isOil && item.status === 'ACTIVE';

    const dotColor = isOil ? (isDarkMode ? '#34d399' : '#16a34a') : '#E15200';
    const dotBg = isOil
      ? isDarkMode ? 'rgba(16,185,129,0.2)' : '#dcfce7'
      : isDarkMode ? 'rgba(255,141,76,0.2)' : '#ffedd5';

    return (
      <View style={[styles.timelineRow, { flexDirection: rowDir }]}>
        <View style={styles.timelineRail}>
          <View style={[styles.dotCircle, { backgroundColor: dotBg }]}>
            {isOil ? (
              <MaterialCommunityIcons name="oil" size={15} color={isDarkMode ? '#f5f5f5' : '#212121'} />
            ) : (
              <Ionicons name="speedometer-outline" size={14} color={isDarkMode ? '#f5f5f5' : '#212121'} />
            )}
          </View>
          {!isLast && <View style={[styles.timelineLine, { backgroundColor: lineBg }]} />}
        </View>

        <View style={[styles.timelineBody, { paddingBottom: isLast ? 6 : 18 }]}>
          <View style={[styles.titleRow, { flexDirection: rowDir }]}>
            <Text style={[styles.stepTitle, { color: isOil ? dotColor : colors.textPrimary, textAlign: alignTxt }]}>
              {isOil
                ? (isAr ? 'تم تغيير الزيت' : 'Oil Changed')
                : isActiveShift
                  ? (isAr ? 'شفت جاري الآن' : 'Active Shift')
                  : (isAr ? `قطع ${fmtKm(item.distance)} كم` : `Driven ${fmtKm(item.distance)} km`)}
            </Text>
          </View>

          <View style={[styles.metaRow, { flexDirection: rowDir }]}>
            <Ionicons name="time-outline" size={12} color={colors.textSecondary} />
            <Text style={[styles.metaText, { color: colors.textSecondary, textAlign: alignTxt }]}>
              {startDt.dateLabel} • {startDt.timeLabel}
              {endDt ? ` ← ${endDt.timeLabel}` : ''}
            </Text>
          </View>

          {isOil ? (
            (item.odometer_km && item.odometer_km > 0) || (item.cycle_km && item.cycle_km > 0) ? (
              <View style={[styles.kmBox, { backgroundColor: oilBubbleBg, borderColor: oilBubbleBorder, flexDirection: rowDir }]}>
                {item.odometer_km && item.odometer_km > 0 ? (
                  <View style={styles.kmCol}>
                    <Text style={[styles.kmLabel, { color: colors.textSecondary }]}>
                      {isAr ? 'العداد وقت الغيار' : 'Odometer'}
                    </Text>
                    <Text style={[styles.kmValue, { color: dotColor }]}>
                      {fmtKm(item.odometer_km)} {isAr ? 'كم' : 'km'}
                    </Text>
                  </View>
                ) : null}
                {item.cycle_km && item.cycle_km > 0 ? (
                  <View style={styles.kmCol}>
                    <Text style={[styles.kmLabel, { color: colors.textSecondary }]}>
                      {isAr ? 'قطع قبل الغيار' : 'Driven'}
                    </Text>
                    <Text style={[styles.kmValue, { color: colors.textPrimary }]}>
                      {fmtKm(item.cycle_km)} {isAr ? 'كم' : 'km'}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null
          ) : (
            <View style={[styles.kmBox, { backgroundColor: bubbleBg, borderColor: colors.border, flexDirection: rowDir }]}>
              <View style={styles.kmCol}>
                <Text style={[styles.kmLabel, { color: colors.textSecondary }]}>
                  {isAr ? 'عداد البداية' : 'Start'}
                </Text>
                <Text style={[styles.kmValue, { color: colors.textPrimary }]}>{fmtKm(item.start_km)}</Text>
              </View>
              <Ionicons name={isRTL ? 'arrow-back' : 'arrow-forward'} size={14} color={colors.textSecondary} />
              <View style={styles.kmCol}>
                <Text style={[styles.kmLabel, { color: colors.textSecondary }]}>
                  {isAr ? 'عداد النهاية' : 'End'}
                </Text>
                <Text style={[styles.kmValue, { color: colors.textPrimary }]}>
                  {item.end_km && item.end_km > 0 ? fmtKm(item.end_km) : '—'}
                </Text>
              </View>
              <View style={styles.kmCol}>
                <Text style={[styles.kmLabel, { color: colors.textSecondary }]}>
                  {isAr ? 'المسافة' : 'Distance'}
                </Text>
                <Text style={[styles.kmValue, { color: dotColor }]}>
                  {fmtKm(item.distance)} {isAr ? 'كم' : 'km'}
                </Text>
              </View>
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: sheetBg,
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
        >
          <Pressable onPress={onClose} style={styles.handleWrap}>
            <View style={[styles.handleBar, { backgroundColor: colors.border }]} />
          </Pressable>

          <View style={[styles.headerBlock, { alignItems: isRTL ? 'flex-end' : 'flex-start' }]}>
            <Text style={[styles.title, { color: colors.textPrimary, textAlign: alignTxt }]}>
              {isAr ? 'سجل الزيت والمسافات' : 'Oil & Distance Log'}
            </Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          {loading && !data ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color="#E15200" />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                {isAr ? 'جاري التحميل...' : 'Loading...'}
              </Text>
            </View>
          ) : error && !data ? (
            <View style={styles.centerBox}>
              <Ionicons name="alert-circle-outline" size={34} color="#ef4444" />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{error}</Text>
            </View>
          ) : (
            <FlatList
              data={events}
              keyExtractor={(item) => item.id}
              renderItem={renderStep}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View style={styles.centerBox}>
                  <MaterialCommunityIcons name="oil" size={36} color={colors.textSecondary} />
                  <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                    {isAr ? 'لا توجد عمليات مسجلة حتى الآن' : 'No records yet'}
                  </Text>
                </View>
              }
            />
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    height: '82%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1,
    paddingHorizontal: 18,
  },
  handleWrap: { alignItems: 'center', paddingVertical: 10 },
  handleBar: { width: 42, height: 4.5, borderRadius: 3 },
  headerBlock: { marginBottom: 10 },
  title: { fontSize: 17, fontWeight: '800' },
  divider: { height: 1, marginBottom: 14, opacity: 0.7 },
  listContent: { paddingBottom: 24 },
  timelineRow: { alignItems: 'stretch', gap: 12 },
  timelineRail: { width: 30, alignItems: 'center' },
  dotCircle: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  timelineLine: { width: 2, flex: 1, marginVertical: 4, borderRadius: 1 },
  timelineBody: { flex: 1, gap: 5 },
  titleRow: { alignItems: 'center', justifyContent: 'space-between' },
  stepTitle: { fontSize: 14, fontWeight: '800' },
  metaRow: { alignItems: 'center', gap: 5 },
  metaText: { fontSize: 11.5, fontWeight: '600' },
  kmBox: {
    marginTop: 4,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  kmCol: { alignItems: 'center' },
  kmLabel: { fontSize: 10.5, fontWeight: '600' },
  kmValue: { fontSize: 13.5, fontWeight: '800', marginTop: 2 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 40 },
  emptyText: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
});
