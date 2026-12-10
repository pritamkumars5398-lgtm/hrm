import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarCheck, CheckCircle2, Sparkles, UserPlus, Users, Wallet, X } from 'lucide-react'
import { useAuthStore } from '@/features/auth/store/authStore'
import { apiClient } from '@/services/apiClient'
import { hasBackend } from '@/config/env'

const CHECKLIST_ITEMS = [
  {
    id: 'employee',
    label: 'Add your first employee',
    to: '/dashboard/employees/new',
    icon: UserPlus,
  },
  {
    id: 'leave',
    label: 'Review leave policy',
    to: '/dashboard/leave',
    icon: CalendarCheck,
  },
  {
    id: 'payroll',
    label: 'Set up payroll',
    to: '/dashboard/payroll',
    icon: Wallet,
  },
  {
    id: 'team',
    label: 'Invite your HR team',
    to: '/dashboard/team',
    icon: Users,
  },
] as const

export default function OnboardingChecklistCard() {
  const user = useAuthStore((s) => s.user)
  const activeMembership = user?.memberships?.find(
    (m) => m.organizationId === user.activeOrganizationId,
  )
  const storageKey = `keystone.checklist.dismissed.${user?.activeOrganizationId ?? 'default'}`

  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (activeMembership?.onboardingCompleted || activeMembership?.onboardingChecklistDismissed) {
      return true
    }
    return localStorage.getItem(storageKey) === 'true'
  })

  if (!user || user.role !== 'OWNER' || dismissed) {
    return null
  }
  if (activeMembership?.onboardingCompleted || activeMembership?.onboardingChecklistDismissed) {
    return null
  }

  const handleDismiss = async () => {
    setDismissed(true)
    localStorage.setItem(storageKey, 'true')
    if (hasBackend) {
      try {
        await apiClient.patch('/organizations/me/checklist', {
          onboardingChecklistDismissed: true,
        })
      } catch {
        // Local dismissal already applied
      }
    }
  }

  return (
    <section
      aria-label="Workspace onboarding checklist"
      className="mb-5 rounded-2xl border border-pine/20 bg-surface p-5 shadow-[0_1px_3px_rgba(28,29,26,0.05)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-pine-tint text-pine">
            <Sparkles size={16} />
          </span>
          <div>
            <h2 className="font-display text-[17px] font-semibold text-ink">
              Finish setting up {activeMembership?.organizationName || 'your workspace'}
            </h2>
            <p className="text-[12.5px] text-muted">
              Complete these quick steps to get your team running smoothly.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss onboarding checklist"
          className="rounded-lg p-1.5 text-muted hover:bg-wash hover:text-ink"
        >
          <X size={16} />
        </button>
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {CHECKLIST_ITEMS.map(({ id, label, to, icon: Icon }) => (
          <Link
            key={id}
            to={to}
            className="group flex items-center justify-between rounded-xl border border-hairline bg-paper px-3.5 py-3 text-[13px] font-semibold text-ink transition-colors hover:border-pine hover:bg-pine-tint/40"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <CheckCircle2 size={15} className="shrink-0 text-pine/50 group-hover:text-pine" />
              <Icon size={14} className="shrink-0 text-muted group-hover:text-pine" />
              <span className="truncate">{label}</span>
            </span>
            <ArrowRight size={14} className="shrink-0 text-muted group-hover:text-pine" />
          </Link>
        ))}
      </div>
    </section>
  )
}

