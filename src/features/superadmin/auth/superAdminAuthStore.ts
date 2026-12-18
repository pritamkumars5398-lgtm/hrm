import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { hasBackend } from '@/config/env';
import {
  clearSuperAdminToken,
  rememberSuperAdminToken,
  superAdminApiClient,
  superAdminErrorMessage,
} from '../services/superAdminApiClient';

export type PlatformRole = 'platform_owner' | 'support' | 'billing' | 'owner';

export interface SuperAdminUser {
  id: string;
  email: string;
  name: string;
  role: PlatformRole;
  createdAt?: string;
}

export interface LoginResult {
  user?: SuperAdminUser;
  requires2FA?: boolean;
  tempToken?: string;
}

interface SuperAdminAuthState {
  user: SuperAdminUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<LoginResult>;
  verify2FA: (tempToken: string, code: string) => Promise<SuperAdminUser>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<SuperAdminUser | null>;
  forgotPassword: (email: string) => Promise<{ message: string }>;
  resetPassword: (token: string, password: string) => Promise<{ message: string }>;
  clearSession: () => void;
  setError: (err: string | null) => void;
}

export const useSuperAdminAuthStore = create<SuperAdminAuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const res = await superAdminApiClient.post<{
            user: SuperAdminUser;
            token?: string;
            requires2FA?: boolean;
            tempToken?: string;
          }>('/api/superadmin/auth/login', { email, password });

          if (res.data.requires2FA && res.data.tempToken) {
            set({ isLoading: false });
            return {
              requires2FA: true,
              tempToken: res.data.tempToken,
              user: res.data.user,
            };
          }

          const user = res.data.user;
          rememberSuperAdminToken(res.data.token);
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
          return { user };
        } catch (err) {
          const msg = superAdminErrorMessage(
            err,
            'Unable to sign in to Keystone Super Admin. Check your credentials.',
          );
          set({ isLoading: false, error: msg });
          throw new Error(msg);
        }
      },

      verify2FA: async (tempToken: string, code: string) => {
        set({ isLoading: true, error: null });
        try {
          const res = await superAdminApiClient.post<{
            user: SuperAdminUser;
            token?: string;
          }>('/api/superadmin/auth/verify-2fa', { tempToken, code });

          const user = res.data.user;
          rememberSuperAdminToken(res.data.token);
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
          return user;
        } catch (err) {
          const msg = superAdminErrorMessage(
            err,
            'Invalid two-factor authentication code or backup code.',
          );
          set({ isLoading: false, error: msg });
          throw new Error(msg);
        }
      },

      logout: async () => {
        try {
          await superAdminApiClient.post('/api/superadmin/auth/logout');
        } catch {
          // ignore network failure on logout
        } finally {
          get().clearSession();
        }
      },

      checkAuth: async () => {
        try {
          const res = await superAdminApiClient.get<SuperAdminUser>(
            '/api/superadmin/auth/me',
          );
          const user = res.data;
          if (user && user.email) {
            set({
              user,
              isAuthenticated: true,
              error: null,
            });
            return user;
          }
          if (!hasBackend && get().user) {
            set({ isAuthenticated: true, error: null });
            return get().user;
          }
          get().clearSession();
          return null;
        } catch {
          if (!hasBackend && get().user) {
            set({ isAuthenticated: true, error: null });
            return get().user;
          }
          get().clearSession();
          return null;
        }
      },

      forgotPassword: async (email: string) => {
        set({ isLoading: true, error: null });
        try {
          const res = await superAdminApiClient.post<{ message: string }>(
            '/api/superadmin/auth/forgot-password',
            { email },
          );
          set({ isLoading: false });
          return res.data;
        } catch (err) {
          const msg = superAdminErrorMessage(
            err,
            'Failed to request password reset link.',
          );
          set({ isLoading: false, error: msg });
          throw new Error(msg);
        }
      },

      resetPassword: async (token: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const res = await superAdminApiClient.post<{ message: string }>(
            '/api/superadmin/auth/reset-password',
            { token, password },
          );
          set({ isLoading: false });
          return res.data;
        } catch (err) {
          const msg = superAdminErrorMessage(
            err,
            'Failed to reset password. The link may have expired.',
          );
          set({ isLoading: false, error: msg });
          throw new Error(msg);
        }
      },

      clearSession: () => {
        clearSuperAdminToken()
        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
          error: null,
        });
      },

      setError: (error: string | null) => set({ error }),
    }),
    {
      name: 'keystone_superadmin_session',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
