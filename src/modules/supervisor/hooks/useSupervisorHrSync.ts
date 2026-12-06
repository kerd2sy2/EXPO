import { useState, useCallback } from 'react';
import {
  DelegateWithStatus,
  PendingAdvanceRequest,
} from '../services/supervisorApi';

export const CACHED_BRANCH_DELEGATES_KEY = '@aams_cached_branch_delegates';
export const CACHED_PENDING_ADVANCES_KEY = '@aams_cached_pending_advances';

export function useSupervisorHrSync() {
  const [branchDelegates, setBranchDelegates] = useState<DelegateWithStatus[]>([]);
  const [allBranchEmployees, setAllBranchEmployees] = useState<DelegateWithStatus[]>([]);
  const [workingDelegates, setWorkingDelegates] = useState<DelegateWithStatus[]>([]);
  const [pendingAdvances, setPendingAdvances] = useState<PendingAdvanceRequest[]>([]);

  const applyHrOverrideOptimistic = useCallback(
    (empIdStr: string, wasStart?: boolean) => {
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
        setBranchDelegates((prev) =>
          prev.map((d) => (String(d.id) === empIdStr ? { ...d, is_working: false } : d))
        );
        setAllBranchEmployees((prev) =>
          prev.map((d) => (String(d.id) === empIdStr ? { ...d, is_working: false } : d))
        );
      }
    },
    [branchDelegates]
  );

  const resetHrState = useCallback(() => {
    setBranchDelegates([]);
    setAllBranchEmployees([]);
    setWorkingDelegates([]);
    setPendingAdvances([]);
  }, []);

  return {
    branchDelegates,
    setBranchDelegates,
    allBranchEmployees,
    setAllBranchEmployees,
    workingDelegates,
    setWorkingDelegates,
    pendingAdvances,
    setPendingAdvances,
    applyHrOverrideOptimistic,
    resetHrState,
  };
}
