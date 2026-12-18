import { useState, useEffect, useCallback } from 'react'
import {
  UserCheck,
  CheckCircle,
  Clock,
  Search,
  X,
  Calendar,
  ListChecks,
  Users,
  Plus,
  AlertCircle,
  BadgeCheck,
} from 'lucide-react'
import {
  onboardingService,
  type OnboardingData,
  type OnboardingRecord,
  type OnboardingTask,
} from '@/services/onboardingService'
import { apiErrorMessage } from '@/services/apiClient'

const CATEGORY_COLORS: Record<OnboardingTask['category'], string> = {
  HR: 'bg-teal-50 text-teal-700 border-teal-200',
  IT: 'bg-purple-50 text-purple-700 border-purple-200',
  MANAGER: 'bg-blue-50 text-blue-700 border-blue-200',
  EMPLOYEE: 'bg-amber-50 text-amber-700 border-amber-200',
}

const SCOPE_COPY: Record<OnboardingData['scope'], string> = {
  company: 'Everyone who is onboarding in the company.',
  team: 'People in your team who are onboarding.',
  me: 'Your own onboarding checklist.',
}

/** Progress the same way the backend does: completed tasks / all tasks. */
function withTasks(record: OnboardingRecord, tasks: OnboardingTask[]): OnboardingRecord {
  const done = tasks.filter((t) => t.status === 'COMPLETED').length
  return {
    ...record,
    tasks,
    checklistProgress: tasks.length === 0 ? 0 : Math.round((done / tasks.length) * 100),
  }
}

const inputClass =
  'w-full px-3 py-2 rounded-lg border border-hairline focus:border-teal-500 focus:outline-none'

