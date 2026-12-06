import { apiRequest } from '../../services/api';
import { WorkSession } from '../../types/delegate';
import { shiftSessionService } from '@shared/services/shiftSessionService';

export interface SwapVehicleParams {
  employeeId: string;
  oldEndKm: number;
  oldEndKmImage?: string;
  newMotorcycleNumber: string;
  newVehicleType?: string;
  newStartKm: number;
  newPlateImage?: string;
  reason?: string;
  asSupervisor?: boolean;
}

export interface BikeLastKmResult {
  lastKm: number;
  isBroken: boolean;
}

export const shiftSwapService = {
  async fetchBikeLastKm(employeeId: string, plate: string): Promise<BikeLastKmResult> {
    try {
      const url = `/work/last-km?employee_id=${encodeURIComponent(employeeId)}&motorcycle_number=${encodeURIComponent(plate.trim())}`;
      const resp: any = await apiRequest(url, { timeoutMs: 10000 });
      const data = resp?.data || resp || {};
      const km = Number(data.last_km ?? data.vehicle_last_km ?? 0) || 0;
      return {
        lastKm: km,
        isBroken: Boolean(data.is_odometer_broken),
      };
    } catch {
      return { lastKm: 0, isBroken: false };
    }
  },

  async swapVehicle(params: SwapVehicleParams): Promise<WorkSession> {
    const endpoint = params.asSupervisor ? '/work/supervisor/swap-vehicle' : '/work/swap-vehicle';
    const payload = {
      employee_id: params.employeeId,
      old_end_km: Number(params.oldEndKm) || 0,
      old_end_km_image: params.oldEndKmImage || '',
      new_motorcycle_number: params.newMotorcycleNumber.trim(),
      new_vehicle_type: params.newVehicleType || 'motorcycle',
      new_start_km: Number(params.newStartKm) || 0,
      new_plate_image: params.newPlateImage || '',
      reason: params.reason || '',
    };

    const resp = await apiRequest<{ message?: string; data?: WorkSession } | WorkSession>(endpoint, {
      method: 'POST',
      body: JSON.stringify(payload),
      timeoutMs: 25000,
      retries: 1,
    });

    const updated: WorkSession = (resp as any)?.data || (resp as any);
    if (!params.asSupervisor && updated?.id) {
      await shiftSessionService
        .confirmShiftStarted(updated, params.employeeId, params.newMotorcycleNumber, params.newStartKm)
        .catch(() => {});
    }
    return updated;
  },
};
