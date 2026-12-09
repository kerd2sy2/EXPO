import { logDebugError } from '../core/errorLogger';
import {
  API_BASE_URL,
  getStoredRefreshToken,
  getStoredToken,
  loadStoredRefreshToken,
  loadStoredToken,
  setAuthToken,
  triggerSessionExpired,
  getCurrentBranchId,
  getActiveBranchId,
  BranchItem,
} from './tokenAndBranchState';
import {
  getSavedCredentialsForBiometrics,
  isBiometricEnabled,
  saveLastCredentialsForBiometrics,
} from './biometricsStorage';

let refreshPromise: Promise<string | null> | null = null;

const inFlightGets = new Map<string, { promise: Promise<any>; startedAt: number }>();
const recentGetCache = new Map<string, { data: any; ts: number }>();
const FRESH_GET_TTL_MS = 3500;
const STALE_FALLBACK_MAX_MS = 10 * 60 * 1000;
const INFLIGHT_DEDUP_MAX_AGE_MS = 10000;
const REFRESH_TIMEOUT_MS = 10000;

export function clearApiGetCache() {
  recentGetCache.clear();
  inFlightGets.clear();
}

const xhrFetchFallback = (
  url: string,
  method: string,
  headers: Record<string, string>,
  body: any,
  timeoutMs: number
): Promise<{ ok: boolean; status: number; text: () => Promise<string> }> =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url, true);
    xhr.timeout = timeoutMs;
    Object.entries(headers).forEach(([k, v]) => {
      if (v !== undefined && v !== null) {
        xhr.setRequestHeader(k, String(v));
      }
    });
    xhr.onload = () => {
      const responseText = typeof xhr.responseText === 'string' ? xhr.responseText : '';
      resolve({
        ok: xhr.status >= 200 && xhr.status < 300,
        status: xhr.status,
        text: async () => responseText,
      });
    };
    xhr.onerror = () => reject(new Error('Network request failed (XHR)'));
    xhr.ontimeout = () => reject(new Error('Request timeout (XHR)'));
    xhr.onabort = () => reject(new Error('Request aborted (XHR)'));
    xhr.send(typeof body === 'string' || body instanceof FormData ? body : body ? JSON.stringify(body) : null);
  });

const fetchWithTimeout = async (url: string, init: RequestInit, timeoutMs: number): Promise<Response> => {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(id);
  }
};

