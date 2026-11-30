import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  DeviceEventEmitter,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ThemeColors, WorkSession } from '../../../../types/delegate';
import { DelegateWithStatus } from '../../services/supervisorApi';
import { apiRequest } from '../../../../services/api';
import {
  SupervisorSearchModal,
  ActiveSearchChip,
} from '../../components/SupervisorSearchModal';
import { OrdersDatePickerModal } from '../orders-review/OrdersReviewModals';
import { EmptyStateView } from '../../../../components/common/EmptyStateView';
import {
  AbsenceStatusCode,
  AbsenceStatusModal,
  EmployeeWorkStatus,
} from '../../components/AbsenceStatusModal';
import {
  AbsenceDriverCard,
  ExcludedDriversSection,
} from '../../components/AbsenceDriverCard';
import {
  computePrecedingTueToSunOrders,
  MONDAY_DAY_OFF_TARGET,
  parseDateKey,
  toLocalDateKey,
} from '../../../../utils/attendanceCalendarHelper';
import { matchesArabicSearch } from '../../../../utils/arabicSearch';

interface AbsencesScreenProps {
  delegates: DelegateWithStatus[];
  branchSessions: WorkSession[];
  branchId?: string;
  colors: ThemeColors;
  isDarkMode: boolean;
  isRTL: boolean;
  onRefresh?: () => void;
  onScroll?: (event: any) => void;
}

type DatePreset = 'today' | 'yesterday' | 'twoDaysAgo';

interface AttendanceRow {
  employee_id: string;
  status: string;
  note?: string;
}

