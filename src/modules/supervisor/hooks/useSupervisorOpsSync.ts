import React, { useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EmployeeProfile, WorkSession } from '../../../types/delegate';
import { getStoredToken, setCurrentBranchId } from '../../../services/api';
import {
  supervisorApi,
  ServerDashboardStats,
  DelegateWithStatus,
  PendingMaintenanceRequest,
  PendingAdvanceRequest,
} from '../services/supervisorApi';
import { CACHED_PENDING_MAINTENANCE_KEY } from './useSupervisorFleetSync';
import { CACHED_PENDING_ADVANCES_KEY } from './useSupervisorHrSync';

export const CACHED_PENDING_SESSIONS_KEY = '@aams_cached_pending_sessions';
export const CACHED_BRANCH_SESSIONS_KEY = '@aams_cached_branch_sessions';
export const CACHED_DASHBOARD_STATS_KEY = '@aams_cached_dashboard_stats';

interface UseSupervisorOpsSyncParams {
  employee: EmployeeProfile | null;
  resolveBranchId: (explicitBranchId?: string) => string | undefined;
  setWorkingDelegates: React.Dispatch<React.SetStateAction<DelegateWithStatus[]>>;
  setPendingAdvances: React.Dispatch<React.SetStateAction<PendingAdvanceRequest[]>>;
  setPendingMaintenance: React.Dispatch<React.SetStateAction<PendingMaintenanceRequest[]>>;
}

export function useSupervisorOpsSync({
  employee,
  resolveBranchId,
  setWorkingDelegates,
  setPendingAdvances,
  setPendingMaintenance,
}: UseSupervisorOpsSyncParams) {
  const [pendingSessions, setPendingSessions] = useState<WorkSession[]>([]);
  const [branchSessions, setBranchSessions] = useState<WorkSession[]>([]);
  const [serverDashboardStats, setServerDashboardStats] = useState<ServerDashboardStats | null>(null);
  const [loadingApprovalsOnly, setLoadingApprovalsOnly] = useState(false);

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
    [employee?.id, resolveBranchId, setWorkingDelegates, setPendingAdvances, setPendingMaintenance]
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

  const resetOpsState = useCallback(() => {
    setPendingSessions([]);
    setBranchSessions([]);
    setServerDashboardStats(null);
    setLoadingApprovalsOnly(false);
  }, []);

  return {
    pendingSessions,
    setPendingSessions,
    branchSessions,
    setBranchSessions,
    serverDashboardStats,
    setServerDashboardStats,
    loadingApprovalsOnly,
    syncPendingRequests,
    refreshApprovalsOnly,
    resetOpsState,
  };
}
