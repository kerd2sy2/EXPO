import { apiRequest } from '../../services/api';

export type GroceryTransactionType = 'PURCHASE' | 'PAYMENT';

export interface GroceryTransactionItem {
  id: string;
  branch_id?: string | null;
  type: GroceryTransactionType;
  amount: number;
  payment_method?: 'cash' | 'transfer' | string;
  description?: string;
  image_url?: string;
  date: string;
  created_by_id?: string;
  created_by_name?: string;
  created_by_role?: string;
  created_at: string;
  updated_at: string;
}

export interface GrocerySummary {
  total_purchases: number;
  total_payments: number;
  balance_owed: number;
  transaction_count: number;
}

export interface GroceryListResponse {
  summary: GrocerySummary;
  transactions: GroceryTransactionItem[];
}

export interface CreateGroceryPayload {
  type: GroceryTransactionType;
  amount: number;
  payment_method?: 'cash' | 'transfer';
  description?: string;
  image_url?: string;
  date?: string;
}

export interface UpdateGroceryPayload {
  type?: GroceryTransactionType;
  amount?: number;
  payment_method?: 'cash' | 'transfer';
  description?: string;
  image_url?: string;
  date?: string;
}

const DEFAULT_GROCERY_OWNER_ID = '3535e257-a826-4421-9537-e4d1728780f2';

function parseUserPermissions(user: any): string[] {
  if (!user) return [];
  if (Array.isArray(user.permissions)) {
    return user.permissions.map((p: any) => String(p || '').trim().toLowerCase()).filter(Boolean);
  }
  if (typeof user.permissions === 'string') {
    const raw = user.permissions.trim();
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((p: any) => String(p || '').trim().toLowerCase()).filter(Boolean);
      }
    } catch {
      return raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    }
  }
  return [];
}

function isExecutiveUser(user: any): boolean {
  if (!user) return false;
  if (user.is_super_admin) return true;
  const role = String(user.role || user.job_role || user.role_name || '').toUpperCase();
  return role === 'SUPER_ADMIN' || role === 'SUPERADMIN' || role === 'OWNER' || role === 'GENERAL_MANAGER';
}

function isDefaultGroceryOwner(user: any): boolean {
  const id = String(user?.id || '').trim().toLowerCase();
  const empId = String(user?.employee_id || '').trim().toLowerCase();
  return id === DEFAULT_GROCERY_OWNER_ID || empId === DEFAULT_GROCERY_OWNER_ID;
}

/**
 * Checks whether the signed-in supervisor or mandob can access the Grocery Ledger.
 * Strict opt-in: no generic SUPERVISOR/ADMIN fallback.
 */
export const hasGroceryPermission = (user: any): boolean => {
  if (!user) return false;
  if (isExecutiveUser(user) || isDefaultGroceryOwner(user)) return true;

  const perms = parseUserPermissions(user);
  if (perms.length === 1 && perms[0] === '*') return true;
  return perms.includes('grocery.access') || perms.includes('grocery.manage') || perms.includes('apps.grocery');
};

/**
 * Checks whether the signed-in user can edit or delete grocery transactions.
 */
export const hasGroceryManagePermission = (user: any): boolean => {
  if (!user) return false;
  if (isExecutiveUser(user) || isDefaultGroceryOwner(user)) return true;

  const perms = parseUserPermissions(user);
  if (perms.length === 1 && perms[0] === '*') return true;
  return perms.includes('grocery.manage');
};

export const groceryService = {
  list: async (typeFilter?: '' | 'PURCHASE' | 'PAYMENT', branchId?: string): Promise<GroceryListResponse> => {
    const params: string[] = [`_t=${Date.now()}`];
    if (typeFilter) params.push(`type=${encodeURIComponent(typeFilter)}`);
    if (branchId) params.push(`branch_id=${encodeURIComponent(branchId)}`);
    const res = await apiRequest(`/grocery?${params.join('&')}`, { method: 'GET' });
    return {
      summary: res?.summary || { total_purchases: 0, total_payments: 0, balance_owed: 0, transaction_count: 0 },
      transactions: Array.isArray(res?.transactions) ? res.transactions : [],
    };
  },

  create: async (payload: CreateGroceryPayload): Promise<GroceryTransactionItem> => {
    return apiRequest('/grocery', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update: async (id: string, payload: UpdateGroceryPayload): Promise<GroceryTransactionItem> => {
    return apiRequest(`/grocery/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  remove: async (id: string): Promise<void> => {
    await apiRequest(`/grocery/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};
