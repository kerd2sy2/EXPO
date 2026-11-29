import { useState, useEffect, useRef, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EmployeeProfile, WorkSession } from '../../types/delegate';
import {
  getStoredToken,
  resolveEffectiveBranchId,
  setCurrentBranchId,
} from '../../services/api';
import {
  supervisorApi,
  ServerDashboardStats,
  DelegateWithStatus,
  PendingMaintenanceRequest,
  PendingAdvanceRequest,
} from '../../modules/supervisor/services/supervisorApi';
import {
  operationsApi,
  InventoryItem,
  VehicleItem,
} from '../../services/shift/operations';

const CACHED_VEHICLES_KEY = '@aams_cached_vehicles';
const CACHED_INVENTORY_KEY = '@aams_cached_inventory';
const CACHED_PENDING_SESSIONS_KEY = '@aams_cached_pending_sessions';
const CACHED_PENDING_MAINTENANCE_KEY = '@aams_cached_pending_maintenance';
const CACHED_PENDING_ADVANCES_KEY = '@aams_cached_pending_advances';
const CACHED_BRANCH_DELEGATES_KEY = '@aams_cached_branch_delegates';
const CACHED_BRANCH_SESSIONS_KEY = '@aams_cached_branch_sessions';
const CACHED_DASHBOARD_STATS_KEY = '@aams_cached_dashboard_stats';

interface PendingSupervisorFetch {
  isSilent: boolean;
  branchId?: string;
}

/**
 * Manages supervisor branch data, fleet operations cache, live pending-request polling,
 * and cross-session cache/ref cleanup so stale branch headers or in-flight guards
 * never leave screens empty after login.
 */
