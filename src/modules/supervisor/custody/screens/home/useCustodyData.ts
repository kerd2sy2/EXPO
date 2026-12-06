import { useState, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { custodyService, CustodyDayData, CustodyLogItem } from '@shared/services/custodyApi';
import { memoryDaysCache, memoryLogsCache } from '@shared/services/custodyCache';
import {
  fetchBranches,
  BranchItem,
  setActiveBranch,
  getActiveBranchId,
  fetchCurrentUserProfile,
} from '../../../../../services/api';
import {
  getDaysCacheKey,
  getLogsCacheKey,
  extractUserBranchId,
  resolveBranchFallbackName,
} from './helpers';

interface UseCustodyDataParams {
  selectedDate: string;
  dateInitialized: boolean;
  branches: BranchItem[];
  activeBranch: { id: string | null; name: string | null };
  setActiveBranchState: (b: { id: string | null; name: string | null }) => void;
  setShowBranchModal: (v: boolean) => void;
  setMustSelectBranch: (v: boolean) => void;
  onUpdateUser?: (updated: any) => void;
}

export function useCustodyData({
  selectedDate,
  dateInitialized,
  branches,
  activeBranch,
  setActiveBranchState,
  setShowBranchModal,
  setMustSelectBranch,
  onUpdateUser,
}: UseCustodyDataParams) {
  const initialCacheKey = getDaysCacheKey(activeBranch.id || getActiveBranchId());
  const cachedMemDays = memoryDaysCache.get(initialCacheKey);
  const [days, setDays] = useState<CustodyDayData[]>(() => cachedMemDays || []);
  const [dayLogs, setDayLogs] = useState<CustodyLogItem[]>(
    () => memoryLogsCache.get(getLogsCacheKey(activeBranch.id || getActiveBranchId(), selectedDate)) || []
  );
  const [loading, setLoading] = useState<boolean>(() => !(cachedMemDays && cachedMemDays.length > 0));
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [activeStoredLedger, setActiveStoredLedger] = useState<string | null>(null);

  const lastCustodyFetchRef = useRef<number>(0);
  const isCustodyFetchingRef = useRef<boolean>(false);
  const pendingForceFetchRef = useRef<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    custodyService.getLedgerImage(selectedDate).then((img) => {
      if (isMounted) setActiveStoredLedger(img || null);
    }).catch(() => {});
    return () => { isMounted = false; };
  }, [selectedDate]);

  useEffect(() => {
    if (!dateInitialized) return;
    let isMounted = true;
    const restoreFromCache = async () => {
      const bId = activeBranch.id || getActiveBranchId();
      try {
        const [cachedDaysStr, cachedLogsStr] = await Promise.all([
          AsyncStorage.getItem(getDaysCacheKey(bId)),
          AsyncStorage.getItem(getLogsCacheKey(bId, selectedDate)),
        ]);
        if (!isMounted) return;
        if (cachedDaysStr) {
          const parsed = JSON.parse(cachedDaysStr);
          if (Array.isArray(parsed) && parsed.length > 0) {
            memoryDaysCache.set(getDaysCacheKey(bId), parsed);
            setDays(parsed);
            setLoading(false);
          }
        }
        if (cachedLogsStr) {
          const parsedLogs = JSON.parse(cachedLogsStr);
          if (Array.isArray(parsedLogs)) {
            memoryLogsCache.set(getLogsCacheKey(bId, selectedDate), parsedLogs);
            setDayLogs(parsedLogs);
          }
        }
        const cachedLedger = await custodyService.getLedgerImage(selectedDate);
        if (isMounted) {
          setActiveStoredLedger(cachedLedger || null);
          if (cachedLedger) {
            setDays((prev) => prev.map((d) => (d.date === selectedDate ? { ...d, ledger_image_url: cachedLedger } : d)));
          }
        }
      } catch (_) {}
    };
    restoreFromCache();
    return () => { isMounted = false; };
  }, [selectedDate, dateInitialized, activeBranch.id]);

  const loadCustodyData = useCallback(
    async (silent = false, targetBranchId?: string, force = false) => {
      const now = Date.now();
      if (!force && now - lastCustodyFetchRef.current < 15000 && days.length > 0) {
        if (!silent) setLoading(false);
        setRefreshing(false);
        return;
      }
      if (isCustodyFetchingRef.current) {
        if (force) pendingForceFetchRef.current = true;
        return;
      }
      isCustodyFetchingRef.current = true;
      lastCustodyFetchRef.current = now;
      if (!silent && days.length === 0) setLoading(true);

      const bId = targetBranchId || activeBranch.id || getActiveBranchId() || undefined;
      try {
        const [daysData, logsData, savedOrderStr, fetchedLedgerImg] = await Promise.all([
          custodyService.getDays(bId),
          custodyService.getLogs(selectedDate, bId),
          AsyncStorage.getItem(`@custody_expenses_order_${selectedDate}`).catch(() => null),
          custodyService.getLedgerImage(selectedDate).catch(() => null),
        ]);
        let finalDaysData = daysData;
        if (Array.isArray(daysData)) {
          try {
            if (savedOrderStr) {
              const ids: string[] = JSON.parse(savedOrderStr);
              if (Array.isArray(ids) && ids.length > 0) {
                const map = new Map(ids.map((id, idx) => [id, idx]));
                finalDaysData = daysData.map((d) => {
                  if (d.date === selectedDate && Array.isArray(d.expenses)) {
                    const sortedExpenses = [...d.expenses].sort((a, b) => {
                      const aIdx = map.has(a.id) ? map.get(a.id)! : 9999;
                      const bIdx = map.has(b.id) ? map.get(b.id)! : 9999;
                      return aIdx - bIdx;
                    });
                    return { ...d, expenses: sortedExpenses };
                  }
                  return d;
                });
              }
            }
          } catch (_) {}
          const currentLedgerImg = fetchedLedgerImg || activeStoredLedger;
          if (currentLedgerImg) {
            finalDaysData = finalDaysData.map((d) =>
              d.date === selectedDate ? { ...d, ledger_image_url: currentLedgerImg } : d
            );
            setActiveStoredLedger(currentLedgerImg);
          }
          memoryDaysCache.set(getDaysCacheKey(bId || null), finalDaysData);
          setDays(finalDaysData);
          AsyncStorage.setItem(getDaysCacheKey(bId || null), JSON.stringify(finalDaysData)).catch(() => {});
        }
        const freshLogs = logsData?.data || [];
        memoryLogsCache.set(getLogsCacheKey(bId || null, selectedDate), freshLogs);
        setDayLogs(freshLogs);
        AsyncStorage.setItem(getLogsCacheKey(bId || null, selectedDate), JSON.stringify(freshLogs)).catch(() => {});
      } catch (err: any) {
        const msg = String(err?.message || '');
        if (err?.status === 403 || msg.includes('غير مصرح') || msg.includes('الصلاحية')) {
          setDays([]);
          setDayLogs([]);
          AsyncStorage.multiRemove([getDaysCacheKey(bId || null), getLogsCacheKey(bId || null, selectedDate)]).catch(() => {});
        } else console.error('Error fetching custody data:', err);
      } finally {
        isCustodyFetchingRef.current = false;
        setLoading(false);
        setRefreshing(false);
        if (pendingForceFetchRef.current) {
          pendingForceFetchRef.current = false;
          void loadCustodyData(true, targetBranchId, true);
        }
      }
    },
    [selectedDate, days.length, activeBranch.id, activeStoredLedger]
  );

  useEffect(() => {
    if (!dateInitialized) return;
    loadCustodyData(days.length > 0);
  }, [selectedDate, dateInitialized, activeBranch.id]);

  const syncUserProfileBackground = useCallback(() => {
    fetchCurrentUserProfile().then((fresh) => { if (fresh && onUpdateUser) onUpdateUser(fresh); }).catch(() => {});
  }, [onUpdateUser]);

  const handleSelectBranch = useCallback(
    async (branch: BranchItem) => {
      setShowBranchModal(false);
      setMustSelectBranch(false);
      await setActiveBranch(branch.id, branch.name);
      setActiveBranchState({ id: branch.id, name: branch.name });
      setDays([]);
      setDayLogs([]);
      try {
        const cachedDaysStr = await AsyncStorage.getItem(getDaysCacheKey(branch.id));
        if (cachedDaysStr) {
          const parsed = JSON.parse(cachedDaysStr);
          if (Array.isArray(parsed) && parsed.length > 0) setDays(parsed);
        }
      } catch (_) {}
      loadCustodyData(false, branch.id, true);
    },
    [loadCustodyData, setShowBranchModal, setMustSelectBranch, setActiveBranchState]
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const freshUser = await fetchCurrentUserProfile();
      if (freshUser) {
        if (onUpdateUser) onUpdateUser(freshUser);
        const userBranchId = extractUserBranchId(freshUser);
        if (userBranchId) {
          const fetchedBranches = branches.length > 0 ? branches : await fetchBranches();
          const matchingBranch = fetchedBranches.find((b) => b.id === userBranchId);
          const bName =
            matchingBranch?.name ||
            resolveBranchFallbackName(userBranchId, freshUser.branch_name) ||
            'الفرع الأول';
          await setActiveBranch(userBranchId, bName);
          setActiveBranchState({ id: userBranchId, name: bName });
          setMustSelectBranch(false);
          setShowBranchModal(false);
          await loadCustodyData(true, userBranchId, true);
          return;
        }
      }
      await loadCustodyData(true, undefined, true);
    } catch (err) {
      console.warn('onRefresh error:', err);
    } finally {
      setRefreshing(false);
    }
  }, [onUpdateUser, branches, loadCustodyData, setActiveBranchState, setMustSelectBranch, setShowBranchModal]);

  return {
    days, setDays, dayLogs, loading, refreshing,
    activeStoredLedger, setActiveStoredLedger,
    loadCustodyData, syncUserProfileBackground, handleSelectBranch, onRefresh,
  };
}
