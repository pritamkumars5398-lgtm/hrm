import axios, { AxiosError, type AxiosResponse } from 'axios'
import { env } from '@/config/env'

/**
 * The JWT is set as an httpOnly cookie. That cookie is third-party when the
 * app and API are different `*.vercel.app` hosts (vercel.app is a public
 * suffix), and Chrome drops it. Login responses also expose the same JWT on
 * `X-Auth-Token`. We keep that copy for the tab and send it as a Bearer
 * token, which the API already accepts. The cookie still works for same-site
 * deployments.
 */
const AUTH_TOKEN_KEY = 'keystone.authToken'

export function rememberAuthToken(token: string | null | undefined): void {
  if (typeof window === 'undefined' || !token?.trim()) return
  try {
    sessionStorage.setItem(AUTH_TOKEN_KEY, token.trim())
  } catch {
    // Private mode can refuse storage. The cookie path still applies.
  }
}

export function clearAuthToken(): void {
  if (typeof window === 'undefined') return
  try {
    sessionStorage.removeItem(AUTH_TOKEN_KEY)
  } catch {
    // Nothing to clear.
  }
}

function readAuthToken(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const token = sessionStorage.getItem(AUTH_TOKEN_KEY)
    return token?.trim() ? token : null
  } catch {
    return null
  }
}

function tokenFromAuthHeader(response: AxiosResponse): string | null {
  const headers = response.headers as { get?: (name: string) => unknown }
  const fromGetter = typeof headers.get === 'function' ? headers.get('x-auth-token') : undefined
  const raw = fromGetter ?? (response.headers as Record<string, unknown>)['x-auth-token']
  return typeof raw === 'string' && raw.trim() ? raw.trim() : null
}

/**
 * `withCredentials` still sends the httpOnly cookie when the browser allows
 * it. The Bearer header covers the cross-site Vercel deployment.
 */
export const apiClient = axios.create({
  baseURL: env.apiBaseUrl ?? undefined,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

/**
 * Registered by the app's bootstrap (main.tsx / App.tsx) so the interceptor
 * below can read the active workspace without importing authStore directly
 * (which would create a circular dependency: apiClient → authStore → authService → apiClient).
 */
let _getActiveOrgId: (() => string | null | undefined) | null = null

export function registerWorkspaceGetter(fn: () => string | null | undefined): void {
  _getActiveOrgId = fn
}

/**
 * Request interceptor — attaches the active workspace ID so the backend's
 * PermissionsGuard can resolve the caller's membership and permissions without
 * that information living in the JWT.
 */
apiClient.interceptors.request.use((config) => {
  const activeOrganizationId = _getActiveOrgId?.()
  if (activeOrganizationId) {
    config.headers['X-Workspace-Id'] = activeOrganizationId
  }
  const impersonationToken = typeof window !== 'undefined' ? sessionStorage.getItem('keystone_impersonation_token') : null
  if (impersonationToken) {
    config.headers['Authorization'] = `Bearer ${impersonationToken}`
  } else {
    const token = readAuthToken()
    if (token) config.headers['Authorization'] = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => {
    rememberAuthToken(tokenFromAuthHeader(response))
    if (typeof response.data === 'string' && response.data.trim().toLowerCase().startsWith('<!doctype html')) {
      return Promise.reject(new Error('API endpoint returned HTML instead of JSON. Backend service may not be running.'))
    }
    return response
  },
  async (error) => {
    if (error.response?.status === 401) {
      const path = window.location.pathname
      if (path !== '/login' && path !== '/signup' && path !== '/' && !path.startsWith('/superadmin')) {
        clearAuthToken()
        try {
          const { useAuthStore } = await import('@/features/auth/store/authStore')
          useAuthStore.getState().clearSession()
        } catch {
          localStorage.removeItem('keystone.session')
        }
        const nextPath = `${window.location.pathname}${window.location.search}`
        window.location.href = `/login?reason=expired&next=${encodeURIComponent(nextPath)}`
      }
    }
    return Promise.reject(error)
  }
)

type ApiErrorBody = {
  message?: string | string[]
  error?: string
}

/**
 * Turns an axios failure into the single, displayable sentence a form can show.
 * NestJS returns validation failures as an array of messages.
 */
export function apiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof AxiosError) {
    const body = error.response?.data as ApiErrorBody | undefined
    const message = body?.message

    if (Array.isArray(message) && message.length > 0) return message[0]!
    if (typeof message === 'string' && message) return message

    if (!error.response) {
      return 'Could not reach the server. Is the backend running?'
    }
  } else if (error instanceof Error && error.message) {
    return error.message
  }

  return fallback
}
