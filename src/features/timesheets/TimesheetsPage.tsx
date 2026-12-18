import { useState, useEffect, useCallback } from 'react'
import {
  Timer,
  CheckCircle,
  Plus,
  Save,
  Send,
  Loader2,
  Trash2,
  Users,
  User,
  Check,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import {
  timesheetService,
  type TimeRow,
  type Timesheet,
} from '@/services/timesheetService'
import { employeeService } from '@/services/employeeService'
import { apiErrorMessage } from '@/services/apiClient'
import { useAuthStore } from '@/features/auth/store/authStore'
import { hasPermission } from '@/shared/config/navigation'
import { Tabs, TabPanel } from '@/shared/components/Tabs'

const newRowId = () => `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`

/** A fresh, empty line for a new week */
const blankRow = (): TimeRow => ({
  id: newRowId(),
  client: '',
  project: '',
  task: '',
  hours: [0, 0, 0, 0, 0, 0, 0],
  isBillable: true,
})

/** Monday of the week holding `date`, as YYYY-MM-DD in the user's local time. */
function mondayOf(date: Date): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const shift = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - shift)
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

function addWeeks(weekStart: string, weeks: number): string {
  const [y, m, d] = weekStart.split('-').map(Number)
  return mondayOf(new Date(y!, m! - 1, d! + weeks * 7))
}

