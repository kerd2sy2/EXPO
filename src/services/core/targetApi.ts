import { API_BASE_URL, getStoredToken, loadStoredToken, refreshAuthToken, triggerSessionExpired } from '../api';
import { logDebugError } from './errorLogger';
import {
  IdentifierPerformance,
  IdentifierHistoryResponse,
} from '../../types/target';

const getHeaders = async (isMultipart = false): Promise<Record<string, string>> => {
  let token = getStoredToken();
  if (!token) {
    token = await loadStoredToken();
  }
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (!isMultipart) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
};

async function targetFetch(
  url: string,
  options: RequestInit = {},
  timeoutMs = 35000,
  retries = 1
): Promise<Response> {
  let lastError: any = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let token = getStoredToken();
    if (!token) {
      token = await loadStoredToken();
    }

    const existingHeaders = (options.headers || {}) as Record<string, string>;
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...existingHeaders,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      let res = await fetch(url, {
        ...options,
        headers,
        signal: options.signal || controller.signal,
      });

      // Intercept 401 and attempt automatic token refresh
      if (res.status === 401) {
        console.log(`[targetFetch] 401 Unauthorized for ${url}, attempting auto-refresh...`);
        const newToken = await refreshAuthToken();
        if (newToken) {
          headers['Authorization'] = `Bearer ${newToken}`;
          res = await fetch(url, {
            ...options,
            headers,
            signal: options.signal || controller.signal,
          });
        } else {
          // Token expired and no valid refresh token available - notify app to prompt login
          triggerSessionExpired();
        }
      }

      if (!res.ok && (res.status === 401 || res.status >= 500)) {
        try {
          const clone = res.clone();
          clone.json().then((body) => {
            logDebugError(
              'API_NETWORK',
              `[Target API ${res.status}] ${url}: ${body?.error || body?.message || 'Server error'}`,
              undefined,
              { url, status: res.status, body }
            ).catch(() => {});
          }).catch(() => {});
        } catch {}
      }

      return res;
    } catch (err: any) {
      lastError = err;
      const errMsg = (err?.message || '').toLowerCase();
      const isNetworkOrAbort =
        err?.name === 'AbortError' ||
        errMsg.includes('canceled') ||
        errMsg.includes('cancelled') ||
        errMsg.includes('abort') ||
        errMsg.includes('timeout') ||
        errMsg.includes('fetch failed') ||
        errMsg.includes('network request failed');

      if (attempt < retries && isNetworkOrAbort) {
        await new Promise((resolve) => setTimeout(resolve, 800));
        continue;
      }

      if (isNetworkOrAbort) {
        logDebugError('API_NETWORK', `تعذر الاتصال بخادم التارچت: ${url}`, err?.stack, { url }).catch(() => {});
        throw new Error('تعذر الاتصال بخادم التارچت، يرجى التحقق من اتصال الإنترنت والمحاولة مجدداً.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError;
}

export const targetApi = {
  // 1. Identifiers List
  listIdentifiers: async (params?: {
    search?: string;
    status?: string;
    month?: string;
    startDate?: string;
    endDate?: string;
    branch?: string;
  }): Promise<IdentifierPerformance[]> => {
    const q = new URLSearchParams();
    if (params?.search) q.append('search', params.search);
    if (params?.status) q.append('status', params.status);
    if (params?.month) q.append('month', params.month);
    if (params?.startDate) q.append('start_date', params.startDate);
    if (params?.endDate) q.append('end_date', params.endDate);
    if (params?.branch && params.branch !== 'all') q.append('branch', params.branch);

    const res = await targetFetch(`${API_BASE_URL}/target/identifiers?${q.toString()}`, {
      headers: await getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'فشل في جلب قائمة المعرفين');
    }
    const data = await res.json().catch(() => []);
    return Array.isArray(data) ? data : [];
  },

  // 2. Identifier Custody & Shift History (Day & Hour timeline)
  getIdentifierHistory: async (code: string, app?: string): Promise<IdentifierHistoryResponse> => {
    const q = new URLSearchParams();
    q.append('code', code);
    if (app) q.append('app', app);
    const res = await targetFetch(`${API_BASE_URL}/target/identifiers/history?${q.toString()}`, {
      headers: await getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'فشل في جلب سجل المعرف');
    }
    return res.json();
  },

  // 4. Create Identifier (Admin only)
  createIdentifier: async (data: {
    name: string;
    code?: string;
    app_name?: string;
    monthly_target?: number;
    daily_target?: number;
  }): Promise<any> => {
    const res = await targetFetch(`${API_BASE_URL}/target/identifiers`, {
      method: 'POST',
      headers: await getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'فشل في إضافة المعرف');
    }
    return res.json();
  },

  // 4. Link / Unlink Identifier Employee
  linkIdentifierEmployee: async (idOrCode: string, employeeId: string | null): Promise<any> => {
    const res = await targetFetch(`${API_BASE_URL}/target/identifiers/${encodeURIComponent(idOrCode)}/link-employee`, {
      method: 'PATCH', headers: await getHeaders(), body: JSON.stringify({ employee_id: employeeId || '' }),
    });
    if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.error || 'فشل في تحديث ربط المندوب'); }
    return res.json();
  },
};
