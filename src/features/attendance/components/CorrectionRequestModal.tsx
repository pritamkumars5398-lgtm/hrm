import { useState } from 'react'
import Modal from '@/shared/components/Modal'
import Input from '@/shared/components/Input'
import Button from '@/shared/components/Button'

/** Today as a local YYYY-MM-DD key, so the date picker can't go past it. */
function todayKey(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export type CorrectionPayload = { date: string; checkIn: string; checkOut: string; reason: string }

export default function CorrectionRequestModal({
  open,
  initialDate,
  onClose,
  onSubmit,
}: {
  open: boolean
  initialDate?: string | null
  onClose: () => void
  onSubmit: (payload: CorrectionPayload) => Promise<{ ok: boolean; error?: string }>
}) {
  const max = todayKey()
  const [form, setForm] = useState<CorrectionPayload>({ date: '', checkIn: '09:00', checkOut: '18:00', reason: '' })
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [lastOpen, setLastOpen] = useState(false)

  // Fresh form each time the modal opens.
  if (open !== lastOpen) {
    setLastOpen(open)
    if (open) {
      const start = initialDate && initialDate <= max ? initialDate : max
      setForm({ date: start, checkIn: '09:00', checkOut: '18:00', reason: '' })
      setError(null)
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!form.date) return setError('Pick the day to correct.')
    if (form.date > max) return setError('You cannot correct a day in the future.')
    if (!form.checkIn || !form.checkOut) return setError('Enter both check-in and check-out times.')
    if (form.checkOut <= form.checkIn) return setError('Check-out must be after check-in.')
    if (form.reason.trim().length < 5) return setError('Tell your approver why, in at least 5 characters.')

    setSaving(true)
    const result = await onSubmit({ ...form, reason: form.reason.trim() })
    setSaving(false)
    if (result.ok) onClose()
    else setError(result.error ?? 'We could not send your request.')
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Request attendance correction"
      description="Forgot to check in or out? Send the right times to your approver."
    >
      <form onSubmit={submit} className="space-y-4">
        <Input
          label="Date"
          type="date"
          max={max}
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
          required
        />
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Check-in"
            type="time"
            value={form.checkIn}
            onChange={(e) => setForm({ ...form, checkIn: e.target.value })}
            required
          />
          <Input
            label="Check-out"
            type="time"
            value={form.checkOut}
            onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
            required
          />
        </div>
        <div>
          <label htmlFor="correction-reason" className="block text-[13px] font-medium">Reason</label>
          <textarea
            id="correction-reason"
            rows={3}
            maxLength={500}
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            className="mt-1.5 w-full rounded-ctl border border-hairline-strong bg-surface px-3 py-2 text-[14px] text-ink outline-none focus:border-pine"
            placeholder="For example: forgot to check out after the client call."
            required
          />
        </div>
        {error && <p role="alert" className="text-[13px] text-clay">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={saving}>
            {saving ? 'Sending…' : 'Send request'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
