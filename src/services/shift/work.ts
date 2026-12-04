import {
  apiRequest,
  setAuthToken,
  saveCachedUser,
  getCachedUser,
  isBiometricEnabled,
  saveLastCredentialsForBiometrics,
  getStoredToken,
  loadStoredToken,
  setCurrentBranchId,
} from '../api';

export interface EmployeeProfile {
  id: string;
  name: string;
  localized_names?: string;
  national_id: string;
  motorcycle_number: string;
  key_number: string;
  employee_number: string;
  job_role: string;
  role?: string;
  username?: string;
  email?: string;
  personal_image?: string;
  avatar?: string;
  national_id_image?: string;
  driving_license_image?: string;
  passport_image?: string;
  vehicle_registration_image?: string;
  application_id?: string;
  application_type?: string;
  assigned_apps?: string;
  shift?: string;
  branch_id?: string;
  selected_branch_id?: string;
  branch_name?: string;
  phone?: string;
  employee_id?: string;
  permissions?: string[];
  app_permissions?: Record<string, boolean>;
  is_admin?: boolean;
  must_change_password?: boolean;
}

export interface WorkSession {
  id: string;
  employee_id: string;
  employee_name?: string;
  employee?: EmployeeProfile;
  start_time: string;
  end_time: string | null;
  start_km: number;
  start_km_image?: string;
  start_plate_image?: string;
  end_km: number;
  end_km_image?: string;
  distance: number;
  orders_count: number;
  app_orders_json?: string;
  fuel_cost: number;
  motorcycle_number: string;
  notes?: string;
  is_reviewed?: boolean;
  review_notes?: string;
  is_edited_by_supervisor?: boolean;
  edited_by_name?: string;
  original_orders_count?: number;
  original_end_km?: number;
  original_start_km?: number;
  status: 'ACTIVE' | 'COMPLETED';
}

export interface LoginResult {
  access_token: string;
  refresh_token: string;
  is_employee: boolean;
  app_permissions?: Record<string, boolean>;
  employee?: EmployeeProfile;
  admin?: {
    id: string;
    name: string;
  localized_names?: string;
    email: string;
    role: string;
    phone?: string;
    username?: string;
    branch_id?: string;
    selected_branch_id?: string;
    branch_name?: string;
    permissions?: string[];
    app_permissions?: Record<string, boolean>;
    employee_id?: string;
    avatar?: string;
    google_avatar?: string;
    is_admin?: boolean;
  };
}

export function normalizeAuthProfile(data: any): EmployeeProfile | null {
  if (!data) return null;
  if (data.admin) {
    const adm = data.admin;
    const avatar = adm.avatar || adm.google_avatar || '';
    return {
      id: adm.id,
      name: adm.name || '',
      role: adm.role,
      job_role: adm.role,
      phone: adm.phone || '',
      username: adm.username || '',
      email: adm.email || '',
      branch_id: adm.branch_id || '',
      selected_branch_id: adm.selected_branch_id || adm.branch_id || '',
      branch_name: adm.branch_name || '',
      permissions: Array.isArray(adm.permissions) ? adm.permissions : [],
      app_permissions: adm.app_permissions || data.app_permissions || undefined,
      personal_image: avatar,
      avatar,
      employee_id: adm.employee_id || '',
      is_admin: true,
      national_id: '',
      motorcycle_number: '',
      key_number: '',
      employee_number: '',
    };
  }
  if (data.employee) {
    return {
      ...data.employee,
      role: data.employee.role || data.employee.job_role || 'DRIVER',
      app_permissions: data.employee.app_permissions || data.app_permissions || undefined,
    } as EmployeeProfile;
  }
  if (data.id) {
    return data as EmployeeProfile;
  }
  return null;
}

const WORK_CACHE_TTL_MS = 5000;
let meCache: EmployeeProfile | null = null;
let meCacheTime = 0;
let meInFlightPromise: Promise<EmployeeProfile | null> | null = null;

interface LastKmResult {
  last_end_km: number;
  last_start_km: number;
  vehicle_brand?: string;
  is_odometer_broken?: boolean;
  registration_image?: string;
  needs_oil_change?: boolean;
  remaining_oil_km?: number;
  distance_since_oil?: number;
  remaining_days?: number;
  oil_status_message?: string;
}

