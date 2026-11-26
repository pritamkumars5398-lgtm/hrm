import axios, { AxiosError } from 'axios';
import { env } from '@/config/env';

/**
 * Super Admin Dedicated API Client.
 * Communicates with /api/superadmin/* with httpOnly cookies.
 */
export const superAdminApiClient = axios.create({
  baseURL: env.apiBaseUrl ?? '',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

superAdminApiClient.interceptors.response.use(
  (response) => {
    if (
      typeof response.data === 'string' &&
      response.data.trim().toLowerCase().startsWith('<!doctype html')
    ) {
      return Promise.reject(
        new Error(
          'API endpoint returned HTML instead of JSON. The backend service may be offline or misconfigured.',
        ),
      );
    }
    return response;
  },
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      const path = window.location.pathname;
      if (path.startsWith('/superadmin') && path !== '/superadmin/login' && path !== '/superadmin/reset-password') {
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
