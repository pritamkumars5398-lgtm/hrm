import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Calendar, ChevronLeft, ChevronRight, Loader2, MapPin, Plus, Trash2 } from 'lucide-react'
import Card from '@/shared/components/Card'
import Button from '@/shared/components/Button'
import Input from '@/shared/components/Input'
import Modal from '@/shared/components/Modal'
import { useAuthStore } from '@/features/auth/store/authStore'
import { hasPermission } from '@/shared/config/navigation'
import { LeaveError, leaveService, type Holiday } from '@/services/leaveService'

/** Dates are plain YYYY-MM-DD keys — read them without any time-zone shift. */
function parts(date: string) {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  const local = new Date(y, m - 1, d)
  return {
    month: local.toLocaleString('en-US', { month: 'short' }).toUpperCase(),
    day: d,
    weekday: local.toLocaleString('en-US', { weekday: 'long' }),
  }
}

export default function HolidayCalendarPage() {
  const permissions = useAuthStore((s) => s.user?.permissions ?? [])
  // The backend lets leave.manage add or remove holidays.
  const canManage = hasPermission(permissions, 'leave.manage')

  const [year, setYear] = useState(() => new Date().getFullYear())
  const [holidays, setHolidays] = useState<Holiday[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const [addOpen, setAddOpen] = useState(false)
  const [form, setForm] = useState({ date: '', name: '', location: '' })
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setHolidays(await leaveService.listHolidays(year))
    } catch (err) {
      setError(err instanceof LeaveError ? err.message : 'We could not load the holiday calendar.')
    } finally {
      setLoading(false)
    }
  }, [year])

  useEffect(() => {
    void load()
  }, [load])

  const onAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (!form.date || !form.name.trim()) {
      setFormError('Pick a date and give the holiday a name.')
      return
    }
    setSaving(true)
    try {
      await leaveService.createHoliday({
        date: form.date,
        name: form.name.trim(),
        ...(form.location.trim() ? { location: form.location.trim() } : {}),
      })
      setAddOpen(false)
      setForm({ date: '', name: '', location: '' })
      const addedYear = Number(form.date.slice(0, 4))
      if (addedYear !== year) setYear(addedYear)
      else await load()
    } catch (err) {
      setFormError(err instanceof LeaveError ? err.message : 'We could not add that holiday.')
    } finally {
      setSaving(false)
    }
  }

  const onDelete = async (holiday: Holiday) => {
    if (!confirm(`Remove ${holiday.name}?`)) return
    setBusyId(holiday.id)
    setError(null)
    try {
      await leaveService.deleteHoliday(holiday.id)
      setHolidays((list) => list.filter((h) => h.id !== holiday.id))
    } catch (err) {
      setError(err instanceof LeaveError ? err.message : 'We could not remove that holiday.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[12px] font-semibold text-muted/70 uppercase tracking-wider mb-0.5">Company calendar</p>
          <h1 className="font-display text-[26px] leading-tight font-semibold tracking-[-0.02em] text-ink flex items-center gap-2">
            <Calendar className="text-emerald-600" size={26} /> Holidays {year}
          </h1>
          <p className="mt-1 text-[13px] text-muted">
            Days off for everyone in the company. Leave is not counted on these days.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-surface p-1">
            <button
              type="button"
              aria-label="Previous year"
              onClick={() => setYear((y) => y - 1)}
              className="rounded-lg p-1.5 text-muted hover:bg-wash hover:text-ink"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="px-2 text-[13px] font-medium text-ink tnum">{year}</span>
            <button
              type="button"
              aria-label="Next year"
              onClick={() => setYear((y) => y + 1)}
              className="rounded-lg p-1.5 text-muted hover:bg-wash hover:text-ink"
            >
              <ChevronRight size={16} />
            </button>
          </div>
          {canManage && (
            <Button size="sm" onClick={() => { setFormError(null); setAddOpen(true) }}>
              <Plus size={14} /> Add holiday
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="flex gap-2.5 rounded-ctl border border-clay/30 bg-clay/5 p-3">
          <AlertCircle size={15} className="mt-px shrink-0 text-clay" />
          <p className="text-[13px] leading-relaxed text-clay">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="animate-spin text-muted" size={22} />
        </div>
      ) : holidays.length === 0 && !error ? (
        <Card className="p-10 text-center">
          <p className="text-[14px] font-medium text-ink">No holidays added for {year}</p>
          <p className="mt-1 text-[13px] text-muted">
            {canManage ? 'Add the company holidays so leave days are counted right.' : 'Your HR team has not added holidays for this year yet.'}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {holidays.map((holiday) => {
            const p = parts(holiday.date)
            return (
              <Card key={holiday.id} className="p-4 flex items-center gap-4 border border-hairline/70">
                <div className="size-14 rounded-2xl flex flex-col items-center justify-center shrink-0 border bg-emerald-50 text-emerald-800 border-emerald-200/60">
                  <span className="text-[10px] uppercase font-semibold tracking-wider">{p.month}</span>
                  <span className="text-xl leading-none font-semibold">{p.day}</span>
                </div>

                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-[14px] text-ink truncate">{holiday.name}</h4>
                  <p className="text-[12px] text-muted">{p.weekday}</p>
                  {holiday.location && (
                    <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-muted">
                      <MapPin size={11} /> {holiday.location}
                    </p>
                  )}
                </div>

                {canManage && (
                  <button
                    type="button"
                    aria-label={`Remove ${holiday.name}`}
                    disabled={busyId === holiday.id}
                    onClick={() => void onDelete(holiday)}
                    className="shrink-0 rounded-lg p-1.5 text-muted hover:bg-clay/10 hover:text-clay disabled:opacity-50"
                  >
                    {busyId === holiday.id ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
                  </button>
                )}
              </Card>
            )
          })}
        </div>
      )}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add holiday">
        <form onSubmit={onAdd} className="space-y-4">
          <Input
            label="Date"
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            required
          />
          <Input
            label="Name"
            value={form.name}
            maxLength={120}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <Input
            label="Location (optional)"
            hint="Leave blank if it applies to every office."
            value={form.location}
            maxLength={120}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
          />
          {formError && <p role="alert" className="text-[13px] text-clay">{formError}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? 'Adding…' : 'Add holiday'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
