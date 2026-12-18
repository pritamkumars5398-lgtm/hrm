import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ShieldOff, Sparkles, CheckCircle2 } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { canAccess, hasPermission, type ModuleKey } from '@/shared/config/navigation'
import { tenantBillingService } from '@/services/tenantBillingService'

/**
 * Guards a module route against a role that should not reach it. Hiding the
 * sidebar link is presentation; this is the check that matters when someone
 * types the URL.
 *
 * Still client-side — the authoritative version is the backend refusing the
 * request. That arrives with each module's real API in Phase 2.
 */
export default function RequireModule({
  module,
  ownerOnly,
  allowedRoles,
  permission,
  children,
}: {
  module?: ModuleKey
  ownerOnly?: boolean
  allowedRoles?: Array<'OWNER' | 'HR' | 'MANAGER' | 'EMPLOYEE'>
  /** The page opens only if the user holds at least one of these keys. */
  permission?: string | string[]
  children: ReactNode
}) {
  const user = useAuthStore((s) => s.user)
  const [requestingUpgrade, setRequestingUpgrade] = useState(false)
  const [upgradeSuccess, setUpgradeSuccess] = useState(false)
  const [upgradeError, setUpgradeError] = useState<string | null>(null)

  if (!user) return null

  // Only full access counts as owner — a role label or job title does not.
  const isOwner = user.permissions.includes('*')
  const neededKeys = permission === undefined ? [] : Array.isArray(permission) ? permission : [permission]
  const lacksPermission = neededKeys.length > 0 && !neededKeys.some((key) => hasPermission(user.permissions, key))

  const handleRequestUpgrade = async () => {
    try {
      setRequestingUpgrade(true)
      setUpgradeError(null)
      await tenantBillingService.requestUpgrade('gold', `Unlock request for module: ${module || 'enterprise module'}`)
      setUpgradeSuccess(true)
    } catch {
      setUpgradeError('We could not send the upgrade request. Please try again.')
    } finally {
      setRequestingUpgrade(false)
    }
  }

  if (ownerOnly && !isOwner) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="max-w-sm text-center">
          <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-clay/10 text-clay">
            <ShieldOff size={20} className="text-clay" aria-hidden="true" />
          </span>

          <h1 className="font-display mt-5 text-xl font-semibold tracking-[-0.01em] text-ink">
            Owner Access Only
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            This workspace section is restricted exclusively to organization owners.
          </p>

          <Link
            to="/dashboard"
            className="mt-6 inline-flex text-[14px] font-medium text-pine hover:text-pine-deep"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    )
  }

  if (allowedRoles && !allowedRoles.includes(user.role) && !isOwner) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="max-w-sm text-center">
          <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-wash">
            <ShieldOff size={18} className="text-muted" aria-hidden="true" />
          </span>

          <h1 className="font-display mt-5 text-xl font-semibold tracking-[-0.01em]">
            You don't have access to this
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            Your role ({user.role}) does not have permission to access this page.
          </p>

          <Link
            to="/dashboard"
            className="mt-6 inline-flex text-[14px] font-medium text-pine hover:text-pine-deep"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    )
  }

  if (lacksPermission) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="max-w-sm text-center">
          <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-wash">
            <ShieldOff size={18} className="text-muted" aria-hidden="true" />
          </span>

          <h1 className="font-display mt-5 text-xl font-semibold tracking-[-0.01em]">
            You don't have access to this
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            Ask an owner or admin if you need this page.
          </p>

          <Link
            to="/dashboard"
            className="mt-6 inline-flex text-[14px] font-medium text-pine hover:text-pine-deep"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    )
  }

  if (module && !canAccess(user.permissions, module)) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="max-w-sm text-center">
          <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-wash">
            <ShieldOff size={18} className="text-muted" aria-hidden="true" />
          </span>

          <h1 className="font-display mt-5 text-xl font-semibold tracking-[-0.01em]">
            You don't have access to this
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            Your role doesn't include this module. If you think that's wrong, ask an owner or admin
            to update your permissions, or request an upgrade if this feature belongs to a higher plan tier.
          </p>

          <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
            {isOwner && (
              upgradeSuccess ? (
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 py-2 px-3 rounded-xl inline-flex items-center gap-1.5">
                  <CheckCircle2 size={14} /> Upgrade request submitted!
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleRequestUpgrade}
                  disabled={requestingUpgrade}
                  className="px-4 py-2 rounded-xl bg-pine text-white text-xs font-bold hover:bg-pine-deep transition-all inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles size={14} className="text-amber-300" />
                  {requestingUpgrade ? 'Submitting...' : 'Request Plan Upgrade'}
                </button>
              )
            )}
            {upgradeError && (
              <span role="alert" className="text-xs text-clay">{upgradeError}</span>
            )}
            <Link
              to="/dashboard"
              className="text-[13px] font-medium text-muted hover:text-ink px-3 py-1.5"
            >
              Back to dashboard
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
