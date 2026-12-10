import axios, { AxiosError } from 'axios';
import { env, hasBackend } from '@/config/env';
import { handleSuperAdminMock } from '../mock/mockSuperAdminData';

/**
 * Super Admin Dedicated API Client.
 * Communicates with /api/superadmin/* with httpOnly cookies.
 * Automatically falls back to mock responses when hasBackend is false or when running on Vercel without a live backend.
 */
export const superAdminApiClient = axios.create({
  baseURL: env.apiBaseUrl ?? '',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  adapter: !hasBackend ? (config) => handleSuperAdminMock(config) : undefined,
});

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
