import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'

/**
 * Client-side guard only — it stops a signed-out person landing on a screen that
 * assumes a session, nothing more. The real protection is the backend refusing
 * requests without a valid JWT, which arrives with that §4 item.
 */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const requiresPasswordReset = useAuthStore((s) => s.user?.requiresPasswordReset ?? false)
  const location = useLocation()

  if (!isAuthenticated) {
    const nextPath = `${location.pathname}${location.search}`
    return <Navigate to={`/login?next=${encodeURIComponent(nextPath)}`} replace state={{ from: location.pathname }} />
  }

  if (requiresPasswordReset && location.pathname !== '/reset-password') {
    return <Navigate to="/reset-password" replace />
  }

  return <>{children}</>
}