export const refreshAuthToken = async (): Promise<string | null> => {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      let rToken = getStoredRefreshToken();
      if (!rToken) {
        rToken = await loadStoredRefreshToken();
      }
      if (!rToken) {
        rToken = getStoredToken() || (await loadStoredToken());
      }

      if (!rToken) {
        console.log('[Auth] No refresh token available to refresh session');
        return null;
      }

      let response = await fetchWithTimeout(
        `${API_BASE_URL}/auth/refresh`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ refresh_token: rToken }),
        },
        REFRESH_TIMEOUT_MS
      );

      if (response.status === 404) {
        const altUrl = API_BASE_URL.endsWith('/api/v1')
          ? `${API_BASE_URL}/refresh`
          : `${API_BASE_URL}/api/v1/refresh`;
        response = await fetchWithTimeout(
          altUrl,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({ refresh_token: rToken }),
          },
          REFRESH_TIMEOUT_MS
        );
      }

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        if (__DEV__) {
          console.warn('[Auth] Token refresh failed with status', response.status, errData);
        }
        if (response.status === 401 || response.status === 403) {
          triggerSessionExpired();
        }
        return null;
      }

      const data = await response.json();
      const newAccess = data?.access_token || data?.token;
      if (newAccess) {
        const newRefresh = data?.refresh_token || newAccess;
        await setAuthToken(newAccess, newRefresh);

        const bioOn = await isBiometricEnabled();
        if (bioOn) {
          const saved = await getSavedCredentialsForBiometrics();
          if (saved) {
            await saveLastCredentialsForBiometrics(
              saved.nationalId,
              newAccess,
              saved.user,
              newRefresh
            );
          }
        }
        return newAccess;
      }
      return null;
    } catch (e: any) {
      console.error('[Auth] Exception during refreshAuthToken:', e);
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit & { timeoutMs?: number; retries?: number } = {}
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const defaultRetries = method === 'GET' ? 2 : 0;
  const defaultTimeout = __DEV__ ? 30000 : 20000;
  const { timeoutMs = defaultTimeout, retries = defaultRetries, ...fetchOptions } = options;
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const branchForKey =
    ((fetchOptions.headers as Record<string, string>)?.['X-Branch-ID'] ||
      getActiveBranchId() ||
      getCurrentBranchId() ||
      '').trim();
  const rawTok = getStoredToken() || '';
  const userScopeForKey = rawTok ? rawTok.slice(-16) : 'anon';
  const cleanUrlForCache = url.replace(/([?&])_t=\d+&?/g, '$1').replace(/[?&]$/, '');
  const cacheKey = `${userScopeForKey}|${branchForKey}|${cleanUrlForCache}`;

  // Mutating requests invalidate stale GET cache so subsequent reads see fresh server state
  if (method !== 'GET') {
    recentGetCache.clear();
  } else {
    const cached = recentGetCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < FRESH_GET_TTL_MS) {
      return cached.data as T;
    }
    const existing = inFlightGets.get(cacheKey);
    if (existing && Date.now() - existing.startedAt < INFLIGHT_DEDUP_MAX_AGE_MS) {
      return existing.promise as Promise<T>;
    }
  }

  const executeRequest = async (): Promise<T> => {
    let lastError: any = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
      let token = getStoredToken();
      if (!token) {
        token = await loadStoredToken();
      }

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(fetchOptions.headers as Record<string, string>),
      };

      if (token) {
        const cleanToken = String(token).replace(/[^\x21-\x7E]/g, '').trim();
        if (cleanToken) headers['Authorization'] = `Bearer ${cleanToken}`;
      }

      const branchHeaderId = getActiveBranchId() || getCurrentBranchId();
      if (branchHeaderId && !headers['X-Branch-ID']) {
        const cleanBranch = String(branchHeaderId).replace(/[^\x21-\x7E]/g, '').trim();
        if (cleanBranch) headers['X-Branch-ID'] = cleanBranch;
      }

      const startedAt = Date.now();
      const controller = new AbortController();
      // Give Expo fetch up to 12s before falling back to XMLHttpRequest if it hangs on Android mobile data
      const fetchTimeoutMs = Math.min(timeoutMs, 12000);
      const timeoutId = setTimeout(() => {
        controller.abort();
      }, fetchTimeoutMs);

      try {
        let response: { ok: boolean; status: number; text: () => Promise<string> };
        try {
          response = await fetch(url, {
            ...fetchOptions,
            headers,
            signal: fetchOptions.signal || controller.signal,
          });
        } catch (fetchErr: any) {
          clearTimeout(timeoutId);
          const msg = String(fetchErr?.message || '').toLowerCase();
          const isFetchHangOrCancel =
            fetchErr?.name === 'AbortError' ||
            msg.includes('canceled') ||
            msg.includes('cancelled') ||
            msg.includes('abort') ||
            msg.includes('fetch failed') ||
            msg.includes('network');
          if (!fetchOptions.signal?.aborted && isFetchHangOrCancel) {
            const remainingMs = Math.max(15000, timeoutMs - (Date.now() - startedAt));
            response = await xhrFetchFallback(url, method, headers, fetchOptions.body, remainingMs);
          } else {
            throw fetchErr;
          }
        }

        const isAuthEndpoint =
          endpoint.includes('/login') ||
          endpoint.includes('/auth/login') ||
          endpoint.includes('/refresh') ||
          endpoint.includes('/auth/refresh') ||
          endpoint.includes('/auth/verify-otp');

        if (response.status === 401 && !isAuthEndpoint) {
          const newToken = await refreshAuthToken();
          if (newToken) {
            headers['Authorization'] = `Bearer ${newToken}`;
            response = await fetch(url, {
              ...fetchOptions,
              headers,
              signal: fetchOptions.signal || controller.signal,
            });
          }
          if (!newToken || response.status === 401) {
            triggerSessionExpired();
          }
        }

        const text = await response.text();
        let data: any;
        try {
          data = text ? JSON.parse(text) : {};
        } catch {
          data = { message: text };
        }

        if (!response.ok) {
          const errorMsg = data?.error || data?.message || `خطأ في الخادم (${response.status})`;
          if (response.status >= 500 || response.status === 401) {
            logDebugError('API_NETWORK', `[API ${response.status}] ${endpoint}: ${errorMsg}`, undefined, {
              url,
              status: response.status,
              endpoint,
            }).catch(() => {});
          }
          const apiErr: any = new Error(errorMsg);
          apiErr.status = response.status;
          apiErr.data = data;
          throw apiErr;
        }

        if (method === 'GET') {
          recentGetCache.set(cacheKey, { data, ts: Date.now() });
        }
        return data;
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
          await new Promise((resolve) => setTimeout(resolve, (attempt + 1) * 700));
          continue;
        }

        if (isNetworkOrAbort) {
          // Serve last-known-good cached GET data instead of blanking out the UI
          if (method === 'GET') {
            const stale = recentGetCache.get(cacheKey);
            if (stale && Date.now() - stale.ts < STALE_FALLBACK_MAX_MS) {
              return stale.data as T;
            }
          }
          if (__DEV__) {
            console.warn(`[apiRequest] FAILED ${method} ${url}:`, err?.name, err?.message);
          }
          logDebugError('API_NETWORK', `انقطاع اتصال أثناء استدعاء ${endpoint}`, err?.stack, {
            url,
            endpoint,
            attempt,
          }).catch(() => {});
          throw new Error('تعذر الاتصال بالخادم، يرجى التحقق من اتصال الإنترنت والمحاولة مجدداً.');
        }
        throw err;
      } finally {
        clearTimeout(timeoutId);
      }
    }

    throw lastError;
  };

  if (method === 'GET') {
    const entry = {
      startedAt: Date.now(),
      promise: executeRequest().finally(() => {
        if (inFlightGets.get(cacheKey) === entry) {
          inFlightGets.delete(cacheKey);
        }
      }),
    };
    inFlightGets.set(cacheKey, entry);
    return entry.promise;
  }

  return executeRequest();
}

export const fetchBranches = async (): Promise<BranchItem[]> => {
  try {
    const res = await apiRequest<{ data: BranchItem[] }>('/branches');
    if (res?.data && Array.isArray(res.data) && res.data.length > 0) return res.data;
  } catch (err) {
    console.warn('Failed to fetch branches from API, using fallback branches', err);
  }
  return [
    { id: '0b52c83c-4a37-4950-8040-fcb00fa718b3', name: 'الفرع الأول' },
    { id: '33b1e65f-074c-4c51-af38-32e13c1fb9a6', name: 'الفرع الثاني' },
  ];
};
