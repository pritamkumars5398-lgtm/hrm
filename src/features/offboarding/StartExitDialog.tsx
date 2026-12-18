import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import Modal from '@/shared/components/Modal'
import Button from '@/shared/components/Button'
import { apiErrorMessage } from '@/services/apiClient'
import {
  offboardingService,
  EXIT_TYPE_LABEL,
  type ExitCase,
  type ExitType,
} from './offboardingService'

export function addDays(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

export function localToday(): string {
  const now = new Date()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${m}-${d}`
}

const fieldClass =
  'mt-1.5 h-10 w-full rounded-ctl border border-hairline-strong bg-surface px-3 text-[14px] focus:border-pine focus:outline-none'

/** HR starts an exit for one employee. Replaces the old "Delete" action. */
export default function StartExitDialog({
  open,
  employee,
  onClose,
  onStarted,
}: {
  open: boolean
  employee: { id: string; name: string }
  onClose: () => void
  onStarted: (exitCase: ExitCase) => void
}) {
  const [type, setType] = useState<ExitType>('RESIGNATION')
  const [reason, setReason] = useState('')
  const [resignationDate, setResignationDate] = useState(localToday())
  const [noticeDays, setNoticeDays] = useState(30)
  const [lastWorkingDay, setLastWorkingDay] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setType('RESIGNATION')
    setReason('')
    setResignationDate(localToday())
    setLastWorkingDay('')
    setError(null)
    offboardingService
      .policy()
      .then((p) => setNoticeDays(p.noticeDays))
      .catch(() => setNoticeDays(30))
  }, [open, employee.id])

  const computedLastDay = resignationDate ? addDays(resignationDate, noticeDays || 0) : ''

  const submit = async () => {
    if (!reason.trim()) {
      setError('Please give a reason.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const created = await offboardingService.start({
        employeeId: employee.id,
        type,
        reason: reason.trim(),
        resignationDate: resignationDate || undefined,
        noticeDays,
        lastWorkingDay: lastWorkingDay || undefined,
      })
      onStarted(created)
    } catch (err) {
      setError(apiErrorMessage(err, 'We could not start this exit.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Start exit"
      description={`Start the exit process for ${employee.name}. Their record is kept; access ends when the exit is closed.`}
    >
      <div className="space-y-4">
        <div>
          <label htmlFor="exit-type" className="block text-[13px] font-medium">
            Exit type
          </label>
          <select
            id="exit-type"
            value={type}
            onChange={(e) => setType(e.target.value as ExitType)}
            className={fieldClass}
          >
            {(Object.keys(EXIT_TYPE_LABEL) as ExitType[]).map((t) => (
              <option key={t} value={t}>
                {EXIT_TYPE_LABEL[t]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="exit-reason" className="block text-[13px] font-medium">
            Reason
          </label>
          <textarea
            id="exit-reason"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="mt-1.5 w-full rounded-ctl border border-hairline-strong bg-surface px-3 py-2 text-[14px] focus:border-pine focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="exit-date" className="block text-[13px] font-medium">
              Resignation / notice date
            </label>
            <input
              id="exit-date"
              type="date"
              value={resignationDate}
              onChange={(e) => setResignationDate(e.target.value)}
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor="exit-notice" className="block text-[13px] font-medium">
              Notice period (days)
            </label>
            <input
              id="exit-notice"
              type="number"
              min={0}
              max={365}
              value={noticeDays}
              onChange={(e) => setNoticeDays(Math.max(0, Number(e.target.value) || 0))}
              className={fieldClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="exit-lwd" className="block text-[13px] font-medium">
            Last working day
          </label>
          <input
            id="exit-lwd"
            type="date"
            value={lastWorkingDay}
            min={resignationDate || undefined}
            onChange={(e) => setLastWorkingDay(e.target.value)}
            className={fieldClass}
          />
          <p className="mt-1 text-[12px] text-muted">
            Leave empty to use the notice period{computedLastDay ? ` (${computedLastDay})` : ''}.
          </p>
        </div>

        {error && <p className="text-[12px] text-clay">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={() => void submit()} disabled={saving}>
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Starting…
              </>
            ) : (
              'Start exit'
            )}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