export function useSupervisorDataSync(employee: EmployeeProfile | null) {
  const [branchDelegates, setBranchDelegates] = useState<DelegateWithStatus[]>([]);
  const [allBranchEmployees, setAllBranchEmployees] = useState<DelegateWithStatus[]>([]);
  const [workingDelegates, setWorkingDelegates] = useState<DelegateWithStatus[]>([]);
  const [pendingMaintenance, setPendingMaintenance] = useState<PendingMaintenanceRequest[]>([]);
  const [pendingSessions, setPendingSessions] = useState<WorkSession[]>([]);
  const [branchSessions, setBranchSessions] = useState<WorkSession[]>([]);
  const [serverDashboardStats, setServerDashboardStats] = useState<ServerDashboardStats | null>(null);
  const [pendingAdvances, setPendingAdvances] = useState<PendingAdvanceRequest[]>([]);

  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [loadingOperationsData, setLoadingOperationsData] = useState(false);

  const [loadingSupervisorData, setLoadingSupervisorData] = useState(true);
  const [isInitialSupervisorLoading, setIsInitialSupervisorLoading] = useState(true);
  const [loadingApprovalsOnly, setLoadingApprovalsOnly] = useState(false);

  const lastOperationsFetchRef = useRef<number>(0);
  const lastFetchedOpsBranchRef = useRef<string | undefined>(undefined);
  const lastSupervisorFetchRef = useRef<number>(0);
  const lastFetchedBranchRef = useRef<string | undefined>(undefined);
  const isSupervisorFetchingRef = useRef<boolean>(false);
  const hasLoadedSupervisorInitialRef = useRef<boolean>(false);
  const pendingSupervisorRequestRef = useRef<PendingSupervisorFetch | null>(null);

  // Offline fail-safe: only clear initial Dashboard skeleton after 10s if network never responds
  useEffect(() => {
    if (!isInitialSupervisorLoading) return;
    const timer = setTimeout(() => {
      setIsInitialSupervisorLoading(false);
      setLoadingSupervisorData(false);
    }, 10000);
    return () => clearTimeout(timer);
  }, [isInitialSupervisorLoading]);

  // Restore branch-scoped cached operational & pending lists on mount / branch switch
  const activeBranchCacheSuffix = resolveEffectiveBranchId(employee) || 'none';
  useEffect(() => {
    setIsInitialSupervisorLoading(true);
    setVehicles([]); setInventoryItems([]); setBranchDelegates([]); setAllBranchEmployees([]);
    setWorkingDelegates([]); setPendingSessions([]); setBranchSessions([]); setServerDashboardStats(null);
    const s = activeBranchCacheSuffix;
    Promise.allSettled([
      CACHED_VEHICLES_KEY, CACHED_INVENTORY_KEY, CACHED_PENDING_SESSIONS_KEY,
      CACHED_PENDING_MAINTENANCE_KEY, CACHED_PENDING_ADVANCES_KEY, CACHED_BRANCH_DELEGATES_KEY,
      CACHED_BRANCH_SESSIONS_KEY, CACHED_DASHBOARD_STATS_KEY,
    ].map((k) => AsyncStorage.getItem(`${k}_${s}`))).then((results) => {
      const val = (idx: number) =>
        results[idx]?.status === 'fulfilled' ? (results[idx] as PromiseFulfilledResult<string | null>).value : null;

      const safeParseArray = <T,>(raw: string | null): T[] | null => {
        if (!raw) return null;
        try {
          const parsed = JSON.parse(raw);
          return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
        } catch {
          return null;
        }
      };

      let hasCachedDashboard = false;

      const vehs = safeParseArray<VehicleItem>(val(0));
      if (vehs) setVehicles((prev) => (prev.length === 0 ? vehs : prev));

      const inv = safeParseArray<InventoryItem>(val(1));
      if (inv) setInventoryItems((prev) => (prev.length === 0 ? inv : prev));

      const sessions = safeParseArray<WorkSession>(val(2));
      if (sessions) setPendingSessions((prev) => (prev.length === 0 ? sessions : prev));

      const maint = safeParseArray<PendingMaintenanceRequest>(val(3));
      if (maint) setPendingMaintenance((prev) => (prev.length === 0 ? maint : prev));

      const advs = safeParseArray<PendingAdvanceRequest>(val(4));
      if (advs) setPendingAdvances((prev) => (prev.length === 0 ? advs : prev));

      const dels = safeParseArray<DelegateWithStatus>(val(5));
      if (dels) {
        hasCachedDashboard = true;
        setBranchDelegates((prev) => (prev.length === 0 ? dels : prev));
        setAllBranchEmployees((prev) => (prev.length === 0 ? dels : prev));
      }

      const cachedBranchSess = safeParseArray<WorkSession>(val(6));
      if (cachedBranchSess) {
        hasCachedDashboard = true;
        setBranchSessions((prev) => (prev.length === 0 ? cachedBranchSess : prev));
      }

      const rawStats = val(7);
      if (rawStats) {
        try {
          const parsedStats = JSON.parse(rawStats);
          if (parsedStats && typeof parsedStats === 'object') {
            setServerDashboardStats((prev) => prev || parsedStats);
          }
        } catch {}
      }
    });
  }, [activeBranchCacheSuffix]);

  const resolveBranchId = useCallback(
    (explicitBranchId?: string): string | undefined => {
      if (typeof explicitBranchId === 'string' && explicitBranchId.trim()) {
        return explicitBranchId.trim();
      }
      return resolveEffectiveBranchId(employee) || undefined;
    },
    [employee]
  );

  // Instant optimistic update when oil is dispensed
  const handleVehicleDispensedOptimistic = useCallback((vehicleId: string, currentKm: number) => {
    setVehicles((prev) => {
      const nowIso = new Date().toISOString();
      const updated = prev.map((v) =>
        v.id === vehicleId
          ? {
              ...v,
              last_oil_change_km: currentKm,
              last_oil_change_date: nowIso,
              last_oil_change_at: nowIso,
              oil_change_required: false,
            }
          : v
      );
      AsyncStorage.setItem(`${CACHED_VEHICLES_KEY}_${activeBranchCacheSuffix}`, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, [activeBranchCacheSuffix]);

  const fetchOperationsData = useCallback(
    async (isSilentArg: any = false, forceArg: any = false, explicitBranchId?: string) => {
      if (!employee?.id && !getStoredToken() && !explicitBranchId) return;

      const isSilent = typeof isSilentArg === 'boolean' ? isSilentArg : false;
      const force = typeof forceArg === 'boolean' ? forceArg : false;
      const branchId = resolveBranchId(explicitBranchId);
      const branchChanged = branchId !== lastFetchedOpsBranchRef.current;
      const now = Date.now();

      if (!force && !branchChanged && now - lastOperationsFetchRef.current < 4000) {
        return;
      }
      lastOperationsFetchRef.current = now;
      lastFetchedOpsBranchRef.current = branchId;

      if (branchId) {
        setCurrentBranchId(branchId);
      }

      try {
        if (!isSilent) {
          setLoadingOperationsData(true);
        }
        const [invRes, vehRes] = await Promise.allSettled([
          operationsApi.getInventoryItems(),
          operationsApi.getVehicles(branchId),
        ]);

        const bKey = branchId || 'none';
        if (invRes.status === 'fulfilled' && Array.isArray(invRes.value)) {
          setInventoryItems(invRes.value);
          AsyncStorage.setItem(`${CACHED_INVENTORY_KEY}_${bKey}`, JSON.stringify(invRes.value)).catch(() => {});
        }
        if (vehRes.status === 'fulfilled' && Array.isArray(vehRes.value)) {
          const scopedVehs = branchId ? vehRes.value.filter((v) => v.branch_id === branchId) : vehRes.value;
          setVehicles(scopedVehs);
          AsyncStorage.setItem(`${CACHED_VEHICLES_KEY}_${bKey}`, JSON.stringify(scopedVehs)).catch(() => {});
        }
      } catch (e) {
        console.warn('[Eshraf] Error fetching operations data:', e);
      } finally {
        if (!isSilent) {
          setLoadingOperationsData(false);
        }
      }
    },
    [employee?.id, resolveBranchId]
  );

  // Fast Tier-1 sync: only lightweight stats + live counts block initial render; heavy lists stream in background
  const syncPendingRequests = useCallback(
    async (_isSilent: any = true, explicitBranchId?: string) => {
      if (!employee?.id && !getStoredToken() && !explicitBranchId) return;

      const branchId = resolveBranchId(explicitBranchId);
      if (branchId) {
        setCurrentBranchId(branchId);
      }

      try {
        // Priority 1: Await ONLY the 3 fast Dashboard endpoints FIRST so OkHttp's 5-socket pool isn't starved
        const fastFetch = Promise.allSettled([
          supervisorApi.getDashboardStats(branchId).then((ds) => {
            if (ds) {
              setServerDashboardStats(ds);
              AsyncStorage.setItem(CACHED_DASHBOARD_STATS_KEY, JSON.stringify(ds)).catch(() => {});
            }
          }),
          supervisorApi.getWorkingDelegates(branchId).then((working) => {
            if (Array.isArray(working)) setWorkingDelegates(working);
          }),
          supervisorApi.getPendingSessions().then((sessions) => {
            if (Array.isArray(sessions)) {
              setPendingSessions(sessions);
              AsyncStorage.setItem(CACHED_PENDING_SESSIONS_KEY, JSON.stringify(sessions)).catch(() => {});
            }
          }),
        ]);

        await fastFetch;

        // Priority 2: Defer heavier secondary lists so OkHttp's 5-socket pool stays free for approvals
        setTimeout(() => {
          void Promise.allSettled([
            supervisorApi.getBranchSessions(120, 1, branchId).then((sessions) => {
              if (Array.isArray(sessions) && sessions.length > 0) {
                setBranchSessions(sessions);
                AsyncStorage.setItem(CACHED_BRANCH_SESSIONS_KEY, JSON.stringify(sessions)).catch(() => {});
              }
            }),
            supervisorApi.getPendingInvestigations().then((invs) => {
              if (Array.isArray(invs)) {
                setPendingAdvances(invs);
                AsyncStorage.setItem(CACHED_PENDING_ADVANCES_KEY, JSON.stringify(invs)).catch(() => {});
              }
            }),
            supervisorApi.getPendingMaintenance().then((maint) => {
              if (Array.isArray(maint)) {
                setPendingMaintenance(maint);
                AsyncStorage.setItem(CACHED_PENDING_MAINTENANCE_KEY, JSON.stringify(maint)).catch(() => {});
              }
            }),
          ]);
        }, 800);
      } catch (e) {
        console.warn('[Eshraf] Error syncing pending requests:', e);
      }
    },
    [employee?.id, resolveBranchId]
  );

  const refreshApprovalsOnly = useCallback(async () => {
    try {
      setLoadingApprovalsOnly(true);
      await syncPendingRequests(false);
    } catch (e) {
      console.warn('[Eshraf] Error refreshing approvals only:', e);
    } finally {
      setLoadingApprovalsOnly(false);
    }
  }, [syncPendingRequests]);

  const fetchSupervisorData = useCallback(
    async (isSilentArg: any = false, forceArg: any = false, explicitBranchId?: string) => {
      if (!employee?.id && !getStoredToken() && !explicitBranchId) {
        setLoadingSupervisorData(false);
        setIsInitialSupervisorLoading(false);
        return;
      }

      const isSilent = typeof isSilentArg === 'boolean' ? isSilentArg : false;
      const force = typeof forceArg === 'boolean' ? forceArg : false;
      const branchId = resolveBranchId(explicitBranchId);
      const branchChanged = branchId !== lastFetchedBranchRef.current;
      const now = Date.now();

      if (
        !force &&
        !branchChanged &&
        now - lastSupervisorFetchRef.current < 4000 &&
        hasLoadedSupervisorInitialRef.current
      ) {
        if (!isSilent) {
          setLoadingSupervisorData(false);
        }
        setIsInitialSupervisorLoading(false);
        return;
      }

      if (isSupervisorFetchingRef.current) {
        if (force || branchChanged) {
          pendingSupervisorRequestRef.current = { isSilent, branchId };
        }
        return;
      }

      isSupervisorFetchingRef.current = true;
      lastSupervisorFetchRef.current = now;
      lastFetchedBranchRef.current = branchId;

      if (branchId) {
        setCurrentBranchId(branchId);
      }

      try {
        if (!isSilent) {
          setLoadingSupervisorData(true);
        }

        // Fetch ALL dashboard data sources atomically so numbers never pop in after the skeleton
        const bKey = branchId || 'none';
        const saveCache = (k: string, v: any) => AsyncStorage.setItem(`${k}_${bKey}`, JSON.stringify(v)).catch(() => {});
        const [statsRes, workingRes, pendingRes, branchSessRes, empsRes, vehsRes] = await Promise.allSettled([
          supervisorApi.getDashboardStats(branchId),
          supervisorApi.getWorkingDelegates(branchId),
          supervisorApi.getPendingSessions(),
          supervisorApi.getBranchSessions(120, 1, branchId),
          supervisorApi.getAllBranchDelegates(branchId),
          operationsApi.getVehicles(branchId),
        ]);
        if (statsRes.status === 'fulfilled' && statsRes.value) { setServerDashboardStats(statsRes.value); saveCache(CACHED_DASHBOARD_STATS_KEY, statsRes.value); }
        if (workingRes.status === 'fulfilled' && Array.isArray(workingRes.value)) setWorkingDelegates(workingRes.value);
        if (pendingRes.status === 'fulfilled' && Array.isArray(pendingRes.value)) { setPendingSessions(pendingRes.value); saveCache(CACHED_PENDING_SESSIONS_KEY, pendingRes.value); }
        if (branchSessRes.status === 'fulfilled' && Array.isArray(branchSessRes.value)) { setBranchSessions(branchSessRes.value); saveCache(CACHED_BRANCH_SESSIONS_KEY, branchSessRes.value); }
        if (empsRes.status === 'fulfilled' && Array.isArray(empsRes.value)) { setBranchDelegates(empsRes.value); setAllBranchEmployees(empsRes.value); saveCache(CACHED_BRANCH_DELEGATES_KEY, empsRes.value); }
        if (vehsRes.status === 'fulfilled' && Array.isArray(vehsRes.value)) {
          const scopedVehs = branchId ? vehsRes.value.filter((v) => v.branch_id === branchId) : vehsRes.value;
          setVehicles(scopedVehs); saveCache(CACHED_VEHICLES_KEY, scopedVehs);
        }
        void Promise.allSettled([
          supervisorApi.getPendingInvestigations().then((invs) => { if (Array.isArray(invs)) { setPendingAdvances(invs); saveCache(CACHED_PENDING_ADVANCES_KEY, invs); } }),
          supervisorApi.getPendingMaintenance().then((m) => { if (Array.isArray(m)) { setPendingMaintenance(m); saveCache(CACHED_PENDING_MAINTENANCE_KEY, m); } }),
        ]);
      } catch (e) {
        console.warn('[Eshraf] Error fetching supervisor data:', e);
      } finally {
        isSupervisorFetchingRef.current = false;
        if (!isSilent) {
          setLoadingSupervisorData(false);
        }
        setIsInitialSupervisorLoading(false);

        const queued = pendingSupervisorRequestRef.current;
        if (queued) {
          pendingSupervisorRequestRef.current = null;
          fetchSupervisorData(queued.isSilent, true, queued.branchId);
        }
      }
    },
    [employee?.id, resolveBranchId, syncPendingRequests]
  );

  const handleOverrideSuccess = useCallback(
    async (employeeId?: string, wasStart?: boolean) => {
      if (employeeId) {
        const empIdStr = String(employeeId);
        if (wasStart) {
          setWorkingDelegates((prev) => {
            if (prev.some((w) => String(w.id) === empIdStr)) return prev;
            const found = branchDelegates.find((d) => String(d.id) === empIdStr);
            return found ? [...prev, { ...found, is_working: true }] : prev;
          });
          setBranchDelegates((prev) =>
            prev.map((d) => (String(d.id) === empIdStr ? { ...d, is_working: true } : d))
          );
          setAllBranchEmployees((prev) =>
            prev.map((d) => (String(d.id) === empIdStr ? { ...d, is_working: true } : d))
          );
        } else {
          setWorkingDelegates((prev) => prev.filter((w) => String(w.id) !== empIdStr));
          setBranchSessions((prev) =>
            prev.map((s) =>
              String(s.employee_id) === empIdStr
                ? { ...s, status: 'COMPLETED', end_time: s.end_time || new Date().toISOString() }
                : s
            )
          );
          setBranchDelegates((prev) =>
            prev.map((d) => (String(d.id) === empIdStr ? { ...d, is_working: false } : d))
          );
          setAllBranchEmployees((prev) =>
            prev.map((d) => (String(d.id) === empIdStr ? { ...d, is_working: false } : d))
          );
        }
      }
      fetchSupervisorData(true, true);
    },
    [branchDelegates, fetchSupervisorData]
  );

  const resetSupervisorState = useCallback(async () => {
    lastOperationsFetchRef.current = 0;
    lastFetchedOpsBranchRef.current = undefined;
    lastSupervisorFetchRef.current = 0;
    lastFetchedBranchRef.current = undefined;
    isSupervisorFetchingRef.current = false;
    hasLoadedSupervisorInitialRef.current = false;
    pendingSupervisorRequestRef.current = null;
    setCurrentBranchId(null);

    setBranchDelegates([]);
    setAllBranchEmployees([]);
    setWorkingDelegates([]);
    setPendingMaintenance([]);
    setPendingSessions([]);
    setBranchSessions([]);
    setServerDashboardStats(null);
    setPendingAdvances([]);
    setInventoryItems([]);
    setVehicles([]);
    setLoadingOperationsData(false);
    setLoadingApprovalsOnly(false);
    setLoadingSupervisorData(true);
    setIsInitialSupervisorLoading(true);

    try {
      await AsyncStorage.multiRemove([
        CACHED_VEHICLES_KEY,
        CACHED_INVENTORY_KEY,
        CACHED_PENDING_SESSIONS_KEY,
        CACHED_PENDING_MAINTENANCE_KEY,
        CACHED_PENDING_ADVANCES_KEY,
        CACHED_BRANCH_DELEGATES_KEY,
        CACHED_BRANCH_SESSIONS_KEY,
        CACHED_DASHBOARD_STATS_KEY,
      ]);
    } catch {}
  }, []);

  return {
    branchDelegates,
    allBranchEmployees,
    workingDelegates,
    pendingMaintenance,
    setPendingMaintenance,
    pendingSessions,
    setPendingSessions,
    branchSessions,
    serverDashboardStats,
    pendingAdvances,
    setPendingAdvances,
    inventoryItems,
    vehicles,
    loadingOperationsData,
    loadingSupervisorData,
    isInitialSupervisorLoading,
    loadingApprovalsOnly,
    hasLoadedSupervisorInitialRef,
    handleVehicleDispensedOptimistic,
    fetchOperationsData,
    syncPendingRequests,
    refreshApprovalsOnly,
    fetchSupervisorData,
    handleOverrideSuccess,
    resetSupervisorState,
  };
}
