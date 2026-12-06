import { useCallback, useEffect, useMemo, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import * as Haptics from 'expo-haptics';
import { WorkSession } from '../../../../types/delegate';
import { DelegateWithStatus } from '../../services/supervisorApi';
import { apiRequest } from '../../../../services/api';
import {
  AbsenceStatusCode,
  EmployeeWorkStatus,
} from '../../components/AbsenceStatusModal';
import {
  computePrecedingTueToSunOrders,
  MONDAY_DAY_OFF_TARGET,
  parseDateKey,
  toLocalDateKey,
} from '../../../../utils/attendanceCalendarHelper';
import { matchesArabicSearch } from '../../../../utils/arabicSearch';

export type DatePreset = 'today' | 'yesterday' | 'twoDaysAgo';

export interface AttendanceRow {
  employee_id: string;
  status: string;
  note?: string;
}

export interface NonWorkingDriverItem {
  delegate: DelegateWithStatus;
  weeklyOrders: number;
  isMondayDayOff: boolean;
  statusCode: string;
  isMarkedAbsent: boolean;
}

interface UseAbsencesDataParams {
  delegates: DelegateWithStatus[];
  branchSessions: WorkSession[];
  branchId?: string;
  onRefresh?: () => void;
}

export function useAbsencesData({
  delegates,
  branchSessions,
  branchId,
  onRefresh,
}: UseAbsencesDataParams) {
  const [datePreset, setDatePreset] = useState<DatePreset>('today');
  const [customDate, setCustomDate] = useState<string | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  const [attendanceMap, setAttendanceMap] = useState<Record<string, AttendanceRow>>({});
  const [workStatusMap, setWorkStatusMap] = useState<Record<string, EmployeeWorkStatus>>({});
  const [statusModalTarget, setStatusModalTarget] = useState<DelegateWithStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [bulkSaving, setBulkSaving] = useState(false);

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
  const nonWorkingList: NonWorkingDriverItem[] = useMemo(() => {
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

  return {
    datePreset,
    setDatePreset,
    customDate,
    setCustomDate,
    calendarOpen,
    setCalendarOpen,
    search,
    setSearch,
    searchModalOpen,
    setSearchModalOpen,
    attendanceMap,
    statusModalTarget,
    setStatusModalTarget,
    loading,
    savingId,
    bulkSaving,
    selectedDateKey,
    isSelectedMonday,
    loadAttendance,
    getEffectiveWorkStatus,
    excludedDrivers,
    nonWorkingList,
    absentCandidatesCount,
    markedAbsentCount,
    setAttendanceStatus,
    handleChangeWorkStatus,
    handleMarkAllAbsent,
  };
}
