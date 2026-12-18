import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, ArrowRight, LogOut, RefreshCw, UserMinus } from 'lucide-react'
import Card from '@/shared/components/Card'
import Button from '@/shared/components/Button'
import Modal from '@/shared/components/Modal'
import { useAuthStore } from '@/features/auth/store/authStore'
import { hasPermission } from '@/shared/config/navigation'
import { apiErrorMessage } from '@/services/apiClient'
import { hasBackend } from '@/config/env'
import ExitSteps, { ExitStatusBadge } from './ExitSteps'
import ExitCaseDrawer from './ExitCaseDrawer'
import { addDays, localToday } from './StartExitDialog'
import { offboardingService, EXIT_TYPE_LABEL, type ExitCase } from './offboardingService'

/**
 * Offboarding. Everyone sees their own resignation card. People who can view
 * employees also see every running exit; only `employees.manage` can act.
 */
export default function OffboardingPage() {
  const user = useAuthStore((s) => s.user)
  const perms = user?.permissions
  const isOwner = !!perms?.includes('*')
  const canView = hasPermission(perms, 'employees.view')
  const canManage = hasPermission(perms, 'employees.manage')

  const [scope, setScope] = useState<'ACTIVE' | 'ALL'>('ACTIVE')
  const [cases, setCases] = useState<ExitCase[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)

  const loadCases = useCallback(async () => {
    if (!canView || !hasBackend) return
    setLoading(true)
    setError(null)
    try {
      setCases(await offboardingService.list(scope))
    } catch (err) {
      setError(apiErrorMessage(err, 'We could not load exits.'))
    } finally {
      setLoading(false)
    }
  }, [canView, scope])

  useEffect(() => {
    void loadCases()
  }, [loadCases])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] font-semibold text-muted/70 uppercase tracking-wider mb-0.5">People</p>
          <h1 className="font-display text-[28px] leading-tight font-semibold tracking-[-0.02em] text-ink">
            Offboarding
          </h1>
          <p className="mt-1 text-[13.5px] text-muted">
            {canView
              ? 'Resignation, notice, clearance, full and final settlement, and relieving letter.'
              : 'Resign and follow your exit here.'}
          </p>
        </div>
        {canView && (
          <Link
            to="/dashboard/former-employees"
            className="inline-flex h-10 items-center gap-1.5 rounded-ctl border border-hairline-strong bg-surface px-3.5 text-[13px] font-semibold text-ink hover:bg-wash"
          >
            Former employees <ArrowRight size={14} />
          </Link>
        )}
      </div>

      {!hasBackend && (
        <div className="p-4 bg-wash border border-hairline rounded-xl text-[13px] text-muted">
          Offboarding needs the server. Connect the backend to use it.
        </div>
      )}

      {hasBackend && !isOwner && <MyResignationCard />}

      {canView && hasBackend && (
        <Card flush>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-4 py-3">
            <div className="flex items-center gap-2 bg-wash/60 p-1 rounded-lg border border-hairline">
              {(['ACTIVE', 'ALL'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setScope(s)}
                  className={`px-3 py-1 rounded-md text-[12px] font-semibold ${
                    scope === s ? 'bg-white text-ink' : 'text-muted hover:text-ink'
                  }`}
                >
                  {s === 'ACTIVE' ? 'Running exits' : 'All exits'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void loadCases()}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted hover:text-ink"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>

          {error && (
            <div className="m-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[13px] text-rose-800">
              <AlertCircle size={15} /> {error}
            </div>
          )}

          {!loading && cases.length === 0 && !error ? (
            <div className="p-12 text-center text-[13px] text-muted">
              <UserMinus size={30} className="mx-auto mb-2 text-slate-300" />
              <p className="font-semibold text-ink">No exits {scope === 'ACTIVE' ? 'running' : 'yet'}</p>
              {canManage && (
                <p className="mt-1 text-[12px]">Start one from an employee's profile: Employees → open a person → Start exit.</p>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-wash/80 border-b border-hairline text-muted font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="p-3.5">Employee</th>
                    <th className="p-3.5">Type</th>
                    <th className="p-3.5">Last working day</th>
                    <th className="p-3.5">Progress</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {cases.map((c) => (
                    <tr key={c.id} className="hover:bg-wash/30">
                      <td className="p-3.5">
                        <div className="font-medium text-ink">{c.employee?.name ?? 'Unknown'}</div>
                        <div className="text-[11px] text-muted">
                          {c.employee?.jobTitle} · {c.employee?.department}
                        </div>
                      </td>
                      <td className="p-3.5 text-muted">
                        {EXIT_TYPE_LABEL[c.type]}
                        {c.initiatedBy === 'SELF' && <span className="text-[11px]"> (self)</span>}
                      </td>
                      <td className="p-3.5 text-muted tnum">{c.lastWorkingDay}</td>
                      <td className="p-3.5">
                        <ExitSteps status={c.status} />
                      </td>
                      <td className="p-3.5">
                        <ExitStatusBadge status={c.status} />
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setOpenId(c.id)}
                          className="font-medium text-pine hover:underline"
                        >
                          {canManage ? 'Open' : 'View'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      <ExitCaseDrawer
        caseId={openId}
        canManage={canManage}
        currentUserId={user?.id}
        onClose={() => setOpenId(null)}
        onChanged={() => void loadCases()}
      />
    </div>
  )
}

/** The signed-in person's own resignation: start it, follow it, or take it back. */
function MyResignationCard() {
  const [mine, setMine] = useState<ExitCase | null>(null)
  const [noticeDays, setNoticeDays] = useState(30)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [lastDay, setLastDay] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [m, p] = await Promise.all([offboardingService.mine(), offboardingService.policy()])
      setMine(m)
      setNoticeDays(p.noticeDays)
    } catch (err) {
      setError(apiErrorMessage(err, 'We could not load your exit.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const defaultLastDay = addDays(localToday(), noticeDays)

  const submit = async () => {
    if (!reason.trim()) {
      setFormError('Please give a reason.')
      return
    }
    setSaving(true)
    setFormError(null)
    try {
      setMine(
        await offboardingService.resign({
          reason: reason.trim(),
          lastWorkingDay: lastDay || undefined,
        }),
      )
      setOpen(false)
      setReason('')
      setLastDay('')
    } catch (err) {
      setFormError(apiErrorMessage(err, 'We could not send your resignation.'))
    } finally {
      setSaving(false)
    }
  }

  const withdraw = async () => {
    if (!confirm('Take back your resignation?')) return
    setError(null)
    try {
      await offboardingService.withdrawMine()
      setMine(null)
    } catch (err) {
      setError(apiErrorMessage(err, 'We could not withdraw your resignation.'))
    }
  }

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-[15px] font-semibold text-ink">My resignation</h2>
          {loading ? (
            <p className="mt-1 text-[13px] text-muted">Loading…</p>
          ) : mine ? (
            <div className="mt-2 space-y-2 text-[13px] text-muted">
              <div className="flex flex-wrap items-center gap-3">
                <ExitSteps status={mine.status} />
                <ExitStatusBadge status={mine.status} />
              </div>
              <p>
                Sent on {mine.resignationDate}. Last working day: <span className="text-ink">{mine.lastWorkingDay}</span>
              </p>
            </div>
          ) : (
            <p className="mt-1 text-[13px] text-muted">
              You have not resigned. The notice period is {noticeDays} days.
            </p>
          )}
          {error && <p className="mt-2 text-[13px] text-clay">{error}</p>}
        </div>
        {!loading && !mine && (
          <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
            <LogOut size={14} /> Resign
          </Button>
        )}
        {mine?.status === 'INITIATED' && (
          <Button variant="secondary" size="sm" onClick={() => void withdraw()}>
            Withdraw resignation
          </Button>
        )}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Resign"
        description="HR will review your resignation. You can take it back until HR approves it."
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="resign-reason" className="block text-[13px] font-medium">
              Reason
            </label>
            <textarea
              id="resign-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="mt-1.5 w-full rounded-ctl border border-hairline-strong bg-surface px-3 py-2 text-[14px] focus:border-pine focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="resign-lwd" className="block text-[13px] font-medium">
              Last working day you ask for
            </label>
            <input
              id="resign-lwd"
              type="date"
              value={lastDay}
              min={localToday()}
              onChange={(e) => setLastDay(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-ctl border border-hairline-strong bg-surface px-3 text-[14px] focus:border-pine focus:outline-none"
            />
            <p className="mt-1 text-[12px] text-muted">
              Leave empty to serve the full notice ({defaultLastDay}).
            </p>
          </div>
          {formError && <p className="text-[12px] text-clay">{formError}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" disabled={saving} onClick={() => void submit()}>
              {saving ? 'Sending…' : 'Send resignation'}
            </Button>
          </div>
        </div>
      </Modal>
    </Card>
  )
}
