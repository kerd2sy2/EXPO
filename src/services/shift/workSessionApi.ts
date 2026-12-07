import {
  apiRequest,
  setAuthToken,
  saveCachedUser,
  getCachedUser,
  getStoredToken,
  loadStoredToken,
  setCurrentBranchId,
} from '../api';
import {
  EmployeeProfile,
  WorkSession,
  LoginResult,
  normalizeAuthProfile,
  buildAdminProfileFromMe,
} from './authProfileNormalizer';
import {
  WORK_CACHE_TTL_MS,
  clearLastKmCache,
  getLastKM,
  checkOilChange,
  scanPlate,
  sendPlateFeedback,
} from './oilCheckApi';

let meCache: EmployeeProfile | null = null;
let meCacheTime = 0;
let meInFlightPromise: Promise<EmployeeProfile | null> | null = null;

export const clearWorkCaches = () => {
  meCache = null;
  meCacheTime = 0;
  clearLastKmCache();
};

export const workSessionApi = {
  login: async (login: string, password?: string): Promise<LoginResult> => {
    const cleanPass = (password || '').trim();
    if (!cleanPass) {
      throw new Error('يرجى إدخال كلمة المرور');
    }

    const data = await apiRequest<LoginResult>('/login', {
      method: 'POST',
      body: JSON.stringify({ login: login.trim(), password: cleanPass }),
    });

    if (data.access_token) {
      clearWorkCaches();
      await setAuthToken(data.access_token, data.refresh_token);
      const profile = normalizeAuthProfile(data);
      if (profile && profile.id) {
        if (profile.branch_id || profile.selected_branch_id) {
          setCurrentBranchId(profile.selected_branch_id || profile.branch_id || null);
        }
        await saveCachedUser(profile);
      }
    }
    return data;
  },

  getMe: async (forceRefresh = false): Promise<EmployeeProfile | null> => {
    if (!forceRefresh && meCache && Date.now() - meCacheTime < WORK_CACHE_TTL_MS) {
      return meCache;
    }
    if (!forceRefresh && meInFlightPromise) {
      return meInFlightPromise;
    }

    const currentPromise = (async (): Promise<EmployeeProfile | null> => {
      try {
        const cached = await getCachedUser();
        const token = getStoredToken() || (await loadStoredToken());
        if (!token) return null;

        const meResp = await apiRequest(`/me?_t=${Date.now()}`, {
          timeoutMs: 8000,
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            Pragma: 'no-cache',
          },
        });
        if (meResp && (meResp.id || (meResp as any).user?.id)) {
          const u = ((meResp as any).user || meResp) as any;
          const roleUpper = String(u.role || u.job_role || '').toUpperCase().trim();
          const isAdm = Boolean(
            roleUpper === 'ADMIN' ||
              roleUpper === 'SUPERVISOR' ||
              roleUpper === 'SUPER_ADMIN' ||
              roleUpper === 'OWNER' ||
              roleUpper === 'ACCOUNTANT' ||
              roleUpper === 'CUSTODY' ||
              u.is_admin
          );

          if (isAdm) {
            const fullAdmin = buildAdminProfileFromMe(u, cached);
            setCurrentBranchId(fullAdmin.selected_branch_id || fullAdmin.branch_id || null);
            meCache = fullAdmin;
            meCacheTime = Date.now();
            await saveCachedUser(fullAdmin);
            return fullAdmin;
          }

          let fullEmployee: EmployeeProfile;
          if (meResp.national_id_image || meResp.driving_license_image) {
            fullEmployee = {
              ...(cached || {}),
              ...meResp,
              is_admin: false,
              permissions: Array.isArray(meResp.permissions) ? meResp.permissions : [],
              app_permissions: meResp.app_permissions ?? undefined,
              vehicle_registration_image: meResp.vehicle_registration_image || '',
              motorcycle_number: meResp.motorcycle_number || '',
            } as EmployeeProfile;
          } else {
            try {
              const empDetail = await apiRequest<EmployeeProfile>(`/employees/${meResp.id}`, { timeoutMs: 8000 });
              const src = empDetail && empDetail.id ? empDetail : meResp;
              fullEmployee = {
                ...(cached || {}),
                ...src,
                is_admin: false,
                permissions: Array.isArray(src.permissions) ? src.permissions : [],
                app_permissions: src.app_permissions ?? undefined,
                vehicle_registration_image: src.vehicle_registration_image || '',
                motorcycle_number: src.motorcycle_number || '',
              } as EmployeeProfile;
            } catch {
              fullEmployee = {
                ...(cached || {}),
                ...meResp,
                is_admin: false,
                permissions: Array.isArray(meResp.permissions) ? meResp.permissions : [],
                app_permissions: meResp.app_permissions ?? undefined,
                vehicle_registration_image: meResp.vehicle_registration_image || '',
                motorcycle_number: meResp.motorcycle_number || '',
              } as EmployeeProfile;
            }
          }

          if (!fullEmployee.vehicle_registration_image && fullEmployee.motorcycle_number) {
            try {
              const vKm = await getLastKM(fullEmployee.id, fullEmployee.motorcycle_number);
              if (vKm?.registration_image) {
                fullEmployee.vehicle_registration_image = vKm.registration_image;
              }
            } catch {}
          }

          meCache = fullEmployee;
          meCacheTime = Date.now();
          await saveCachedUser(fullEmployee);
          return fullEmployee;
        }
        return cached;
      } catch {
        return await getCachedUser();
      }
    })().finally(() => {
      if (meInFlightPromise === currentPromise) {
        meInFlightPromise = null;
      }
    });

    meInFlightPromise = currentPromise;
    return currentPromise;
  },

  getActiveSession: async (employeeId: string): Promise<WorkSession | null> => {
    try {
      const data = await apiRequest<WorkSession>(`/work/active?employee_id=${employeeId}`);
      return data && data.id && data.status === 'ACTIVE' ? data : null;
    } catch {
      return null;
    }
  },

  startShift: async (params: {
    employee_id: string;
    start_km: number;
    start_km_image?: string;
    start_plate_image?: string;
    motorcycle_number: string;
    notes?: string;
  }): Promise<WorkSession> => {
    const session = await apiRequest<WorkSession>('/work/start', {
      method: 'POST',
      body: JSON.stringify(params),
      timeoutMs: 35000,
      retries: 1,
    });
    meCacheTime = 0;
    clearLastKmCache();
    return session;
  },

  endShift: async (params: {
    employee_id: string;
    end_km: number;
    end_km_image?: string;
    orders_count: number;
    app_orders?: Array<{ app_type: string; app_id?: string; orders_count: number }>;
    fuel_cost: number;
    notes?: string;
    record_for_date?: string;
  }): Promise<WorkSession> => {
    const session = await apiRequest<WorkSession>('/work/end', {
      method: 'POST',
      body: JSON.stringify(params),
      timeoutMs: 35000,
      retries: 1,
    });
    meCacheTime = 0;
    clearLastKmCache();
    return session;
  },

  getLastKM,
  checkOilChange,
  scanPlate,
  sendPlateFeedback,

  getMySessions: async (employeeId: string, limit = 300): Promise<WorkSession[]> => {
    try {
      const data: any = await apiRequest(`/reports?employee_id=${employeeId}&limit=${limit}&_t=${Date.now()}`);
      if (Array.isArray(data)) return data;
      if (Array.isArray(data?.data)) return data.data;
      return [];
    } catch (err) {
      console.log('Error fetching shift history (getMySessions):', err);
      return [];
    }
  },
};
