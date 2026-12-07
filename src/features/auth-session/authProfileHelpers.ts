import { EmployeeProfile } from '../../types/delegate';

// In the unified app, all roles (driver, supervisor, custody, admin) are fully allowed to authenticate.
export const isAdminOrSupervisorRole = (_user: any): boolean => false;

export const hasManadeebAppPermission = (_user: any): boolean => true;

export const mergeEmployeeProfile = (
  base: Partial<EmployeeProfile> | null | undefined,
  fresh: EmployeeProfile
): EmployeeProfile =>
  ({
    ...(base || {}),
    ...fresh,
    is_admin: Boolean(fresh.is_admin),
    role: fresh.role || fresh.job_role || '',
    job_role: fresh.job_role || fresh.role || '',
    permissions: Array.isArray(fresh.permissions) ? fresh.permissions : [],
    app_permissions: fresh.app_permissions ?? undefined,
    motorcycle_number: fresh.motorcycle_number || base?.motorcycle_number || '',
    key_number: fresh.key_number || base?.key_number || '',
    national_id: fresh.national_id || base?.national_id || '',
    personal_image: fresh.personal_image || base?.personal_image || '',
    national_id_image: fresh.national_id_image || base?.national_id_image || '',
    driving_license_image: fresh.driving_license_image || base?.driving_license_image || '',
    passport_image: fresh.passport_image || base?.passport_image || '',
    vehicle_registration_image:
      fresh.vehicle_registration_image || base?.vehicle_registration_image || '',
    employee_number: fresh.employee_number || base?.employee_number || '',
    phone: fresh.phone || base?.phone || '',
    branch_name: fresh.branch_name || base?.branch_name || '',
  }) as EmployeeProfile;

export const mergeAfterAuthEmployee = (
  prev: EmployeeProfile | null,
  fresh: EmployeeProfile
): EmployeeProfile =>
  ({
    ...(prev || {}),
    ...fresh,
    is_admin: Boolean(fresh.is_admin),
    role: fresh.role || fresh.job_role || '',
    job_role: fresh.job_role || fresh.role || '',
    permissions: Array.isArray(fresh.permissions) ? fresh.permissions : [],
    app_permissions: fresh.app_permissions ?? undefined,
    personal_image: fresh.personal_image || prev?.personal_image || '',
    motorcycle_number: fresh.motorcycle_number || prev?.motorcycle_number || '',
    key_number: fresh.key_number || prev?.key_number || '',
    national_id: fresh.national_id || prev?.national_id || '',
    phone: fresh.phone || prev?.phone || '',
    branch_name: fresh.branch_name || prev?.branch_name || '',
  }) as EmployeeProfile;