export default function OnboardingTrackerPage() {
  const [data, setData] = useState<OnboardingData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'IN_PROGRESS' | 'COMPLETED'>('ALL')

  const [activeId, setActiveId] = useState<string | null>(null)
  const [modalError, setModalError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [taskForm, setTaskForm] = useState({
    title: '',
    category: 'HR' as OnboardingTask['category'],
    dueDate: '',
  })

  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      setData(await onboardingService.getOnboardings())
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load onboarding records.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const items = data?.records ?? []
  // Company or team scope means the backend lets this person add tasks and finish onboarding.
  const canManage = data?.scope === 'company' || data?.scope === 'team'
  const activeItem = items.find((i) => i.id === activeId) ?? null

  const replaceRecord = (next: OnboardingRecord) =>
    setData((prev) =>
      prev ? { ...prev, records: prev.records.map((r) => (r.id === next.id ? next : r)) } : prev,
    )

  /** Optimistic toggle; rolls back and shows the error if the server refuses. */
  const handleToggleTask = async (item: OnboardingRecord, task: OnboardingTask) => {
    const nextStatus: OnboardingTask['status'] = task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED'
    setModalError(null)
    replaceRecord(
      withTasks(
        item,
        item.tasks.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)),
      ),
    )
    try {
      await onboardingService.updateTaskStatus(task.id, nextStatus)
    } catch (err) {
      replaceRecord(item)
      setModalError(apiErrorMessage(err, 'Could not update the task.'))
    }
  }

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeItem || !taskForm.title.trim()) return
    setBusy(true)
    setModalError(null)
    try {
      const task = await onboardingService.addTask(activeItem.employeeId, {
        title: taskForm.title.trim(),
        category: taskForm.category,
        ...(taskForm.dueDate ? { dueDate: taskForm.dueDate } : {}),
      })
      replaceRecord(withTasks(activeItem, [...activeItem.tasks, task]))
      setTaskForm({ title: '', category: taskForm.category, dueDate: '' })
    } catch (err) {
      setModalError(apiErrorMessage(err, 'Could not add the task.'))
    } finally {
      setBusy(false)
    }
  }

  const handleComplete = async () => {
    if (!activeItem) return
    setBusy(true)
    setModalError(null)
    try {
      await onboardingService.completeOnboarding(activeItem.employeeId)
      replaceRecord({ ...activeItem, status: 'COMPLETED' })
    } catch (err) {
      setModalError(apiErrorMessage(err, 'Could not finish onboarding.'))
    } finally {
      setBusy(false)
    }
  }

  const q = search.toLowerCase()
  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.employeeName.toLowerCase().includes(q) ||
      item.jobTitle.toLowerCase().includes(q) ||
      item.department.toLowerCase().includes(q)
    const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const activeCount = items.filter((i) => i.status === 'IN_PROGRESS').length
  const completedCount = items.filter((i) => i.status === 'COMPLETED').length
  const avgProgress =
    items.length > 0 ? Math.round(items.reduce((acc, i) => acc + i.checklistProgress, 0) / items.length) : 0
  const allDone = activeItem ? activeItem.tasks.every((t) => t.status === 'COMPLETED') : false

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 to-teal-950 text-white p-6 rounded-2xl border border-teal-500/20 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-teal-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <UserCheck size={14} /> Onboarding
          </div>
          <h1 className="text-2xl font-bold font-display">New joiner checklists</h1>
          <p className="text-slate-300 text-sm mt-1">
            {data ? SCOPE_COPY[data.scope] : 'Induction tasks for new joiners.'}
          </p>
        </div>
        {canManage && (
          <p className="text-[11px] text-teal-100/80 max-w-xs">
            Onboarding starts on its own when you hire a candidate in Recruitment.
          </p>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
          <button onClick={() => void loadData()} className="font-bold underline cursor-pointer">
            Try again
          </button>
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl">
          <div className="flex items-center justify-between text-muted text-xs font-medium">
            <span>In progress</span>
            <Clock size={16} className="text-teal-600" />
          </div>
          <p className="text-2xl font-bold text-teal-600 mt-2">{activeCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl">
          <div className="flex items-center justify-between text-muted text-xs font-medium">
            <span>Completed</span>
            <CheckCircle size={16} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-600 mt-2">{completedCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl">
          <div className="flex items-center justify-between text-muted text-xs font-medium">
            <span>Average progress</span>
            <ListChecks size={16} className="text-teal-600" />
          </div>
          <p className="text-2xl font-bold text-ink mt-2">{avgProgress}%</p>
        </div>
      </div>

      {/* Controls & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-3 rounded-xl">
        <div className="flex items-center gap-2">
          {(['ALL', 'IN_PROGRESS', 'COMPLETED'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition cursor-pointer ${
                statusFilter === st ? 'bg-slate-900 text-white' : 'text-muted hover:bg-wash'
              }`}
            >
              {st === 'ALL' ? `All (${items.length})` : st === 'IN_PROGRESS' ? 'In progress' : 'Completed'}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search name, role, department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-hairline focus:outline-none focus:border-teal-500 bg-wash/30"
          />
        </div>
      </div>

      {loading && items.length === 0 && <p className="text-xs text-muted">Loading onboarding…</p>}

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {filteredItems.map((item) => {
          const done = item.tasks.filter((t) => t.status === 'COMPLETED').length
          return (
            <div
              key={item.id}
              className="bg-white p-5 rounded-2xl hover:border-teal-400 transition flex flex-col justify-between space-y-4"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="size-10 rounded-full bg-teal-100 text-teal-800 font-bold flex items-center justify-center text-xs">
                    {item.employeeName.slice(0, 2).toUpperCase()}
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      item.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.status === 'COMPLETED' ? 'COMPLETED' : 'IN PROGRESS'}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-sm text-ink">{item.employeeName}</h3>
                  <p className="text-xs text-muted">
                    {item.jobTitle} • {item.department}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] text-muted mt-1.5">
                    <Calendar size={12} />
                    <span>Joined {item.joiningDate}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-muted mt-0.5">
                    <Users size={12} />
                    <span>Buddy: {item.buddy || 'None'}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold">
                    <span className="text-muted">Checklist</span>
                    <span className="text-teal-600">{item.checklistProgress}%</span>
                  </div>
                  <div className="w-full bg-wash h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        item.checklistProgress === 100 ? 'bg-emerald-500' : 'bg-teal-500'
                      }`}
                      style={{ width: `${item.checklistProgress}%` }}
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  setModalError(null)
                  setActiveId(item.id)
                }}
                className="w-full py-2 px-3 bg-wash hover:bg-teal-50 text-slate-800 hover:text-teal-800 font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 border border-hairline cursor-pointer"
              >
                <ListChecks size={14} className="text-teal-600" />
                Open checklist ({done}/{item.tasks.length})
              </button>
            </div>
          )
        })}

        {!loading && !error && filteredItems.length === 0 && (
          <div className="col-span-full bg-white p-12 text-center rounded-2xl border border-dashed border-hairline text-muted">
            <UserCheck size={32} className="mx-auto mb-2 text-slate-300" />
            <p className="font-semibold text-sm">No onboarding records</p>
            <p className="text-xs mt-1">They appear here when someone is hired.</p>
          </div>
        )}
      </div>

      {/* Checklist */}
      {activeItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-lg p-6 rounded-2xl shadow-xl border border-hairline space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-teal-600 uppercase tracking-wider">Checklist</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      activeItem.status === 'COMPLETED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {activeItem.status === 'COMPLETED' ? 'Completed' : `${activeItem.checklistProgress}% done`}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-ink mt-1">{activeItem.employeeName}</h3>
                <p className="text-xs text-muted">
                  {activeItem.jobTitle} • {activeItem.department} • Buddy: {activeItem.buddy || 'None'}
                </p>
              </div>
              <button onClick={() => setActiveId(null)} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
                <X size={18} />
              </button>
            </div>

            {modalError && (
              <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {modalError}
              </div>
            )}

            <div className="w-full bg-wash h-2 rounded-full overflow-hidden">
              <div
                className="bg-teal-500 h-full rounded-full transition-all duration-300"
                style={{ width: `${activeItem.checklistProgress}%` }}
              />
            </div>

            <div className="space-y-2.5 pt-2">
              {activeItem.tasks.length === 0 && <p className="text-xs text-muted">No tasks yet.</p>}
              {activeItem.tasks.map((task) => {
                const completed = task.status === 'COMPLETED'
                return (
                  <button
                    type="button"
                    key={task.id}
                    disabled={activeItem.status === 'COMPLETED'}
                    onClick={() => void handleToggleTask(activeItem, task)}
                    className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between gap-3 cursor-pointer select-none disabled:cursor-default ${
                      completed
                        ? 'bg-emerald-50/40 border-emerald-200 text-slate-700'
                        : 'bg-white border-hairline hover:border-teal-300 text-ink'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        readOnly
                        tabIndex={-1}
                        checked={completed}
                        className="size-4 rounded text-teal-600 border-gray-300 pointer-events-none"
                      />
                      <div>
                        <p className={`text-xs font-semibold ${completed ? 'line-through text-slate-400' : 'text-ink'}`}>
                          {task.title}
                        </p>
                        {task.description && <p className="text-[10px] text-muted mt-0.5">{task.description}</p>}
                        {task.dueDate && <p className="text-[10px] text-muted mt-0.5">Due {task.dueDate}</p>}
                      </div>
                    </div>
                    <span
                      className={`text-[9px] font-bold px-2 py-0.5 rounded border uppercase shrink-0 ${
                        CATEGORY_COLORS[task.category] ?? 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {task.category}
                    </span>
                  </button>
                )
              })}
            </div>

            {canManage && activeItem.status !== 'COMPLETED' && (
              <form onSubmit={handleAddTask} className="space-y-2 pt-3 border-t border-hairline text-xs">
                <p className="font-bold text-ink">Add a task</p>
                <input
                  type="text"
                  required
                  placeholder="e.g. Set up payroll bank details"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  className={inputClass}
                />
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={taskForm.category}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, category: e.target.value as OnboardingTask['category'] })
                    }
                    className={inputClass}
                  >
                    <option value="HR">HR</option>
                    <option value="IT">IT</option>
                    <option value="MANAGER">Manager</option>
                    <option value="EMPLOYEE">Employee</option>
                  </select>
                  <input
                    type="date"
                    value={taskForm.dueDate}
                    onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                    className={inputClass}
                  />
                  <button
                    type="submit"
                    disabled={busy || !taskForm.title.trim()}
                    className="flex items-center justify-center gap-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold disabled:opacity-50"
                  >
                    <Plus size={13} /> Add
                  </button>
                </div>
              </form>
            )}

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-hairline">
              {canManage && activeItem.status !== 'COMPLETED' ? (
                <button
                  disabled={busy || !allDone || activeItem.tasks.length === 0}
                  onClick={() => void handleComplete()}
                  title={allDone ? undefined : 'Finish every task first'}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs disabled:opacity-50"
                >
                  <BadgeCheck size={14} /> Finish onboarding
                </button>
              ) : (
                <span />
              )}
              <button
                onClick={() => setActiveId(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold text-xs hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
