import { useState, useEffect, useRef, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EmployeeProfile, WorkSession } from '../../../types/delegate';
import {
  getStoredToken,
  resolveEffectiveBranchId,
  setCurrentBranchId,
} from '../../../services/api';
import {
  supervisorApi,
  DelegateWithStatus,
  PendingMaintenanceRequest,
  PendingAdvanceRequest,
} from '../services/supervisorApi';
import {
  operationsApi,
  InventoryItem,
  VehicleItem,
} from '../../../services/shift/operations';
import {
  useSupervisorFleetSync,
  CACHED_VEHICLES_KEY,
  CACHED_INVENTORY_KEY,
  CACHED_PENDING_MAINTENANCE_KEY,
} from './useSupervisorFleetSync';
import {
  useSupervisorHrSync,
  CACHED_BRANCH_DELEGATES_KEY,
  CACHED_PENDING_ADVANCES_KEY,
} from './useSupervisorHrSync';
import {
  useSupervisorOpsSync,
  CACHED_PENDING_SESSIONS_KEY,
  CACHED_BRANCH_SESSIONS_KEY,
  CACHED_DASHBOARD_STATS_KEY,
} from './useSupervisorOpsSync';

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
  const [loadingSupervisorData, setLoadingSupervisorData] = useState(true);
  const [isInitialSupervisorLoading, setIsInitialSupervisorLoading] = useState(true);

  const lastSupervisorFetchRef = useRef<number>(0);
  const lastFetchedBranchRef = useRef<string | undefined>(undefined);
  const isSupervisorFetchingRef = useRef<boolean>(false);
  const hasLoadedSupervisorInitialRef = useRef<boolean>(false);
  const pendingSupervisorRequestRef = useRef<PendingSupervisorFetch | null>(null);

  const activeBranchCacheSuffix = resolveEffectiveBranchId(employee) || 'none';

  const resolveBranchId = useCallback(
    (explicitBranchId?: string): string | undefined => {
      if (typeof explicitBranchId === 'string' && explicitBranchId.trim()) {
        return explicitBranchId.trim();
      }
      return resolveEffectiveBranchId(employee) || undefined;
    },
    [employee]
  );

  const fleet = useSupervisorFleetSync({
    employee,
    activeBranchCacheSuffix,
    resolveBranchId,
  });

  const hr = useSupervisorHrSync();

  const ops = useSupervisorOpsSync({
    employee,
    resolveBranchId,
    setWorkingDelegates: hr.setWorkingDelegates,
    setPendingAdvances: hr.setPendingAdvances,
    setPendingMaintenance: fleet.setPendingMaintenance,
  });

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
  useEffect(() => {
    setIsInitialSupervisorLoading(true);
    fleet.setVehicles([]);
    fleet.setInventoryItems([]);
    hr.setBranchDelegates([]);
    hr.setAllBranchEmployees([]);
    hr.setWorkingDelegates([]);
    ops.setPendingSessions([]);
    ops.setBranchSessions([]);
    ops.setServerDashboardStats(null);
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

      const vehs = safeParseArray<VehicleItem>(val(0));
      if (vehs) fleet.setVehicles((prev) => (prev.length === 0 ? vehs : prev));

      const inv = safeParseArray<InventoryItem>(val(1));
      if (inv) fleet.setInventoryItems((prev) => (prev.length === 0 ? inv : prev));

      const sessions = safeParseArray<WorkSession>(val(2));
      if (sessions) ops.setPendingSessions((prev) => (prev.length === 0 ? sessions : prev));

      const maint = safeParseArray<PendingMaintenanceRequest>(val(3));
      if (maint) fleet.setPendingMaintenance((prev) => (prev.length === 0 ? maint : prev));

      const advs = safeParseArray<PendingAdvanceRequest>(val(4));
      if (advs) hr.setPendingAdvances((prev) => (prev.length === 0 ? advs : prev));

      const dels = safeParseArray<DelegateWithStatus>(val(5));
      if (dels) {
        hr.setBranchDelegates((prev) => (prev.length === 0 ? dels : prev));
        hr.setAllBranchEmployees((prev) => (prev.length === 0 ? dels : prev));
      }

      const cachedBranchSess = safeParseArray<WorkSession>(val(6));
      if (cachedBranchSess) {
        ops.setBranchSessions((prev) => (prev.length === 0 ? cachedBranchSess : prev));
      }

      const rawStats = val(7);
      if (rawStats) {
        try {
          const parsedStats = JSON.parse(rawStats);
          if (parsedStats && typeof parsedStats === 'object') {
            ops.setServerDashboardStats((prev) => prev || parsedStats);
          }
        } catch {}
      }
    });
  }, [activeBranchCacheSuffix]);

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
        if (statsRes.status === 'fulfilled' && statsRes.value) { ops.setServerDashboardStats(statsRes.value); saveCache(CACHED_DASHBOARD_STATS_KEY, statsRes.value); }
        if (workingRes.status === 'fulfilled' && Array.isArray(workingRes.value)) hr.setWorkingDelegates(workingRes.value);
        if (pendingRes.status === 'fulfilled' && Array.isArray(pendingRes.value)) { ops.setPendingSessions(pendingRes.value); saveCache(CACHED_PENDING_SESSIONS_KEY, pendingRes.value); }
        if (branchSessRes.status === 'fulfilled' && Array.isArray(branchSessRes.value)) { ops.setBranchSessions(branchSessRes.value); saveCache(CACHED_BRANCH_SESSIONS_KEY, branchSessRes.value); }
        if (empsRes.status === 'fulfilled' && Array.isArray(empsRes.value)) { hr.setBranchDelegates(empsRes.value); hr.setAllBranchEmployees(empsRes.value); saveCache(CACHED_BRANCH_DELEGATES_KEY, empsRes.value); }
        if (vehsRes.status === 'fulfilled' && Array.isArray(vehsRes.value)) {
          const scopedVehs = branchId ? vehsRes.value.filter((v) => v.branch_id === branchId) : vehsRes.value;
          fleet.setVehicles(scopedVehs); saveCache(CACHED_VEHICLES_KEY, scopedVehs);
        }
        void Promise.allSettled([
          supervisorApi.getPendingInvestigations().then((invs) => { if (Array.isArray(invs)) { hr.setPendingAdvances(invs); saveCache(CACHED_PENDING_ADVANCES_KEY, invs); } }),
          supervisorApi.getPendingMaintenance().then((m) => { if (Array.isArray(m)) { fleet.setPendingMaintenance(m); saveCache(CACHED_PENDING_MAINTENANCE_KEY, m); } }),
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
    [employee?.id, resolveBranchId, ops.syncPendingRequests]
  );

  const handleOverrideSuccess = useCallback(
    async (employeeId?: string, wasStart?: boolean) => {
      if (employeeId) {
        const empIdStr = String(employeeId);
        hr.applyHrOverrideOptimistic(empIdStr, wasStart);
        if (!wasStart) {
          ops.setBranchSessions((prev) =>
            prev.map((s) =>
              String(s.employee_id) === empIdStr
                ? { ...s, status: 'COMPLETED', end_time: s.end_time || new Date().toISOString() }
                : s
            )
          );
        }
      }
      fetchSupervisorData(true, true);
    },
    [hr.applyHrOverrideOptimistic, ops.setBranchSessions, fetchSupervisorData]
  );

  const resetSupervisorState = useCallback(async () => {
    lastSupervisorFetchRef.current = 0;
    lastFetchedBranchRef.current = undefined;
    isSupervisorFetchingRef.current = false;
    hasLoadedSupervisorInitialRef.current = false;
    pendingSupervisorRequestRef.current = null;
    setCurrentBranchId(null);

    hr.resetHrState();
    fleet.resetFleetState();
    ops.resetOpsState();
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
  }, [hr.resetHrState, fleet.resetFleetState, ops.resetOpsState]);

  return {
    branchDelegates: hr.branchDelegates,
    allBranchEmployees: hr.allBranchEmployees,
    workingDelegates: hr.workingDelegates,
    pendingMaintenance: fleet.pendingMaintenance,
    setPendingMaintenance: fleet.setPendingMaintenance,
    pendingSessions: ops.pendingSessions,
    setPendingSessions: ops.setPendingSessions,
    branchSessions: ops.branchSessions,
    serverDashboardStats: ops.serverDashboardStats,
    pendingAdvances: hr.pendingAdvances,
    setPendingAdvances: hr.setPendingAdvances,
    inventoryItems: fleet.inventoryItems,
    vehicles: fleet.vehicles,
    loadingOperationsData: fleet.loadingOperationsData,
    loadingSupervisorData,
    isInitialSupervisorLoading,
    loadingApprovalsOnly: ops.loadingApprovalsOnly,
    hasLoadedSupervisorInitialRef,
    handleVehicleDispensedOptimistic: fleet.handleVehicleDispensedOptimistic,
    fetchOperationsData: fleet.fetchOperationsData,
    syncPendingRequests: ops.syncPendingRequests,
    refreshApprovalsOnly: ops.refreshApprovalsOnly,
    fetchSupervisorData,
    handleOverrideSuccess,
    resetSupervisorState,
  };
}
