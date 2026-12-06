import { useState, useRef, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EmployeeProfile } from '../../../types/delegate';
import { getStoredToken, setCurrentBranchId } from '../../../services/api';
import { PendingMaintenanceRequest } from '../services/supervisorApi';
import {
  operationsApi,
  InventoryItem,
  VehicleItem,
} from '../../../services/shift/operations';

export const CACHED_VEHICLES_KEY = '@aams_cached_vehicles';
export const CACHED_INVENTORY_KEY = '@aams_cached_inventory';
export const CACHED_PENDING_MAINTENANCE_KEY = '@aams_cached_pending_maintenance';

interface UseSupervisorFleetSyncParams {
  employee: EmployeeProfile | null;
  activeBranchCacheSuffix: string;
  resolveBranchId: (explicitBranchId?: string) => string | undefined;
}

export function useSupervisorFleetSync({
  employee,
  activeBranchCacheSuffix,
  resolveBranchId,
}: UseSupervisorFleetSyncParams) {
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [pendingMaintenance, setPendingMaintenance] = useState<PendingMaintenanceRequest[]>([]);
  const [loadingOperationsData, setLoadingOperationsData] = useState(false);

  const lastOperationsFetchRef = useRef<number>(0);
  const lastFetchedOpsBranchRef = useRef<string | undefined>(undefined);

  // Instant optimistic update when oil is dispensed
  const handleVehicleDispensedOptimistic = useCallback(
    (vehicleId: string, currentKm: number) => {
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
        AsyncStorage.setItem(
          `${CACHED_VEHICLES_KEY}_${activeBranchCacheSuffix}`,
          JSON.stringify(updated)
        ).catch(() => {});
        return updated;
      });
    },
    [activeBranchCacheSuffix]
  );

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

  const resetFleetState = useCallback(() => {
    lastOperationsFetchRef.current = 0;
    lastFetchedOpsBranchRef.current = undefined;
    setPendingMaintenance([]);
    setInventoryItems([]);
    setVehicles([]);
    setLoadingOperationsData(false);
  }, []);

  return {
    vehicles,
    setVehicles,
    inventoryItems,
    setInventoryItems,
    pendingMaintenance,
    setPendingMaintenance,
    loadingOperationsData,
    handleVehicleDispensedOptimistic,
    fetchOperationsData,
    resetFleetState,
  };
}
