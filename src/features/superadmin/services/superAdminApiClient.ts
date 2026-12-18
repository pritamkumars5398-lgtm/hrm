import axios, { AxiosError } from 'axios';
import { env, hasBackend } from '@/config/env';
import { handleSuperAdminMock } from '../mock/mockSuperAdminData';

/**
 * Super Admin API client. Falls back to mock data when no backend is configured.
 * The platform JWT cookie is third-party on `*.vercel.app`, so login's token
 * is kept for this tab and sent as a Bearer token.
 */
const SUPERADMIN_TOKEN_KEY = 'keystone.superadminToken'

export function rememberSuperAdminToken(token: string | null | undefined): void {
  if (typeof window === 'undefined' || !token?.trim()) return
  try {
    sessionStorage.setItem(SUPERADMIN_TOKEN_KEY, token.trim())
  } catch {
    // Private mode can refuse storage.
  }
}

export function clearSuperAdminToken(): void {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.removeItem(SUPERADMIN_TOKEN_KEY)
  } catch {
    // Nothing to clear.
  }
}

function readSuperAdminToken(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const token = sessionStorage.getItem(SUPERADMIN_TOKEN_KEY)
    return token?.trim() ? token : null
  } catch {
    return null
  }
}

export const superAdminApiClient = axios.create({
  baseURL: env.apiBaseUrl ?? '',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  adapter: !hasBackend ? (config) => handleSuperAdminMock(config) : undefined,
});

superAdminApiClient.interceptors.request.use((config) => {
  const token = readSuperAdminToken()
  if (token) config.headers['Authorization'] = `Bearer ${token}`
  return config
})

superAdminApiClient.interceptors.response.use(
  (response) => {
    if (
      typeof response.data === 'string' &&
      response.data.trim().toLowerCase().startsWith('<!doctype html')
    ) {
      // If server returned index.html SPA fallback, intercept and serve mock data
      return handleSuperAdminMock(response.config);
    }
    return response;
  },
  async (error: AxiosError) => {
    const status = error.response?.status;
    const config = error.config;

    // If endpoint is not found or not allowed on Vercel (404/405), or serverless HTML was returned, serve mock data
    if (config && (status === 404 || status === 405 || !error.response || (typeof error.response.data === 'string' && error.response.data.includes('<!DOCTYPE')))) {
      try {
        return await handleSuperAdminMock(config);
      } catch (mockErr) {
        return Promise.reject(mockErr);
      }
    }

    if (status === 401) {
      const path = window.location.pathname;
      if (path.startsWith('/superadmin') && path !== '/superadmin/login' && path !== '/superadmin/reset-password') {
        clearSuperAdminToken()
        try {
          const { useSuperAdminAuthStore } = await import(
            '../auth/superAdminAuthStore'
          );
          useSuperAdminAuthStore.getState().clearSession();
        } catch {
          localStorage.removeItem('keystone_superadmin_session');
        }
        window.location.href = '/superadmin/login';
      }
    }
    return Promise.reject(error);
  },
);

type ApiErrorBody = {
  message?: string | string[];
  error?: string;
};

export function superAdminErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ApiErrorBody | undefined;
    if (data?.message) {
      if (Array.isArray(data.message)) {
        return data.message.join('. ');
      }
      return data.message;
    }
    if (data?.error) {
      return data.error;
    }
    if (error.message && !error.response) {
      return error.message;
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}