export const AbsencesScreen: React.FC<AbsencesScreenProps> = React.memo(({
  delegates,
  branchSessions,
  branchId,
  colors,
  isDarkMode,
  isRTL,
  onRefresh,
  onScroll,
}) => {
  const [datePreset, setDatePreset] = useState<DatePreset>('today');
  const [customDate, setCustomDate] = useState<string | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  useEffect(() => {
    const subSearch = DeviceEventEmitter.addListener('AAMS_OPEN_SUPERVISOR_SEARCH', (tab: string) => {
      if (tab === 'absences') setSearchModalOpen(true);
    });
    const subCal = DeviceEventEmitter.addListener('AAMS_OPEN_ABSENCES_CALENDAR', () => {
      setCalendarOpen(true);
    });
    return () => {
      subSearch.remove();
      subCal.remove();
    };
  }, []);
  const [attendanceMap, setAttendanceMap] = useState<Record<string, AttendanceRow>>({});
  const [workStatusMap, setWorkStatusMap] = useState<Record<string, EmployeeWorkStatus>>({});
  const [statusModalTarget, setStatusModalTarget] = useState<DelegateWithStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [bulkSaving, setBulkSaving] = useState(false);

  const selectedDateKey = useMemo(() => {
    if (customDate) return customDate;
    const now = new Date();
    const offset = datePreset === 'today' ? 0 : datePreset === 'yesterday' ? 1 : 2;
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset, 12, 0, 0, 0);
    return toLocalDateKey(d);
  }, [datePreset, customDate]);

  const isSelectedMonday = useMemo(() => parseDateKey(selectedDateKey).getDay() === 1, [selectedDateKey]);

  const loadAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ date: selectedDateKey });
      if (branchId) qs.append('branch_id', branchId);
      const res: any = await apiRequest(`/attendance?${qs.toString()}`, { timeoutMs: 8000 });
      const rows: any[] = Array.isArray(res?.data) ? res.data : [];
      const map: Record<string, AttendanceRow> = {};
      rows.forEach((r) => {
        const empId = String(r?.employee_id || r?.id || '');
        if (empId) {
          map[empId] = {
            employee_id: empId,
            status: String(r?.status || '').toLowerCase(),
            note: r?.note || '',
          };
        }
      });
      setAttendanceMap(map);
    } catch {
      // keep existing map on transient error
    } finally {
      setLoading(false);
    }
  }, [selectedDateKey, branchId]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  // Identify employees who worked on selectedDateKey
  const workedIdsOnDate = useMemo(() => {
    const set = new Set<string>();
    for (const s of branchSessions || []) {
      if (!s || s.status === 'CANCELLED' || !s.start_time || !s.employee_id) continue;
      const d = new Date(s.start_time);
      if (!Number.isNaN(d.getTime()) && toLocalDateKey(d) === selectedDateKey) {
        set.add(String(s.employee_id));
      }
    }
    if (datePreset === 'today') {
      for (const d of delegates || []) {
        if (d.is_working || d.active_session_id) {
          set.add(String(d.id));
        }
      }
    }
    return set;
  }, [branchSessions, delegates, selectedDateKey, datePreset]);

  const getEffectiveWorkStatus = useCallback(
    (d: DelegateWithStatus): EmployeeWorkStatus => {
      const local = workStatusMap[String(d.id)];
      if (local) return local;
      const raw = String(d.work_status || 'ACTIVE').toUpperCase();
      if (raw === 'SICK_LEAVE' || raw === 'DOC_ISSUE') return raw;
      return 'ACTIVE';
    },
    [workStatusMap]
  );

  // Separate drivers excluded from active force (Sick Leave / Doc Issue)
  const excludedDrivers = useMemo(() => {
    return (delegates || [])
      .filter((d) => {
        const role = String(d.job_role || '').toUpperCase();
        if (role && role !== 'DRIVER' && role !== 'COURIER' && role !== 'DELEGATE') return false;
        const ws = getEffectiveWorkStatus(d);
        if (ws !== 'SICK_LEAVE' && ws !== 'DOC_ISSUE') return false;
        if (search.trim() && !matchesArabicSearch(search, d.name, d.key_number, d.phone)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => Number(a.key_number || 9999) - Number(b.key_number || 9999));
  }, [delegates, search, getEffectiveWorkStatus]);

  // Automatically filter all active-force drivers who did NOT go out on selectedDateKey
  const nonWorkingList = useMemo(() => {
    return (delegates || [])
      .filter((d) => {
        const role = String(d.job_role || '').toUpperCase();
        if (role && role !== 'DRIVER' && role !== 'COURIER' && role !== 'DELEGATE') return false;
        if (getEffectiveWorkStatus(d) !== 'ACTIVE') return false;
        if (workedIdsOnDate.has(String(d.id))) return false;
        if (search.trim() && !matchesArabicSearch(search, d.name, d.key_number, d.phone)) {
          return false;
        }
        return true;
      })
      .map((d) => {
        const weeklyOrders = isSelectedMonday
          ? computePrecedingTueToSunOrders(selectedDateKey, branchSessions, String(d.id))
          : 0;
        const isMondayDayOff = isSelectedMonday && weeklyOrders >= MONDAY_DAY_OFF_TARGET;
        const rec = attendanceMap[String(d.id)];
        const statusCode = String(rec?.status || '').toLowerCase();
        const isMarked = Boolean(statusCode && statusCode !== 'present');
        return {
          delegate: d,
          weeklyOrders,
          isMondayDayOff,
          statusCode,
          isMarkedAbsent: isMarked,
        };
      })
      .sort((a, b) => {
        if (a.isMondayDayOff !== b.isMondayDayOff) return a.isMondayDayOff ? 1 : -1;
        return Number(a.delegate.key_number || 9999) - Number(b.delegate.key_number || 9999);
      });
  }, [delegates, workedIdsOnDate, search, isSelectedMonday, selectedDateKey, branchSessions, attendanceMap, getEffectiveWorkStatus]);

  const absentCandidatesCount = nonWorkingList.filter((x) => !x.isMondayDayOff).length;
  const markedAbsentCount = nonWorkingList.filter((x) => x.isMarkedAbsent).length;

  const setAttendanceStatus = async (empId: string, nextStatus: AbsenceStatusCode, noteText: string) => {
    if (savingId || bulkSaving) return;
    setSavingId(empId);
    try {
      await apiRequest(`/attendance/${empId}`, {
        method: 'POST',
        body: JSON.stringify({
          date: selectedDateKey,
          status: nextStatus,
          note: nextStatus === 'present' ? '' : noteText,
        }),
        timeoutMs: 8000,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setAttendanceMap((prev) => ({
        ...prev,
        [empId]: { employee_id: empId, status: nextStatus, note: noteText },
      }));
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    } finally {
      setSavingId(null);
    }
  };

  const handleChangeWorkStatus = async (empId: string, nextWorkStatus: EmployeeWorkStatus) => {
    if (savingId || bulkSaving) return;
    setSavingId(empId);
    setStatusModalTarget(null);
    try {
      await apiRequest(`/employees/${empId}/work-status`, {
        method: 'PATCH',
        body: JSON.stringify({ work_status: nextWorkStatus }),
        timeoutMs: 8000,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setWorkStatusMap((prev) => ({ ...prev, [empId]: nextWorkStatus }));
      onRefresh?.();
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    } finally {
      setSavingId(null);
    }
  };

  const handleMarkAllAbsent = async () => {
    const targets = nonWorkingList.filter((x) => !x.isMondayDayOff && !x.isMarkedAbsent);
    if (targets.length === 0 || bulkSaving) return;
    setBulkSaving(true);
    try {
      for (const item of targets) {
        const empId = String(item.delegate.id);
        const noteText = isSelectedMonday
          ? `غياب إثنين (${item.weeklyOrders}/${MONDAY_DAY_OFF_TARGET} طلب)`
          : 'غياب (لم يخرج للعمل)';
        await apiRequest(`/attendance/${empId}`, {
          method: 'POST',
          body: JSON.stringify({ date: selectedDateKey, status: 'absent', note: noteText }),
          timeoutMs: 8000,
        }).catch(() => {});
        setAttendanceMap((prev) => ({
          ...prev,
          [empId]: { employee_id: empId, status: 'absent', note: noteText },
        }));
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } finally {
      setBulkSaving(false);
    }
  };

  const rowDir = isRTL ? 'row-reverse' : 'row';

  return (
    <View style={[styles.container, { backgroundColor: 'transparent' }]}>
      {/* Date Presets + Summary */}
      <View style={[styles.topControls, { borderBottomColor: colors.border, paddingTop: 84 }]}>
        <View style={[styles.presetRow, { flexDirection: rowDir }]}>
          {(
            [
              { key: 'today', label: 'اليوم' },
              { key: 'yesterday', label: 'أمس' },
              { key: 'twoDaysAgo', label: 'قبل أمس' },
            ] as const
          ).map((p) => {
            const active = !customDate && datePreset === p.key;
            return (
              <TouchableOpacity
                key={p.key}
                activeOpacity={0.8}
                onPress={() => {
                  setCustomDate(null);
                  setDatePreset(p.key);
                }}
                style={[
                  styles.presetChip,
                  {
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={[styles.presetText, { color: active ? '#ffffff' : colors.textPrimary }]}>
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <SupervisorSearchModal
          visible={searchModalOpen}
          title="بحث في الغيابات"
          placeholder="بحث بالاسم أو رقم المفتاح..."
          value={search}
          onChangeText={setSearch}
          onClose={() => setSearchModalOpen(false)}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
        />

        <OrdersDatePickerModal
          visible={calendarOpen}
          selectedDate={customDate || selectedDateKey}
          colors={colors}
          isDarkMode={isDarkMode}
          isRTL={isRTL}
          onSelectDate={(dateStr) => {
            setCustomDate(dateStr);
            setCalendarOpen(false);
          }}
          onClose={() => setCalendarOpen(false)}
        />

        <View style={[styles.summaryRow, { flexDirection: rowDir }]}>
          <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
            {selectedDateKey} • لم يخرجوا: {absentCandidatesCount} • مسجّل غياب: {markedAbsentCount}
          </Text>
          {absentCandidatesCount > markedAbsentCount && (
            <TouchableOpacity
              activeOpacity={0.82}
              disabled={bulkSaving}
              onPress={handleMarkAllAbsent}
              style={[styles.bulkBtn, { opacity: bulkSaving ? 0.6 : 1 }]}
            >
              {bulkSaving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.bulkBtnText}>تسجيل غياب للكل</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        data={nonWorkingList}
        keyExtractor={(item) => String(item.delegate.id)}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => {
              loadAttendance();
              onRefresh?.();
            }}
            colors={[colors.primary]}
            tintColor={colors.primary}
            progressViewOffset={76}
          />
        }
        ListEmptyComponent={
          <EmptyStateView
            title="لا يوجد غيابات في هذا اليوم"
            subtitle={`جميع المناديب خرجوا للعمل في ${selectedDateKey}`}
            colors={colors}
          />
        }
        renderItem={({ item }) => {
          const { delegate, weeklyOrders, isMondayDayOff, statusCode, isMarkedAbsent } = item;
          const empId = String(delegate.id);
          const noteText = isSelectedMonday
            ? `غياب إثنين (${weeklyOrders}/${MONDAY_DAY_OFF_TARGET} طلب)`
            : 'غياب بدون عذر';

          return (
            <AbsenceDriverCard
              delegate={delegate}
              weeklyOrders={weeklyOrders}
              isMondayDayOff={isMondayDayOff}
              isSelectedMonday={isSelectedMonday}
              statusCode={statusCode}
              isSaving={savingId === empId}
              colors={colors}
              isDarkMode={isDarkMode}
              isRTL={isRTL}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setStatusModalTarget(delegate);
              }}
              onLongPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                setStatusModalTarget(delegate);
              }}
            />
          );
        }}
        ListFooterComponent={
          <ExcludedDriversSection
            drivers={excludedDrivers}
            getWorkStatus={getEffectiveWorkStatus}
            colors={colors}
            isRTL={isRTL}
            onPressDriver={(d) => setStatusModalTarget(d)}
          />
        }
      />
      <AbsenceStatusModal
        visible={Boolean(statusModalTarget)}
        employeeName={statusModalTarget?.name || ''}
        currentStatus={statusModalTarget ? attendanceMap[String(statusModalTarget.id)]?.status : undefined}
        currentWorkStatus={statusModalTarget ? getEffectiveWorkStatus(statusModalTarget) : 'ACTIVE'}
        dateKey={selectedDateKey}
        colors={colors}
        isDarkMode={isDarkMode}
        isRTL={isRTL}
        onSelectStatus={(code, note) => {
          if (!statusModalTarget) return;
          const id = String(statusModalTarget.id);
          setStatusModalTarget(null);
          setAttendanceStatus(id, code, note);
        }}
        onChangeWorkStatus={(ws) => {
          if (!statusModalTarget) return;
          handleChangeWorkStatus(String(statusModalTarget.id), ws);
        }}
        onClose={() => setStatusModalTarget(null)}
      />
      <ActiveSearchChip
        query={search}
        onClear={() => setSearch('')}
        onPress={() => setSearchModalOpen(true)}
        colors={colors}
        isRTL={isRTL}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: { flex: 1 },
  topControls: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 10, borderBottomWidth: 1, gap: 10 },
  presetRow: { gap: 8 },
  presetChip: { flex: 1, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  presetText: { fontSize: 13, fontWeight: '800' },
  searchBox: { height: 42, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, alignItems: 'center', gap: 8 },
  searchInput: { flex: 1, fontSize: 13.5, fontWeight: '600' },
  summaryRow: { alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  summaryText: { fontSize: 12, fontWeight: '700', flex: 1 },
  bulkBtn: { backgroundColor: '#dc2626', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 10 },
  bulkBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  listContent: { padding: 16, paddingBottom: 15, gap: 10 },
  emptyBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 56, gap: 8 },
  emptyTitle: { fontSize: 15.5, fontWeight: '800' },
  emptySub: { fontSize: 12.5, fontWeight: '600' },
});
