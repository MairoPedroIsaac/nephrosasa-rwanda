/**
 * All requests to the backend.
 *
 * They go to /api on this website, and next.config.ts passes them on to the
 * backend. The login therefore stays in HttpOnly cookies that no script,
 * including this one, can read.
 */
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { t, tServer } from './i18n';
import { clearStoredUser } from './session';

const apiClient = axios.create({
  baseURL: '/api',
  // The backend refuses changes without this header, which other websites cannot send
  headers: { 'X-NephroSasa-Client': 'web' },
  // The free server can take about a minute to wake up
  timeout: 70000,
});

let refreshing: Promise<unknown> | null = null;
let refreshedAt = 0;

type Request = InternalAxiosRequestConfig & { sentAt?: number; retried?: boolean };

apiClient.interceptors.request.use((request: Request) => {
  request.sentAt = Date.now();
  return request;
});

/** Get new login cookies. Only one refresh runs at a time, across all open tabs. */
const refreshSession = () => {
  const refresh = () => apiClient.post('/auth/refresh/');
  refreshing ??= (navigator.locks ? navigator.locks.request('ns-refresh', refresh) : refresh()).finally(() => {
    refreshing = null;
  });
  return refreshing;
};

const NO_REFRESH = ['/auth/login/', '/auth/refresh/', '/auth/register/', '/auth/logout/', '/auth/password-reset/', '/auth/verify-email/'];
const skipsRefresh = (url = '') => NO_REFRESH.some((path) => url.startsWith(path)) && url !== '/auth/verify-email/send/';

apiClient.interceptors.response.use(undefined, async (error: AxiosError) => {
  const request = error.config as Request | undefined;
  if (error.response?.status !== 401 || !request || request.retried || skipsRefresh(request.url)) {
    return Promise.reject(error);
  }
  request.retried = true;
  // Another request may have renewed the login while this one was on its way
  if ((request.sentAt ?? 0) < refreshedAt) return apiClient(request);
  try {
    await refreshSession();
    refreshedAt = Date.now();
  } catch (refreshError) {
    // Only a clear "no" ends the session. A lost connection does not.
    if (axios.isAxiosError(refreshError) && refreshError.response?.status === 401) {
      clearStoredUser();
      window.location.assign('/en/login');
    }
    return Promise.reject(error);
  }
  return apiClient(request);
});

/** The message to show for a failed request. The server sends { error }, { detail } or { field: ["message"] }. */
export const errorMessage = (error: unknown, fallback: string): string => {
  const response = axios.isAxiosError(error) ? error.response : undefined;
  if (!response || response.status >= 500) return fallback;
  if (response.status === 429 && !response.data?.error) return t('Too many tries. Please wait a while and try again.');
  const data = response.data;
  if (!data || typeof data !== 'object') return fallback;
  const first = data.error ?? data.detail ?? Object.values(data).flat()[0];
  return typeof first === 'string' ? tServer(first) : fallback;
};

export default apiClient;
