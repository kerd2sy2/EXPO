export interface ParsedExcelRow {
  serial: string;
  identifier: string;
  app: string;
  branch?: string;
  driver_name: string;
  ninja_orders: number;
  keeta_orders: number;
  toyo_orders: number;
  total_orders: number;
  plate_number: string;
  notes: string;
  is_duplicate: boolean;
  existing_count?: number;
}

export interface ExcelImportPreview {
  file_name: string;
  order_date: string;
  total_rows: number;
  total_orders: number;
  identifiers_count: number;
  identifiers: string[];
  drivers_count: number;
  drivers: string[];
  duplicates_count: number;
  has_duplicates: boolean;
  empty_identifiers_count?: number;
  warnings?: string[];
  rows: ParsedExcelRow[];
}

export interface ConfirmImportResponse {
  batch_id: string;
  imported_orders_count: number;
  skipped_count: number;
  replaced_count: number;
  total_orders: number;
  message: string;
}

export type AccountStatus = 'PRIMARY' | 'ACTIVE' | 'SUSPENDED_TEMP' | 'SUSPENDED_PERM';

export interface IdentifierPerformance {
  id: string;
  name: string;
  app_name?: string;
  branch?: string;
  code?: string;
  image_url?: string;
  driver_name?: string;
  today_orders: number;
  week_orders: number;
  month_orders: number;
  monthly_target: number;
  achievement_percent: number;
  daily_average: number;
  daily_required: number;
  remaining_days: number;
  status: 'TARGET_ACHIEVED' | 'ON_TRACK' | 'AT_RISK' | 'BEHIND_TARGET';
  projected_monthly_orders: number;
  estimated_achievement_date?: string;
  is_qualified: boolean;
  is_active: boolean;
  account_status?: AccountStatus;
  current_assigned_at?: string;
  current_employee_id?: string;
  current_employee_name?: string;
}

export interface IdentifierAssignmentLog {
  id: string;
  identifier_code: string;
  app_name: string;
  employee_id: string;
  employee_name: string;
  started_at: string;
  ended_at?: string;
  assigned_by?: string;
  notes?: string;
}

export interface IdentifierSessionLog {
  id: string;
  employee_id: string;
  employee_name: string;
  start_time: string;
  end_time?: string;
  orders_count: number;
  status: string;
}

export interface IdentifierHistoryResponse {
  code: string;
  app_name?: string;
  assignments: IdentifierAssignmentLog[];
  sessions: IdentifierSessionLog[];
}

export interface DriverContribution {
  driver_id: string;
  driver_name: string;
  orders: number;
  percentage: number;
  daily_orders?: Record<string, number>;
  days_active?: number;
}

export interface DayTrend {
  date: string;
  day: number;
  orders: number;
  target: number;
}

export interface IdentifierDetails {
  performance: IdentifierPerformance;
  drivers_breakdown: DriverContribution[];
  apps_breakdown: Record<string, number>;
  daily_timeline: DayTrend[];
  active_drivers_count: number;
}

export interface DriverDailyShift {
  identifier_name: string;
  app_name: string;
  orders_count: number;
  label: string;
}

export interface DriverPerformance {
  id: string;
  name: string;
  phone?: string;
  branch?: string;
  month_orders: number;
  today_orders: number;
  identifiers: string[];
  apps: string[];
  daily_orders?: Record<string, number>;
  daily_identifiers?: Record<string, string[]>;
  daily_shifts?: Record<string, DriverDailyShift[]>;
  daily_target?: number;
  days_active?: number;
}

export interface TargetAlertItem {
  id: string;
  identifier_id: string;
  identifier_name: string;
  alert_date: string;
  target_orders: number;
  actual_orders: number;
  deficit: number;
  is_resolved: boolean;
  created_at: string;
}

export interface TargetDashboardSummary {
  total_identifiers: number;
  target_achieved: number;
  on_track: number;
  at_risk: number;
  behind_target: number;
  total_month_orders: number;
  today_total_orders: number;
  daily_trend: DayTrend[];
  top_identifiers: IdentifierPerformance[];
  recent_alerts: TargetAlertItem[];
  current_month: string;
  days_elapsed: number;
  total_days_in_month: number;
  remaining_days: number;
}

export interface TargetSettings {
  default_monthly_target: number;
  default_daily_target: number;
}