function formatWeek(weekStart: string): string {
  const [y, m, d] = weekStart.split('-').map(Number)
  return new Date(y!, m! - 1, d!).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

const billableOf = (rows: TimeRow[] | undefined) =>
  (rows ?? [])
    .filter((r) => r.isBillable)
    .reduce((acc, r) => acc + r.hours.reduce((a, b) => a + (Number(b) || 0), 0), 0)

export default function TimesheetsPage() {
  const user = useAuthStore((s) => s.user)
  // Same rule as the API: the module's manage key, or HR's employees.manage.
  const canApprove =
    hasPermission(user?.permissions, 'timesheets.manage') ||
    hasPermission(user?.permissions, 'employees.manage')

  const [activeTab, setActiveTab] = useState<'my' | 'approvals'>('my')
  const [error, setError] = useState<string | null>(null)

  // My Timesheet State
  const thisWeek = mondayOf(new Date())
  const [weekStartDate, setWeekStartDate] = useState<string>(thisWeek)
  const [timesheetId, setTimesheetId] = useState<string>('')
  const [rows, setRows] = useState<TimeRow[]>(() => [blankRow()])
  const [status, setStatus] = useState<Timesheet['status']>('DRAFT')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [approvingId, setApprovingId] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Team Approvals State
  const [allTimesheets, setAllTimesheets] = useState<Timesheet[]>([])
  const [loadingApprovals, setLoadingApprovals] = useState(false)
  const [myEmployeeId, setMyEmployeeId] = useState<string | null>(null)

  // Return (reject) dialog
  const [targetRejectId, setTargetRejectId] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState(false)

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const locked = status === 'APPROVED' || status === 'SUBMITTED'

  const loadMyTimesheet = useCallback(async (week: string) => {
    try {
      setLoading(true)
      setError(null)
      const data = await timesheetService.getTimesheet(week)
      setTimesheetId(data.id)
      setStatus(data.status)
      setRows(
        data.rows && data.rows.length > 0
          ? data.rows.map((r) => ({ ...r, id: newRowId() }))
          : [blankRow()],
      )
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load your timesheet.'))
    } finally {
      setLoading(false)
    }
  }, [])

  const loadTeamApprovals = useCallback(async () => {
    if (!canApprove) return
    try {
      setLoadingApprovals(true)
      const list = await timesheetService.listAllTimesheets()
      setAllTimesheets(list)
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load team timesheets.'))
    } finally {
      setLoadingApprovals(false)
    }
  }, [canApprove])

  useEffect(() => {
    void loadMyTimesheet(weekStartDate)
  }, [loadMyTimesheet, weekStartDate])

  useEffect(() => {
    if (!canApprove) return
    void loadTeamApprovals()
    // Used to hide Approve on your own sheet. The server refuses it as well.
    employeeService
      .getMe()
      .then((me) => setMyEmployeeId(me.id))
      .catch(() => setMyEmployeeId(null))
  }, [loadTeamApprovals, canApprove])

  const handleHourChange = (rowId: string, dayIdx: number, val: number) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id === rowId) {
          const newH = [...r.hours]
          newH[dayIdx] = Math.max(0, Math.min(24, val))
          return { ...r, hours: newH }
        }
        return r
      }),
    )
  }

  const handleRowFieldChange = (rowId: string, field: 'client' | 'project' | 'task', val: string) => {
    setRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, [field]: val } : r)),
    )
  }

  const handleAddRow = () => {
    setRows([...rows, blankRow()])
  }

  const handleDeleteRow = (rowId: string) => {
    if (rows.length <= 1) return
    setRows((prev) => prev.filter((r) => r.id !== rowId))
  }

  /** The API needs client, project and task on every row. */
  const filledRows = () => {
    const kept = rows.filter(
      (r) => r.client.trim() || r.project.trim() || r.task.trim() || r.hours.some((h) => h > 0),
    )
    const incomplete = kept.find((r) => !r.client.trim() || !r.project.trim() || !r.task.trim())
    if (incomplete) {
      throw new Error('Fill in client, project and task on every row you use.')
    }
    return kept.map((r) => ({
      ...r,
      client: r.client.trim(),
      project: r.project.trim(),
      task: r.task.trim(),
    }))
  }

  const saveRows = async () => {
    const saved = await timesheetService.saveTimesheet({ weekStartDate, rows: filledRows() })
    setTimesheetId(saved.id)
    setStatus(saved.status)
    return saved
  }

  const handleSaveDraft = async () => {
    try {
      setSaving(true)
      setError(null)
      setNotice(null)
      await saveRows()
      setNotice('Saved.')
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save the timesheet.'))
    } finally {
      setSaving(false)
    }
  }

  const handleSubmit = async () => {
    try {
      setSaving(true)
      setError(null)
      setNotice(null)
      const saved = await saveRows()
      const submitted = await timesheetService.updateStatus(saved.id, 'SUBMITTED')
      setStatus(submitted.status)
      setNotice('Sent to your manager for approval.')
      void loadTeamApprovals()
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not submit the timesheet.'))
    } finally {
      setSaving(false)
    }
  }

  /** Optimistic decision; rolls back and shows the error if the server refuses. */
  const decide = async (id: string, next: 'APPROVED' | 'REJECTED') => {
    const previous = allTimesheets.find((t) => t.id === id)?.status
    setError(null)
    setAllTimesheets((prev) => prev.map((t) => (t.id === id ? { ...t, status: next } : t)))
    try {
      await timesheetService.updateStatus(id, next)
      if (id === timesheetId) setStatus(next)
      return true
    } catch (err) {
      if (previous) {
        setAllTimesheets((prev) => prev.map((t) => (t.id === id ? { ...t, status: previous } : t)))
      }
      setError(apiErrorMessage(err, `Could not ${next === 'APPROVED' ? 'approve' : 'return'} the timesheet.`))
      return false
    }
  }

  const handleApprove = async (idToApprove: string) => {
    setApprovingId(idToApprove)
    await decide(idToApprove, 'APPROVED')
    setApprovingId(null)
  }

  const confirmReject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!targetRejectId) return
    setRejecting(true)
    await decide(targetRejectId, 'REJECTED')
    setRejecting(false)
    setTargetRejectId(null)
  }

  const calculateTotal = (row: TimeRow) => row.hours.reduce((a, b) => a + (Number(b) || 0), 0)
  const grandTotal = rows.reduce((acc, r) => acc + calculateTotal(r), 0)
  const billableTotal = billableOf(rows)

  const pendingApprovals = allTimesheets.filter((t) => t.status === 'SUBMITTED')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-hairline">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-pine uppercase tracking-wider">
            <Timer size={14} /> Time & Productivity Suite
          </div>
          <h1 className="text-xl font-display font-bold text-ink mt-0.5">
            Weekly Timesheets & Approvals
          </h1>
          <p className="text-xs text-muted mt-0.5">
            Track daily work hours, project tasks, and process manager sign-offs.
          </p>
        </div>

        {/* Tab Switcher for Managers / Owners */}
        {canApprove && (
          <Tabs
            variant="pill"
            aria-label="Timesheet view"
            tabs={[
              { key: 'my', label: 'My Timesheet', icon: User },
              {
                key: 'approvals',
                label: 'Team Approvals',
                icon: Users,
                count: pendingApprovals.length > 0 ? pendingApprovals.length : null,
              },
            ]}
            value={activeTab}
            onChange={setActiveTab}
          />
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 bg-rose-50 border border-rose-200 rounded-card flex items-center gap-2 text-xs text-rose-800"
        >
          <AlertCircle size={15} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <TabPanel tabKey={activeTab === 'approvals' && canApprove ? 'approvals' : 'my'}>
      {activeTab === 'approvals' && canApprove ? (
        /* Team Approvals Tab */
        <div className="space-y-4">
          <div className="bg-surface rounded-card p-4">
            <h2 className="text-sm font-bold text-ink mb-1">Pending Team Submissions</h2>
            <p className="text-xs text-muted">
              Review, approve or return weekly timesheets submitted by your direct reports and department team.
            </p>
          </div>

          <div className="bg-surface rounded-card overflow-hidden">
            {loadingApprovals ? (
              <div className="p-8 text-center text-xs text-muted">
                <Loader2 size={18} className="animate-spin mx-auto mb-2 text-pine" />
                Loading submissions...
              </div>
            ) : allTimesheets.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted">
                No timesheet submissions found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-hairline bg-wash/50 text-muted font-bold">
                      <th className="p-3">Employee</th>
                      <th className="p-3">Week</th>
                      <th className="p-3 text-center">Total Hours</th>
                      <th className="p-3 text-center">Billable</th>
                      <th className="p-3 text-center">Status</th>
                      <th className="p-3 text-right">Decisions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {allTimesheets.map((ts) => (
                      <tr key={ts.id} className="hover:bg-wash/30 transition">
                        <td className="p-3 font-semibold text-ink">
                          {ts.employeeName || 'Team Member'}
                        </td>
                        <td className="p-3 text-muted">
                          {ts.weekStartDate ? formatWeek(ts.weekStartDate) : '—'}
                        </td>
                        <td className="p-3 text-center font-bold text-ink">
                          {ts.totalHours ?? 0} hrs
                        </td>
                        <td className="p-3 text-center text-muted">
                          {billableOf(ts.rows)} hrs
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              ts.status === 'APPROVED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : ts.status === 'SUBMITTED'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : ts.status === 'REJECTED'
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                    : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {ts.status}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          {ts.status === 'SUBMITTED' && myEmployeeId && ts.employeeId === myEmployeeId ? (
                            <span className="text-[11px] text-muted">Your own sheet</span>
                          ) : ts.status === 'SUBMITTED' ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setTargetRejectId(ts.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-ctl border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold text-xs cursor-pointer"
                              >
                                <XCircle size={12} />
                                Return
                              </button>
                              <button
                                onClick={() => handleApprove(ts.id)}
                                disabled={approvingId === ts.id}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-ctl bg-pine hover:bg-pine-deep text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                              >
                                {approvingId === ts.id ? (
                                  <Loader2 size={12} className="animate-spin" />
                                ) : (
                                  <Check size={12} />
                                )}
                                Approve
                              </button>
                            </div>
                          ) : ts.status === 'APPROVED' ? (
                            <span className="text-[11px] text-muted font-medium">Approved & Locked</span>
                          ) : ts.status === 'REJECTED' ? (
                            <span className="text-[11px] text-rose-600 font-medium">Returned for Revisions</span>
                          ) : (
                            <span className="text-[11px] text-muted italic">Draft</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* My Timesheet Tab */
        <div className="space-y-6">
          {status === 'REJECTED' && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-card flex items-start gap-3 text-rose-900">
              <AlertCircle size={18} className="text-rose-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-rose-950">Your manager sent this timesheet back</h4>
                <p className="text-[11px] text-rose-700 mt-1">
                  Fix the rows below and press "Resubmit for approval".
                </p>
              </div>
            </div>
          )}

          {notice && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-card text-xs text-emerald-800">
              {notice}
            </div>
          )}

          {/* Action Ribbon */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-surface rounded-card">
            <div className="flex items-center gap-3">
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  status === 'APPROVED'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : status === 'SUBMITTED'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : status === 'REJECTED'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                Status: {status}
              </span>
              <div className="flex items-center gap-1 text-xs text-muted">
                <button
                  onClick={() => {
                    setNotice(null)
                    setWeekStartDate((w) => addWeeks(w, -1))
                  }}
                  className="p-1 rounded hover:bg-wash cursor-pointer"
                  title="Previous week"
                >
                  <ChevronLeft size={14} />
                </button>
                <span className="font-semibold text-ink">Week of {formatWeek(weekStartDate)}</span>
                <button
                  onClick={() => {
                    setNotice(null)
                    setWeekStartDate((w) => addWeeks(w, 1))
                  }}
                  disabled={weekStartDate >= thisWeek}
                  className="p-1 rounded hover:bg-wash cursor-pointer disabled:opacity-30"
                  title="Next week"
                >
                  <ChevronRight size={14} />
                </button>
                {loading && <Loader2 size={12} className="animate-spin text-pine" />}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {(status === 'DRAFT' || status === 'REJECTED') && (
                <>
                  <button
                    onClick={handleSaveDraft}
                    disabled={saving || loading}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-ctl border border-hairline bg-surface hover:bg-wash text-xs font-semibold text-ink transition cursor-pointer disabled:opacity-50"
                  >
                    <Save size={13} /> {saving ? 'Saving…' : 'Save draft'}
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={saving || loading}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-ctl bg-pine hover:bg-pine-deep text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
                  >
                    <Send size={13} /> {status === 'REJECTED' ? 'Resubmit for approval' : 'Submit for approval'}
                  </button>
                </>
              )}
              {status === 'SUBMITTED' && (
                <span className="text-xs text-amber-700 font-medium bg-amber-50 px-2.5 py-1 rounded-ctl border border-amber-200">
                  Waiting for manager approval
                </span>
              )}
              {status === 'APPROVED' && (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-ctl border border-emerald-200">
                  <CheckCircle size={13} /> Approved and locked
                </span>
              )}
            </div>
          </div>

          {/* Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-surface p-4 rounded-card">
              <span className="text-muted text-xs font-medium">Total Weekly Hours</span>
              <p className="text-xl font-bold text-ink mt-1">{grandTotal} hrs</p>
              <span className="text-[11px] text-muted">Target: 40 hrs</span>
            </div>
            <div className="bg-surface p-4 rounded-card">
              <span className="text-muted text-xs font-medium">Billable Hours</span>
              <p className="text-xl font-bold text-pine mt-1">{billableTotal} hrs</p>
              <span className="text-[11px] text-muted">
                {grandTotal > 0 ? Math.round((billableTotal / grandTotal) * 100) : 0}% Billable
              </span>
            </div>
            <div className="bg-surface p-4 rounded-card">
              <span className="text-muted text-xs font-medium">Timesheet Status</span>
              <p
                className={`text-xl font-bold mt-1 ${
                  status === 'APPROVED'
                    ? 'text-emerald-700'
                    : status === 'SUBMITTED'
                      ? 'text-amber-600'
                      : status === 'REJECTED'
                        ? 'text-rose-600'
                        : 'text-slate-700'
                }`}
              >
                {status}
              </p>
              <span className="text-[11px] text-muted">
                {locked ? 'Locked' : 'Editable'}
              </span>
            </div>
          </div>

          {/* Grid Table */}
          <div className="bg-surface rounded-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-hairline bg-wash/40 text-muted font-bold">
                    <th className="p-3 w-40">Client / Project</th>
                    <th className="p-3 min-w-[140px]">Task Description</th>
                    <th className="p-3 w-24">Type</th>
                    {days.map((d) => (
                      <th key={d} className="p-2 text-center w-14">
                        {d}
                      </th>
                    ))}
                    <th className="p-3 text-right w-16">Total</th>
                    <th className="p-2 w-8"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {rows.map((row) => (
                    <tr key={row.id} className="hover:bg-wash/20 transition">
                      <td className="p-3">
                        <input
                          type="text"
                          disabled={locked}
                          placeholder="Client name"
                          value={row.client}
                          onChange={(e) => handleRowFieldChange(row.id, 'client', e.target.value)}
                          className="font-semibold text-xs text-ink bg-transparent border-0 border-b border-transparent focus:border-pine focus:outline-none w-full"
                        />
                        <input
                          type="text"
                          disabled={locked}
                          placeholder="Project name"
                          value={row.project}
                          onChange={(e) => handleRowFieldChange(row.id, 'project', e.target.value)}
                          className="text-[11px] text-muted bg-transparent border-0 border-b border-transparent focus:border-pine focus:outline-none w-full mt-1"
                        />
                      </td>
                      <td className="p-3">
                        <input
                          type="text"
                          disabled={locked}
                          placeholder="What did you work on?"
                          value={row.task}
                          onChange={(e) => handleRowFieldChange(row.id, 'task', e.target.value)}
                          className="w-full bg-transparent border-0 border-b border-transparent focus:border-pine focus:outline-none text-xs text-ink"
                        />
                      </td>
                      <td className="p-3">
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() =>
                            setRows((prev) =>
                              prev.map((r) =>
                                r.id === row.id ? { ...r, isBillable: !r.isBillable } : r,
                              ),
                            )
                          }
                          className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                            row.isBillable
                              ? 'bg-pine-tint text-pine border border-pine/20'
                              : 'bg-wash text-muted'
                          }`}
                        >
                          {row.isBillable ? 'Billable' : 'Non-Billable'}
                        </button>
                      </td>
                      {row.hours.map((h, dayIdx) => (
                        <td key={dayIdx} className="p-1.5 text-center">
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            max="24"
                            disabled={locked}
                            value={h}
                            onChange={(e) =>
                              handleHourChange(row.id, dayIdx, parseFloat(e.target.value) || 0)
                            }
                            className="w-12 text-center py-1 rounded border border-hairline text-xs font-semibold focus:border-pine focus:outline-none bg-wash/30 disabled:bg-wash"
                          />
                        </td>
                      ))}
                      <td className="p-3 text-right font-bold text-ink">
                        {calculateTotal(row)}h
                      </td>
                      <td className="p-2 text-center">
                        {!locked && rows.length > 1 && (
                          <button
                            onClick={() => handleDeleteRow(row.id)}
                            className="text-muted hover:text-rose-600 transition p-1 cursor-pointer"
                            title="Remove row"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-3.5 bg-wash/40 border-t border-hairline flex items-center justify-between">
              <button
                onClick={handleAddRow}
                disabled={locked}
                className="flex items-center gap-1.5 text-xs font-bold text-pine hover:text-pine-deep cursor-pointer disabled:opacity-50"
              >
                <Plus size={14} /> Add Project Row
              </button>

              <div className="text-xs font-bold text-ink">
                Weekly Total:{' '}
                <span className="text-pine text-sm font-bold ml-1">{grandTotal} Hours</span>
              </div>
            </div>
          </div>
        </div>
      )}
      </TabPanel>

      {/* Return dialog */}
      {targetRejectId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 backdrop-blur-2xs p-4">
          <div className="bg-surface border border-hairline w-full max-w-md p-5 rounded-card shadow-overlay text-ink">
            <h3 className="text-sm font-bold text-ink flex items-center gap-2 mb-1">
              <XCircle size={16} className="text-rose-600" />
              Send this timesheet back?
            </h3>
            <p className="text-xs text-muted mb-4">
              The employee can fix it and submit again. Tell them what to change.
            </p>
            <form onSubmit={confirmReject} className="flex justify-end gap-2 pt-2 border-t border-hairline">
              <button
                type="button"
                onClick={() => setTargetRejectId(null)}
                className="px-3 py-1.5 rounded-ctl border border-hairline text-muted hover:bg-wash text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={rejecting}
                className="px-4 py-1.5 rounded-ctl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                {rejecting ? 'Sending back…' : 'Send back'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
