import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Check, ChevronLeft, ChevronRight, Download, Loader2 } from 'lucide-react'
import Card from '@/shared/components/Card'
import Badge from '@/shared/components/Badge'
import Button from '@/shared/components/Button'
import Modal from '@/shared/components/Modal'
import { useAuthStore } from '@/features/auth/store/authStore'
import {
  formatMoney,
  payrollRunService,
  PayrollRunError,
  type PayrollRun,
  type PayrollRunStatus,
} from '@/services/payrollService'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const thisMonth = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

const formatMonthLabel = (month: string) => {
  const [year, mon] = month.split('-').map(Number) as [number, number]
  return `${MONTHS[mon - 1]} ${year}`
}

const STEPS: { key: PayrollRunStatus; label: string }[] = [
  { key: 'DRAFT', label: 'Draft' },
  { key: 'SUBMITTED', label: 'Submitted' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'LOCKED', label: 'Locked' },
  { key: 'PAID', label: 'Paid' },
]

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : null

type Props = { canManage: boolean }

export default function PayrollRunView({ canManage }: Props) {
  const userId = useAuthStore((s) => s.user?.id)
  const [month, setMonth] = useState(thisMonth())
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [run, setRun] = useState<PayrollRun | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [payEarly, setPayEarly] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')

  const load = useCallback(() => {
    setStatus('loading')
    setLoadError(null)
    setActionError(null)
    payrollRunService
      .get(month)
      .then((r) => {
        setRun(r)
        setPayEarly(r?.allowEarly ?? false)
        setStatus('ready')
      })
      .catch((err) => {
        setLoadError(err instanceof PayrollRunError ? err.message : 'We could not load the payroll run.')
        setStatus('error')
      })
  }, [month])

  useEffect(load, [load])

  const goToMonth = (delta: number) => {
    const [year, mon] = month.split('-').map(Number) as [number, number]
    const next = new Date(year, mon - 1 + delta, 1)
    setMonth(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`)
  }

  const act = async (key: string, fn: () => Promise<PayrollRun | void>) => {
    setBusy(key)
    setActionError(null)
    try {
      const next = await fn()
      if (next) setRun(next)
    } catch (err) {
      setActionError(err instanceof PayrollRunError ? err.message : 'Something went wrong. Try again.')
    } finally {
      setBusy(null)
    }
  }

  const stepIndex = run ? STEPS.findIndex((s) => s.key === run.status) : -1
  const isSubmitter = !!run?.submittedBy && run.submittedBy.id === userId
  const monthReady = run?.monthReady ?? month < thisMonth()

  const spinner = (key: string) => (busy === key ? <Loader2 size={14} className="animate-spin" /> : null)

  return (
    <div className="space-y-6">
      <Card flush>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-4 py-3">
          <div>
            <h2 className="text-[13px] font-semibold text-ink">Payroll run</h2>
            <p className="mt-0.5 text-[12px] text-muted">
              One run per month: draft, submit, approve by a second person, lock, then mark paid.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-surface border border-hairline/80 p-1 rounded-ctl">
            <button
              type="button"
              onClick={() => goToMonth(-1)}
              aria-label="Previous month"
              className="inline-flex size-7 items-center justify-center rounded-ctl border border-hairline bg-surface text-muted transition-all hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer"
            >
              <ChevronLeft size={13} />
            </button>
            <span className="tnum min-w-28 text-center text-[12.5px] font-bold text-ink">{formatMonthLabel(month)}</span>
            <button
              type="button"
              onClick={() => goToMonth(1)}
              disabled={month >= thisMonth()}
              aria-label="Next month"
              className="inline-flex size-7 items-center justify-center rounded-ctl border border-hairline bg-surface text-muted transition-all hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-700 disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight size={13} />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {status === 'loading' && (
            <div className="space-y-3">
              <div className="h-8 animate-pulse rounded bg-wash" />
              <div className="h-20 animate-pulse rounded bg-wash" />
            </div>
          )}

          {status === 'error' && (
            <div className="flex items-start gap-3">
              <AlertCircle size={17} className="mt-px shrink-0 text-clay" />
              <div>
                <p className="text-[14px] font-medium text-clay">{loadError}</p>
                <button
                  type="button"
                  onClick={load}
                  className="mt-2 text-[13px] font-medium text-clay underline underline-offset-2"
                >
                  Try again
                </button>
              </div>
            </div>
          )}

          {status === 'ready' && (
            <>
              {/* Status steps */}
              <ol className="flex flex-wrap items-center gap-2" aria-label="Payroll run status">
                {STEPS.map((step, i) => {
                  const done = i < stepIndex
                  const current = i === stepIndex
                  return (
                    <li key={step.key} className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium ${
                          current
                            ? 'border-pine bg-pine-tint text-pine-deep'
                            : done
                              ? 'border-hairline bg-surface text-ink'
                              : 'border-hairline bg-surface text-muted'
                        }`}
                        aria-current={current ? 'step' : undefined}
                      >
                        {done && <Check size={12} />}
                        {step.label}
                      </span>
                      {i < STEPS.length - 1 && <span className="h-px w-4 bg-hairline" aria-hidden="true" />}
                    </li>
                  )
                })}
              </ol>

              {!run ? (
                <div className="rounded-xl bg-wash/50 p-4">
                  <p className="text-[14px] font-medium text-ink">Payroll for {formatMonthLabel(month)} has not started.</p>
                  <p className="mt-1 text-[13px] text-muted">
                    {canManage
                      ? 'Start it to create a draft payslip for every active employee with a salary structure.'
                      : 'Someone with payroll access will start it.'}
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      { label: 'Employees', value: String(run.totals.employees) },
                      { label: 'Gross', value: formatMoney(run.totals.gross) },
                      { label: 'Deductions', value: formatMoney(run.totals.deductions) },
                      { label: 'Net pay', value: formatMoney(run.totals.net) },
                    ].map((t) => (
                      <div key={t.label} className="rounded-xl p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{t.label}</p>
                        <p className="tnum mt-1 text-[16px] font-semibold text-ink">{t.value}</p>
                      </div>
                    ))}
                  </div>

                  <ul className="space-y-1 text-[12.5px] text-muted">
                    {run.createdBy && <li>Started by {run.createdBy.name}</li>}
                    {run.submittedBy && (
                      <li>
                        Submitted by {run.submittedBy.name}
                        {run.submittedAt ? ` on ${formatDate(run.submittedAt)}` : ''}
                      </li>
                    )}
                    {run.approvedBy && (
                      <li>
                        Approved by {run.approvedBy.name}
                        {run.approvedAt ? ` on ${formatDate(run.approvedAt)}` : ''}
                      </li>
                    )}
                    {run.lockedAt && <li>Locked on {formatDate(run.lockedAt)}</li>}
                    {run.paidAt && <li>Marked paid on {formatDate(run.paidAt)}</li>}
                    {run.allowEarly && <li>Paying early: days not over yet are paid as worked.</li>}
                  </ul>

                  {run.status === 'DRAFT' && run.rejectionReason && (
                    <div className="rounded-xl border border-clay/30 bg-clay/5 p-3 text-[13px] text-clay">
                      Sent back{run.rejectedBy ? ` by ${run.rejectedBy.name}` : ''}: {run.rejectionReason}
                    </div>
                  )}

                  {run.totals.warnings > 0 && (
                    <div className="flex items-center gap-2">
                      <Badge tone="warning">{run.totals.warnings} warning(s)</Badge>
                      <span className="text-[12.5px] text-muted">Open Monthly payroll to see which payslips.</span>
                    </div>
                  )}

                  {run.skipped.length > 0 && (
                    <div className="rounded-xl p-3">
                      <p className="text-[13px] font-medium text-ink">Not in this run (no salary structure)</p>
                      <p className="mt-1 text-[12.5px] text-muted">{run.skipped.map((s) => s.employeeName).join(', ')}</p>
                    </div>
                  )}
                </>
              )}

              {canManage && (
                <div className="flex flex-wrap items-center gap-2 border-t border-hairline pt-4">
                  {(!run || run.status === 'DRAFT') && (
                    <>
                      {!monthReady && (
                        <label className="mr-2 inline-flex items-center gap-2 text-[13px] text-ink">
                          <input
                            type="checkbox"
                            checked={payEarly}
                            onChange={(e) => setPayEarly(e.target.checked)}
                            className="size-4 accent-pine"
                          />
                          Pay before month end
                        </label>
                      )}
                      <Button
                        size="sm"
                        variant={run ? 'secondary' : 'primary'}
                        disabled={!!busy}
                        onClick={() => void act('create', () => payrollRunService.createOrRefresh(month, payEarly))}
                      >
                        {spinner('create')}
                        {run ? 'Refresh drafts' : 'Start payroll'}
                      </Button>
                    </>
                  )}
                  {run?.status === 'DRAFT' && (
                    <Button size="sm" disabled={!!busy} onClick={() => void act('submit', () => payrollRunService.submit(month))}>
                      {spinner('submit')}
                      Submit for approval
                    </Button>
                  )}
                  {run?.status === 'SUBMITTED' &&
                    (isSubmitter ? (
                      <p className="text-[13px] text-muted">You submitted this run. Someone else with payroll access must approve it.</p>
                    ) : (
                      <>
                        <Button size="sm" disabled={!!busy} onClick={() => void act('approve', () => payrollRunService.approve(month))}>
                          {spinner('approve')}
                          Approve
                        </Button>
                        <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => setRejectOpen(true)}>
                          Send back
                        </Button>
                      </>
                    ))}
                  {run?.status === 'APPROVED' && (
                    <Button size="sm" disabled={!!busy} onClick={() => void act('lock', () => payrollRunService.lock(month))}>
                      {spinner('lock')}
                      Lock payroll
                    </Button>
                  )}
                  {(run?.status === 'LOCKED' || run?.status === 'PAID') && (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={!!busy}
                      onClick={() => void act('export', () => payrollRunService.downloadBankFile(month))}
                    >
                      {busy === 'export' ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                      Bank file (CSV)
                    </Button>
                  )}
                  {run?.status === 'LOCKED' && (
                    <Button size="sm" disabled={!!busy} onClick={() => void act('paid', () => payrollRunService.markPaid(month))}>
                      {spinner('paid')}
                      Mark as paid
                    </Button>
                  )}
                </div>
              )}

              {actionError && (
                <div className="flex items-start gap-2 rounded-xl border border-clay/30 bg-clay/5 p-3">
                  <AlertCircle size={15} className="mt-px shrink-0 text-clay" />
                  <p className="text-[13px] text-clay">{actionError}</p>
                </div>
              )}
            </>
          )}
        </div>
      </Card>

      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title="Send payroll back"
        description="It goes back to draft. Everyone with payroll access is told why."
      >
        <div className="space-y-3">
          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder="What needs fixing?"
            className="w-full rounded-ctl border border-hairline-strong bg-surface p-2.5 text-[13.5px] text-ink outline-none focus:border-pine"
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="secondary" onClick={() => setRejectOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="danger"
              disabled={!!busy}
              onClick={() =>
                void act('reject', async () => {
                  const next = await payrollRunService.reject(month, rejectReason)
                  setRejectOpen(false)
                  setRejectReason('')
                  return next
                })
              }
            >
              {spinner('reject')}
              Send back
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
