import { useState } from 'react'
import { CalendarDays, Clock, Users, Wallet, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/features/auth/store/authStore'
import type { AiQuota } from '@/services/aiService'
import { UPGRADE_DISMISS_KEY } from './copilotUi'

type CopilotTokenBannerProps = {
  quota?: AiQuota
  /** Runs before navigating to billing (e.g. close the drawer). */
  onUpgradeClick?: () => void
}

function readDismissed(): boolean {
  try {
    return localStorage.getItem(UPGRADE_DISMISS_KEY) === '1'
  } catch {
    return false
  }
}

/**
 * "Unlock full HR Copilot" card above the composer. Owners see it on Trial or
 * when tokens are low (dismissible, remembered in localStorage) and always when
 * tokens run out. Others only see a short line once tokens are gone.
 */
export default function CopilotTokenBanner({ quota, onUpgradeClick }: CopilotTokenBannerProps) {
  const navigate = useNavigate()
  const isOwner = useAuthStore((s) => s.user?.role === 'OWNER')
  const [dismissed, setDismissed] = useState(readDismissed)
  if (!quota) return null

  const pctLeft = quota.limit > 0 ? (quota.remaining / quota.limit) * 100 : 0
  const isTrial = quota.status === 'trial'
  const low = quota.exhausted || pctLeft < 20
  const planLabel = isTrial
    ? 'Trial'
    : quota.plan.charAt(0).toUpperCase() + quota.plan.slice(1).toLowerCase()

  if (!isOwner) {
    return quota.exhausted ? (
      <p className="border-b border-night-line px-3 py-2.5 text-[11px] text-gold">
        Your workspace has used all its AI tokens. Ask the workspace owner to upgrade.
      </p>
    ) : null
  }

  if (!quota.exhausted && (!(isTrial || low) || dismissed)) return null

  const dismiss = () => {
    setDismissed(true)
    try {
      localStorage.setItem(UPGRADE_DISMISS_KEY, '1')
    } catch {
      // Storage unavailable
    }
  }

  const goToBilling = () => {
    onUpgradeClick?.()
    navigate('/dashboard/billing')
  }

  const badges = [
    { Icon: Users, cls: 'bg-pine text-white' },
    { Icon: Wallet, cls: 'bg-gold text-night' },
    { Icon: CalendarDays, cls: 'bg-clay text-white' },
    { Icon: Clock, cls: 'bg-ochre text-white' },
  ]

  return (
    <div className="relative border-b border-night-line p-3.5 pr-10">
      {!quota.exhausted && (
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss"
          className="absolute right-2.5 top-2.5 flex size-6 cursor-pointer items-center justify-center rounded-lg text-night-muted transition hover:bg-night-line hover:text-night-ink"
        >
          <X size={13} />
        </button>
      )}
      <div className="space-y-2.5">
        <div className="flex -space-x-1.5">
          {badges.map(({ Icon, cls }, i) => (
            <span
              key={i}
              className={`flex size-7 items-center justify-center rounded-full ring-2 ring-night-raised ${cls}`}
            >
              <Icon size={13} />
            </span>
          ))}
        </div>
        <div className="space-y-0.5">
          <p className="text-[14px] font-medium text-night-ink">
            {quota.exhausted ? 'You have used all your tokens' : 'Unlock full HR Copilot'}
          </p>
          <p className="text-xs leading-relaxed text-night-muted">
            More AI tokens, deeper analysis on payroll, leave and attendance. Included with paid plans.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={goToBilling}
            className="cursor-pointer rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-ink transition hover:bg-night-ink"
          >
            See plans
          </button>
          <div className="min-w-0 flex-1">
            <div className="h-0.5 w-full overflow-hidden rounded-full bg-night-line">
              <div
                className={`h-full rounded-full ${low ? 'bg-gold' : 'bg-pine'}`}
                style={{ width: `${Math.max(0, Math.min(100, pctLeft))}%` }}
              />
            </div>
            <p className="mt-1 truncate text-[11px] text-night-muted">
              {quota.remaining.toLocaleString()} of {quota.limit.toLocaleString()} tokens left · {planLabel}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