export interface OilChangeCheckResult {
  needs_oil_change: boolean;
  total_distance?: number;
  current_distance?: number;
  distance_since_oil?: number;
  oil_change_interval?: number;
  interval?: number;
  percentage?: number;
  vehicle_type?: string;
  is_odometer_broken?: boolean;
  remaining_days?: number;
  remaining_distance?: number;
  last_oil_change_date?: string;
  oil_status_message?: string;
}

const lastKmCache = new Map<string, { data: LastKmResult | null; time: number }>();
const lastKmInFlight = new Map<string, Promise<LastKmResult | null>>();

export const clearWorkCaches = () => {
  meCache = null;
  meCacheTime = 0;
  lastKmCache.clear();
};

export const workApi = {
  // Unified Login for all roles (Driver, Supervisor, Custody, Admin)
  login: async (login: string, password?: string): Promise<LoginResult> => {
    const cleanPass = (password || '').trim();
    if (!cleanPass) {
      throw new Error('يرجى إدخال كلمة المرور');
    }

    const data = await apiRequest<LoginResult>('/login', {
      method: 'POST',
      body: JSON.stringify({
        login: login.trim(),
        password: cleanPass,
      }),
    });

    if (data.access_token) {
      clearWorkCaches();
      await setAuthToken(data.access_token, data.refresh_token);
      const profile = normalizeAuthProfile(data);
      const bioOn = await isBiometricEnabled();
      if (profile && profile.id) {
        if (profile.branch_id || profile.selected_branch_id) {
          setCurrentBranchId(profile.selected_branch_id || profile.branch_id || null);
        }
        await saveCachedUser(profile);
        if (bioOn) {
          await saveLastCredentialsForBiometrics(login.trim(), data.access_token, profile, data.refresh_token);
        }
      }
    }
    return data;
  },

  // Get current user profile (all roles)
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
        if (!token) {
          return null;
        }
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
              u.is_admin ||
              cached?.is_admin
          );

          if (isAdm) {
            const admPhoto =
              u.personal_image ||
              u.avatar ||
              u.google_avatar ||
              u.photo ||
              u.employee?.personal_image ||
              cached?.personal_image ||
              cached?.avatar ||
              '';

            const resolvedBranchId = u.branch_id !== undefined ? (u.branch_id || '') : (cached?.branch_id || '');
            const resolvedSelectedBranch = u.selected_branch_id !== undefined ? u.selected_branch_id : resolvedBranchId;

            const fullAdmin: EmployeeProfile = {
              ...(cached || {}),
              id: u.id,
              name: u.name || cached?.name || '',
              role: u.role || cached?.role,
              job_role: u.role || u.job_role || cached?.job_role || '',
              phone: u.phone || cached?.phone || '',
              username: u.username || cached?.username || '',
              email: u.email || cached?.email || '',
              branch_id: resolvedBranchId,
              selected_branch_id: resolvedSelectedBranch,
              branch_name: u.branch_name !== undefined ? (u.branch_name || '') : (cached?.branch_name || ''),
              permissions: Array.isArray(u.permissions) ? u.permissions : cached?.permissions || [],
              app_permissions: u.app_permissions || cached?.app_permissions,
              personal_image: admPhoto,
              avatar: admPhoto,
              employee_id: u.employee_id || cached?.employee_id || '',
              is_admin: true,
              national_id: u.national_id || cached?.national_id || '',
              motorcycle_number: u.motorcycle_number || cached?.motorcycle_number || '',
              key_number: u.key_number || cached?.key_number || '',
              employee_number: u.employee_number || cached?.employee_number || '',
            };
            setCurrentBranchId(resolvedSelectedBranch || resolvedBranchId || null);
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
              vehicle_registration_image: meResp.vehicle_registration_image || '',
              motorcycle_number: meResp.motorcycle_number || '',
            } as EmployeeProfile;
          } else {
            try {
              const empDetail = await apiRequest<EmployeeProfile>(`/employees/${meResp.id}`, { timeoutMs: 8000 });
              if (empDetail && empDetail.id) {
                fullEmployee = {
                  ...(cached || {}),
                  ...empDetail,
                  vehicle_registration_image: empDetail.vehicle_registration_image || '',
                  motorcycle_number: empDetail.motorcycle_number || '',
                } as EmployeeProfile;
              } else {
                fullEmployee = {
                  ...(cached || {}),
                  ...meResp,
                  vehicle_registration_image: meResp.vehicle_registration_image || '',
                  motorcycle_number: meResp.motorcycle_number || '',
                } as EmployeeProfile;
              }
            } catch {
              fullEmployee = {
                ...(cached || {}),
                ...meResp,
                vehicle_registration_image: meResp.vehicle_registration_image || '',
                motorcycle_number: meResp.motorcycle_number || '',
              } as EmployeeProfile;
            }
          }

          // If employee has a vehicle assigned but vehicle_registration_image is empty, auto-fetch from vehicle
          if (!fullEmployee.vehicle_registration_image && fullEmployee.motorcycle_number) {
            try {
              const vKm = await workApi.getLastKM(fullEmployee.id, fullEmployee.motorcycle_number);
              if (vKm?.registration_image) {
                fullEmployee.vehicle_registration_image = vKm.registration_image;
              }
            } catch {
              // non-blocking
            }
          }

          meCache = fullEmployee;
          meCacheTime = Date.now();
          await saveCachedUser(fullEmployee);
          return fullEmployee;
        }
        return cached;
      } catch (e) {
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

  // Check active shift for employee
  getActiveSession: async (employeeId: string): Promise<WorkSession | null> => {
    try {
      const data = await apiRequest<WorkSession>(`/work/active?employee_id=${employeeId}`);
      if (data && data.id && data.status === 'ACTIVE') {
        return data;
      }
      return null;
    } catch {
      // Fallback if not found or 404
      return null;
    }
  },

  // Start shift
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
    lastKmCache.clear();
    return session;
  },

  // End shift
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
    lastKmCache.clear();
    return session;
  },

  // Get last ending odometer (last_km)
  getLastKM: async (
    employeeId: string,
    motorcycleNumber?: string,
    forceRefresh = false
  ): Promise<LastKmResult | null> => {
    const normalizedBike = (motorcycleNumber || '').trim().toUpperCase();
    const cacheKey = `${employeeId}:${normalizedBike}`;
    if (!forceRefresh) {
      const cachedEntry = lastKmCache.get(cacheKey);
      if (cachedEntry && Date.now() - cachedEntry.time < WORK_CACHE_TTL_MS) return cachedEntry.data;
      const existingPromise = lastKmInFlight.get(cacheKey);
      if (existingPromise) return existingPromise;
    }

    const reqPromise = (async (): Promise<LastKmResult | null> => {
      try {
        const base = motorcycleNumber
          ? `/work/last-km?employee_id=${employeeId}&motorcycle_number=${encodeURIComponent(motorcycleNumber)}`
          : `/work/last-km?employee_id=${employeeId}`;
        const data = await apiRequest<LastKmResult>(forceRefresh ? `${base}&_t=${Date.now()}` : base);
        lastKmCache.set(cacheKey, { data, time: Date.now() });
        return data;
      } catch {
        return null;
      }
    })().finally(() => {
      if (lastKmInFlight.get(cacheKey) === reqPromise) {
        lastKmInFlight.delete(cacheKey);
      }
    });

    lastKmInFlight.set(cacheKey, reqPromise);
    return reqPromise;
  },

  // Check oil change requirement for employee or specific motorcycle
  checkOilChange: async (
    employeeId?: string,
    motorcycleNumber?: string
  ): Promise<OilChangeCheckResult | null> => {
    try {
      const params = new URLSearchParams();
      if (employeeId) params.append('employee_id', employeeId);
      if (motorcycleNumber) params.append('motorcycle_number', motorcycleNumber);
      return await apiRequest<OilChangeCheckResult>(`/work/check-oil?${params.toString()}`);
    } catch {
      return null;
    }
  },

  scanPlate: async (imageBase64: string): Promise<{ digits: string; letters: string; full_plate: string; arabic_digits?: string; arabic_letters?: string; english_letters?: string; raw_text?: string; engine?: string; confidence?: number } | null> => {
    try {
      return await apiRequest('/work/scan-plate', { method: 'POST', body: JSON.stringify({ image: imageBase64 }), timeoutMs: 14000 });
    } catch { return null; }
  },

  sendPlateFeedback: async (payload: { image?: string; confirmed_plate: string; raw_ocr_text?: string; engine_used?: string; confidence?: number; was_corrected?: boolean; employee_id?: string }): Promise<void> => {
    try { await apiRequest('/work/plate-feedback', { method: 'POST', body: JSON.stringify(payload), timeoutMs: 8000 }); } catch {}
  },

  // Get delegate shift history (full month sessions)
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
