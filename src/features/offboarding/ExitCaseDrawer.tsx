import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { AlertCircle, CheckSquare, Download, Loader2, Square } from 'lucide-react'
import Drawer from '@/shared/components/Drawer'
import Button from '@/shared/components/Button'
import { apiErrorMessage } from '@/services/apiClient'
import { formerEmployeesService } from '@/services/formerEmployeesService'
import ExitSteps, { ExitStatusBadge } from './ExitSteps'
import {
  offboardingService,
  money,
  EXIT_TYPE_LABEL,
  type ExitCase,
} from './offboardingService'

const inputClass =
  'h-9 w-full rounded-ctl border border-hairline-strong bg-surface px-3 text-[13px] focus:border-pine focus:outline-none'

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1 text-[13px]">
      <span className="text-muted">{label}</span>
      <span className="text-right text-ink tnum">{value}</span>
    </div>
  )
}

/** One exit case: steps, approval, clearance ticks, F&F and close. */
export default function ExitCaseDrawer({
  caseId,
  canManage,
  currentUserId,
  onClose,
  onChanged,
}: {
  caseId: string | null
  canManage: boolean
  currentUserId: string | undefined
  onClose: () => void
  onChanged: () => void
}) {
  const [exitCase, setExitCase] = useState<ExitCase | null>(null)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [approveDay, setApproveDay] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [recoveries, setRecoveries] = useState('')
  const [recoveryNote, setRecoveryNote] = useState('')
  const [leaveOverride, setLeaveOverride] = useState('')

  const load = useCallback(async () => {
    if (!caseId) return
    setLoading(true)
    setError(null)
    try {
      const data = await offboardingService.get(caseId)
      setExitCase(data)
      setApproveDay(data.lastWorkingDay)
      setRecoveries(data.settlement ? String(data.settlement.recoveries) : '')
      setRecoveryNote(data.settlement?.recoveryNote ?? '')
    } catch (err) {
      setError(apiErrorMessage(err, 'We could not load this exit.'))
    } finally {
      setLoading(false)
    }
  }, [caseId])

  useEffect(() => {
    setExitCase(null)
    setRejectReason('')
    setNotes({})
    setLeaveOverride('')
    void load()
  }, [load])

  const run = async (label: string, action: () => Promise<ExitCase | void>) => {
    setBusy(label)
    setError(null)
    try {
      const result = await action()
      if (result) setExitCase(result)
      onChanged()
    } catch (err) {
      setError(apiErrorMessage(err, 'That did not work. Please try again.'))
    } finally {
      setBusy(null)
    }
  }

  const downloadLetter = (c: ExitCase) =>
    run('letter', async () => {
      const blob = await formerEmployeesService.getRelievingLetter(c.id)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `relieving-letter-${(c.employee?.name ?? 'employee').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    })

  const c = exitCase
  const isSelf = !!c && c.employeeUserId === currentUserId
  const canAct = canManage && !isSelf
  const working = c?.status === 'APPROVED' || c?.status === 'CLEARANCE'

  return (
    <Drawer
      open={!!caseId}
      onClose={onClose}
      title={c?.employee?.name ?? 'Exit'}
      subtitle={c ? `${EXIT_TYPE_LABEL[c.type]} · ${c.employee?.jobTitle ?? ''}` : undefined}
    >
      {loading && !c ? (
        <div className="flex items-center gap-2 text-[13px] text-muted">
          <Loader2 size={16} className="animate-spin" /> Loading…
        </div>
      ) : !c ? (
        error && <p className="text-[13px] text-clay">{error}</p>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ExitSteps status={c.status} />
            <ExitStatusBadge status={c.status} />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-ctl border border-clay/30 bg-clay/5 p-3 text-[13px] text-clay">
              <AlertCircle size={15} className="mt-px shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {isSelf && canManage && (
            <p className="rounded-ctl bg-wash p-3 text-[13px] text-muted">
              This is your own exit. Someone else in HR has to act on it.
            </p>
          )}

          <section>
            <h3 className="mb-1 text-[13px] font-semibold text-ink">Details</h3>
            <Row label="Employee ID" value={c.employee?.employeeCode || '—'} />
            <Row label="Department" value={c.employee?.department || '—'} />
            <Row label="Started by" value={c.initiatedBy === 'SELF' ? 'Employee' : 'HR'} />
            <Row label="Resignation date" value={c.resignationDate} />
            <Row label="Notice period" value={`${c.noticeDays} days`} />
            <Row label="Last working day" value={c.lastWorkingDay} />
            <p className="mt-2 rounded-ctl bg-wash p-3 text-[13px] text-ink">{c.reason}</p>
            {c.rejectionReason && (
              <p className="mt-2 text-[13px] text-clay">Not approved: {c.rejectionReason}</p>
            )}
          </section>

          {/* Approval */}
          {c.status === 'INITIATED' && canAct && (
            <section className="space-y-3 rounded-card p-4">
              <h3 className="text-[13px] font-semibold text-ink">Approve or reject</h3>
              <label className="block text-[12px] text-muted">
                Last working day
                <input
                  type="date"
                  value={approveDay}
                  min={c.resignationDate}
                  onChange={(e) => setApproveDay(e.target.value)}
                  className={`${inputClass} mt-1`}
                />
              </label>
              <Button
                size="sm"
                disabled={!!busy}
                onClick={() =>
                  void run('approve', () =>
                    offboardingService.approve(
                      c.id,
                      approveDay && approveDay !== c.lastWorkingDay ? approveDay : undefined,
                    ),
                  )
                }
              >
                {busy === 'approve' ? 'Approving…' : 'Approve exit'}
              </Button>
              <div className="flex gap-2 pt-2">
                <input
                  placeholder="Reason for rejecting"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className={inputClass}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!!busy || !rejectReason.trim()}
                  onClick={() => void run('reject', () => offboardingService.reject(c.id, rejectReason.trim()))}
                >
                  Reject
                </Button>
              </div>
            </section>
          )}

          {/* Clearance */}
          {c.status !== 'INITIATED' && c.status !== 'REJECTED' && c.status !== 'WITHDRAWN' && (
            <section>
              <h3 className="mb-2 text-[13px] font-semibold text-ink">
                Clearance {c.clearanceDone && <span className="font-normal text-pine">· all done</span>}
              </h3>
              <ul className="space-y-2">
                {c.clearance.map((item) => (
                  <li key={item.key} className="rounded-ctl border border-hairline p-3">
                    <div className="flex items-start gap-2">
                      <button
                        type="button"
                        disabled={!canAct || !working || !!busy}
                        onClick={() =>
                          void run(item.key, () =>
                            offboardingService.setClearance(c.id, item.key, !item.done, notes[item.key]),
                          )
                        }
                        className="mt-px text-pine disabled:cursor-default disabled:opacity-60"
                        aria-label={item.done ? `Untick ${item.label}` : `Tick ${item.label}`}
                      >
                        {busy === item.key ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : item.done ? (
                          <CheckSquare size={16} />
                        ) : (
                          <Square size={16} />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className={`text-[13px] ${item.done ? 'text-muted line-through' : 'text-ink'}`}>
                          {item.label}
                        </p>
                        {item.note && <p className="text-[12px] text-muted">{item.note}</p>}
                        {canAct && working && !item.done && (
                          <input
                            placeholder="Note (optional)"
                            value={notes[item.key] ?? ''}
                            onChange={(e) => setNotes((n) => ({ ...n, [item.key]: e.target.value }))}
                            className={`${inputClass} mt-2 h-8`}
                          />
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              {working && (
                <p className="mt-2 text-[12px] text-muted">Ticking an asset marks it returned in Asset Management.</p>
              )}
            </section>
          )}

          {/* F&F */}
          {(working || c.settlement) && (
            <section className="space-y-3">
              <h3 className="text-[13px] font-semibold text-ink">Full and final settlement</h3>

              {canAct && working && (
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[12px] text-muted">
                    Recoveries (₹)
                    <input
                      type="number"
                      min={0}
                      value={recoveries}
                      onChange={(e) => setRecoveries(e.target.value)}
                      className={`${inputClass} mt-1`}
                    />
                  </label>
                  <label className="text-[12px] text-muted">
                    Unused leave days (optional)
                    <input
                      type="number"
                      min={0}
                      value={leaveOverride}
                      placeholder="Worked out for you"
                      onChange={(e) => setLeaveOverride(e.target.value)}
                      className={`${inputClass} mt-1`}
                    />
                  </label>
                  <label className="col-span-2 text-[12px] text-muted">
                    Recovery note
                    <input
                      value={recoveryNote}
                      onChange={(e) => setRecoveryNote(e.target.value)}
                      className={`${inputClass} mt-1`}
                    />
                  </label>
                  <div className="col-span-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={!!busy}
                      onClick={() =>
                        void run('compute', () =>
                          offboardingService.computeSettlement(c.id, {
                            recoveries: recoveries ? Number(recoveries) : 0,
                            recoveryNote: recoveryNote.trim() || undefined,
                            leaveDaysOverride: leaveOverride ? Number(leaveOverride) : undefined,
                          }),
                        )
                      }
                    >
                      {busy === 'compute' ? 'Working out…' : c.settlement ? 'Work out again' : 'Work out F&F'}
                    </Button>
                  </div>
                </div>
              )}

              {c.settlement && (
                <div className="rounded-card p-4">
                  <Row
                    label={`Salary for ${c.settlement.daysPayable} of ${c.settlement.daysInMonth} days (${c.settlement.lastMonth})`}
                    value={c.settlement.alreadyPaidInPayslip ? 'Paid in payslip' : money(c.settlement.salaryForDays)}
                  />
                  <Row label="Monthly gross" value={money(c.settlement.monthlyGross)} />
                  <Row label="Daily rate" value={money(c.settlement.dailyRate)} />
                  <Row
                    label={`Leave encashment (${c.settlement.leaveDaysUnused} days)`}
                    value={money(c.settlement.leaveEncashment)}
                  />
                  <Row
                    label={`Recoveries${c.settlement.recoveryNote ? ` (${c.settlement.recoveryNote})` : ''}`}
                    value={`− ${money(c.settlement.recoveries)}`}
                  />
                  <div className="mt-2 border-t border-hairline pt-2">
                    <Row
                      label={c.settlement.netPayable < 0 ? 'Due from employee' : 'Net payable'}
                      value={<span className="font-semibold">{money(Math.abs(c.settlement.netPayable))}</span>}
                    />
                  </div>
                  {c.settlement.confirmedAt && (
                    <p className="mt-2 text-[12px] text-pine">
                      Confirmed on {c.settlement.confirmedAt.slice(0, 10)}
                    </p>
                  )}
                </div>
              )}

              {canAct && working && c.settlement && (
                <div>
                  <Button
                    size="sm"
                    disabled={!!busy || !c.clearanceDone}
                    onClick={() => void run('confirm', () => offboardingService.confirmSettlement(c.id))}
                  >
                    {busy === 'confirm' ? 'Confirming…' : 'Confirm settlement'}
                  </Button>
                  {!c.clearanceDone && (
                    <p className="mt-1 text-[12px] text-muted">Finish the clearance checklist first.</p>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Close */}
          {c.status === 'SETTLED' && canAct && (
            <section className="space-y-2 rounded-card p-4">
              <h3 className="text-[13px] font-semibold text-ink">Close exit</h3>
              <p className="text-[13px] text-muted">
                Closing marks {c.employee?.name ?? 'the employee'} as a former employee and removes their access to
                this company. Their records are kept.
              </p>
              <Button
                size="sm"
                variant="danger"
                disabled={!!busy || !c.canClose}
                onClick={() => void run('close', () => offboardingService.close(c.id))}
              >
                {busy === 'close' ? 'Closing…' : 'Close exit'}
              </Button>
              {!c.canClose && (
                <p className="text-[12px] text-muted">You can close this on or after {c.lastWorkingDay}.</p>
              )}
            </section>
          )}

          {c.status === 'CLOSED' && (
            <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void downloadLetter(c)}>
              <Download size={14} />
              {busy === 'letter' ? 'Preparing…' : 'Relieving letter (PDF)'}
            </Button>
          )}

          {canAct && ['INITIATED', 'APPROVED', 'CLEARANCE'].includes(c.status) && (
            <div className="border-t border-hairline pt-4">
              <button
                type="button"
                disabled={!!busy}
                onClick={() => {
                  if (confirm('Withdraw this exit? The employee stays active.')) {
                    void run('withdraw', () => offboardingService.withdraw(c.id))
                  }
                }}
                className="text-[13px] font-medium text-clay hover:underline disabled:opacity-50"
              >
                Withdraw exit
              </button>
            </div>
          )}
        </div>
      )}
    </Drawer>
  )
}
