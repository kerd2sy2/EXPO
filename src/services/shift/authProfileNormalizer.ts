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

export function buildAdminProfileFromMe(u: any, cached: EmployeeProfile | null): EmployeeProfile {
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

  return {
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
}
