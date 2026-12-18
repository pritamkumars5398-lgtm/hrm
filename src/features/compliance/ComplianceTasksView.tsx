import { useCallback, useEffect, useState } from 'react'
import { Plus, AlertCircle, CheckCircle } from 'lucide-react'
import { apiClient, apiErrorMessage } from '@/services/apiClient'
import { complianceService } from './complianceService'
import type { ComplianceTask } from './complianceService'
import { statusLabel, statusTone } from './complianceUi'

type EmployeeOption = { id: string; firstName: string; lastName: string }

/** Statuses an assignee may move their own task to (the backend enforces the same list). */
const ASSIGNEE_STATUSES: ComplianceTask['status'][] = ['OPEN', 'IN_PROGRESS', 'PENDING_REVIEW', 'COMPLETED', 'BLOCKED']
const MANAGER_STATUSES: ComplianceTask['status'][] = [...ASSIGNEE_STATUSES, 'REJECTED', 'CANCELLED']

export default function ComplianceTasksView({ canManage }: { canManage: boolean }) {
  const [tasks, setTasks] = useState<ComplianceTask[]>([])
  const [employees, setEmployees] = useState<EmployeeOption[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const [showAdd, setShowAdd] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [assignedToId, setAssignedToId] = useState('')
  const [priority, setPriority] = useState<ComplianceTask['priority']>('MEDIUM')
  const [dueDate, setDueDate] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setTasks(await complianceService.getTasks())
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load tasks.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  // Names for the assignee column and the "assign to" picker. Needs
  // employees.view; without it we just show the raw id.
  useEffect(() => {
    apiClient
      .get<EmployeeOption[]>('/employees')
      .then((res) => setEmployees(Array.isArray(res.data) ? res.data : []))
      .catch(() => setEmployees([]))
  }, [])

  const nameOf = (id: string) => {
    const e = employees.find((x) => x.id === id)
    return e ? `${e.firstName} ${e.lastName}` : id
  }

  const changeStatus = async (task: ComplianceTask, status: string) => {
    setBusyId(task.id)
    setError(null)
    try {
      const updated = await complianceService.updateTaskStatus(task.id, status)
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, ...updated, assignedToMe: t.assignedToMe } : t)))
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not update the task.'))
    } finally {
      setBusyId(null)
    }
  }

  const create = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setFormError(null)
    try {
      await complianceService.createTask({ title, description, assignedToId, priority, dueDate })
      setShowAdd(false)
      setTitle('')
      setDescription('')
      setAssignedToId('')
      setPriority('MEDIUM')
      setDueDate('')
      await load()
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Could not create the task.'))
    } finally {
      setSaving(false)
    }
  }

  if (loading && tasks.length === 0) {
    return <div className="p-8 text-center text-muted text-xs animate-pulse">Loading tasks...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-sm text-ink">Tasks</h3>
        {canManage && (
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold px-4 py-2.5 rounded-xl cursor-pointer text-xs transition"
          >
            <Plus size={14} /> Add task
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center justify-between">
          <span className="flex items-center gap-2"><AlertCircle size={16} /> {error}</span>
          <button onClick={() => void load()} className="font-bold underline cursor-pointer">Try again</button>
        </div>
      )}

      <div className="bg-white rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-wash border-b border-hairline text-muted font-semibold uppercase text-[10px]">
              <tr>
                <th className="p-3">Task</th>
                <th className="p-3">Assigned to</th>
                <th className="p-3">Priority</th>
                <th className="p-3">Due</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {tasks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-muted text-xs">No tasks yet.</td>
                </tr>
              ) : (
                tasks.map((task) => {
                  const canEdit = canManage || task.assignedToMe
                  const options = canManage ? MANAGER_STATUSES : ASSIGNEE_STATUSES
                  return (
                    <tr key={task.id} className="hover:bg-wash/30 transition">
                      <td className="p-3">
                        <p className="font-semibold text-ink">{task.title}</p>
                        {task.description && <p className="text-[10px] text-muted max-w-xs truncate">{task.description}</p>}
                      </td>
                      <td className="p-3 text-ink">
                        {task.assignedToMe ? 'You' : nameOf(task.assignedToId)}
                      </td>
                      <td className="p-3 text-muted">{task.priority.charAt(0) + task.priority.slice(1).toLowerCase()}</td>
                      <td className="p-3 text-ink whitespace-nowrap">{task.dueDate}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusTone(task.status)}`}>
                          {statusLabel(task.status)}
                        </span>
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        {canEdit && task.status !== 'COMPLETED' && task.status !== 'CANCELLED' ? (
                          <div className="flex items-center justify-end gap-2">
                            <select
                              value={task.status}
                              disabled={busyId === task.id}
                              onChange={(e) => void changeStatus(task, e.target.value)}
                              className="px-2 py-1 text-[11px] rounded-lg border border-hairline bg-white"
                            >
                              {!options.includes(task.status) && <option value={task.status}>{statusLabel(task.status)}</option>}
                              {options.map((s) => (
                                <option key={s} value={s}>{statusLabel(s)}</option>
                              ))}
                            </select>
                            <button
                              onClick={() => void changeStatus(task, 'COMPLETED')}
                              disabled={busyId === task.id}
                              className="flex items-center gap-1 px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-[10px] cursor-pointer disabled:opacity-50"
                            >
                              <CheckCircle size={11} /> Mark done
                            </button>
                          </div>
                        ) : canManage ? (
                          <select
                            value={task.status}
                            disabled={busyId === task.id}
                            onChange={(e) => void changeStatus(task, e.target.value)}
                            className="px-2 py-1 text-[11px] rounded-lg border border-hairline bg-white"
                          >
                            {MANAGER_STATUSES.map((s) => (
                              <option key={s} value={s}>{statusLabel(s)}</option>
                            ))}
                          </select>
                        ) : null}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form onSubmit={create} className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold font-display text-ink border-b border-hairline pb-3">Add task</h3>

            {formError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">{formError}</div>
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-ink">Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Upload signed NDA"
                className="w-full px-3 py-2 text-xs rounded-lg border border-hairline focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-ink">Details</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-hairline focus:border-cyan-500 focus:outline-none resize-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-ink">Assign to</label>
              <select
                required
                value={assignedToId}
                onChange={(e) => setAssignedToId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-hairline focus:border-cyan-500 focus:outline-none bg-white"
              >
                <option value="">Choose a person</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>{e.firstName} {e.lastName}</option>
                ))}
              </select>
              {employees.length === 0 && (
                <p className="text-[10px] text-muted">You need permission to view employees to pick someone.</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-ink">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as ComplianceTask['priority'])}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-hairline focus:border-cyan-500 focus:outline-none bg-white"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-ink">Due date</label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-hairline focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t border-hairline">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 py-2 border border-hairline rounded-xl text-xs font-bold text-muted hover:bg-wash transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Add task'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
