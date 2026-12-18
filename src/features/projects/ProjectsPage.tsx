import { useCallback, useEffect, useMemo, useState } from 'react'
import { FolderKanban, Plus, Users, Calendar, Clock, Pencil, Trash2, Search, AlertCircle, X } from 'lucide-react'
import Card from '@/shared/components/Card'
import Button from '@/shared/components/Button'
import Badge, { type BadgeTone } from '@/shared/components/Badge'
import Drawer from '@/shared/components/Drawer'
import Input from '@/shared/components/Input'
import Select from '@/shared/components/Select'
import { useAuthStore } from '@/features/auth/store/authStore'
import { hasPermission } from '@/shared/config/navigation'
import { apiErrorMessage } from '@/services/apiClient'
import {
  projectsService,
  type Project,
  type ProjectPayload,
  type ProjectPerson,
  type ProjectStatus,
} from '@/services/projectsService'

const STATUS_LABEL: Record<ProjectStatus, string> = {
  ACTIVE: 'Active',
  ON_HOLD: 'On hold',
  COMPLETED: 'Completed',
}

const STATUS_TONE: Record<ProjectStatus, BadgeTone> = {
  ACTIVE: 'success',
  ON_HOLD: 'warning',
  COMPLETED: 'neutral',
}

type Filter = 'ALL' | ProjectStatus

function formatDate(key: string | null): string {
  if (!key) return '—'
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y!, m! - 1, d!).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function hours(n: number): string {
  return `${Number.isInteger(n) ? n : n.toFixed(1)} h`
}

type FormState = {
  name: string
  code: string
  client: string
  description: string
  status: ProjectStatus
  startDate: string
  endDate: string
  managerEmployeeId: string
  memberEmployeeIds: string[]
}

const EMPTY_FORM: FormState = {
  name: '',
  code: '',
  client: '',
  description: '',
  status: 'ACTIVE',
  startDate: '',
  endDate: '',
  managerEmployeeId: '',
  memberEmployeeIds: [],
}

function formFrom(p: Project): FormState {
  return {
    name: p.name,
    code: p.code,
    client: p.client ?? '',
    description: p.description ?? '',
    status: p.status,
    startDate: p.startDate ?? '',
    endDate: p.endDate ?? '',
    managerEmployeeId: p.managerEmployeeId ?? '',
    memberEmployeeIds: p.memberEmployeeIds,
  }
}

export default function ProjectsPage() {
  const permissions = useAuthStore((s) => s.user?.permissions)
  const canManage = hasPermission(permissions, 'projects.manage') || hasPermission(permissions, 'employees.manage')
  const seesAll = canManage || hasPermission(permissions, 'projects.view')

  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('ALL')

  // Detail drawer
  const [detail, setDetail] = useState<Project | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)

  // Create / edit drawer
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [people, setPeople] = useState<ProjectPerson[]>([])
  const [peopleError, setPeopleError] = useState<string | null>(null)
  const [memberSearch, setMemberSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setProjects(await projectsService.list())
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load projects.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const filtered = filter === 'ALL' ? projects : projects.filter((p) => p.status === filter)

  const openDetail = async (p: Project) => {
    setDetail(p)
    setDetailError(null)
    setDetailLoading(true)
    try {
      setDetail(await projectsService.get(p.id))
    } catch (err) {
      setDetailError(apiErrorMessage(err, 'Could not load this project.'))
    } finally {
      setDetailLoading(false)
    }
  }

  const openForm = async (p: Project | null) => {
    setEditing(p)
    setForm(p ? formFrom(p) : EMPTY_FORM)
    setFormError(null)
    setMemberSearch('')
    setFormOpen(true)
    setDetail(null)
    if (people.length === 0) {
      setPeopleError(null)
      try {
        setPeople(await projectsService.people())
      } catch (err) {
        setPeopleError(apiErrorMessage(err, 'Could not load employees.'))
      }
    }
  }

  const closeForm = useCallback(() => setFormOpen(false), [])
  const closeDetail = useCallback(() => setDetail(null), [])

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    if (!form.name.trim() || !form.code.trim()) {
      setFormError('Name and code are required.')
      return
    }
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      setFormError('End date cannot be before the start date.')
      return
    }
    setSaving(true)
    setFormError(null)
    const payload: ProjectPayload = {
      name: form.name.trim(),
      code: form.code.trim(),
      client: form.client.trim() || null,
      description: form.description.trim() || null,
      status: form.status,
      startDate: form.startDate || null,
      endDate: form.endDate || null,
      managerEmployeeId: form.managerEmployeeId || null,
      memberEmployeeIds: form.memberEmployeeIds,
    }
    try {
      if (editing) {
        const updated = await projectsService.update(editing.id, payload)
        setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
      } else {
        const created = await projectsService.create(payload)
        setProjects((prev) => [created, ...prev])
      }
      setFormOpen(false)
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Could not save the project.'))
    } finally {
      setSaving(false)
    }
  }

  const remove = async (p: Project) => {
    if (!window.confirm(`Delete project "${p.name}"? Timesheets keep their hours.`)) return
    setDetailError(null)
    try {
      await projectsService.remove(p.id)
      setProjects((prev) => prev.filter((x) => x.id !== p.id))
      setDetail(null)
    } catch (err) {
      setDetailError(apiErrorMessage(err, 'Could not delete the project.'))
    }
  }

  const toggleMember = (id: string) =>
    setForm((f) => ({
      ...f,
      memberEmployeeIds: f.memberEmployeeIds.includes(id)
        ? f.memberEmployeeIds.filter((m) => m !== id)
        : [...f.memberEmployeeIds, id],
    }))

  const visiblePeople = useMemo(() => {
    const q = memberSearch.trim().toLowerCase()
    if (!q) return people
    return people.filter((p) => p.name.toLowerCase().includes(q) || p.department.toLowerCase().includes(q))
  }, [people, memberSearch])

  const counts = useMemo(
    () => ({
      ALL: projects.length,
      ACTIVE: projects.filter((p) => p.status === 'ACTIVE').length,
      ON_HOLD: projects.filter((p) => p.status === 'ON_HOLD').length,
      COMPLETED: projects.filter((p) => p.status === 'COMPLETED').length,
    }),
    [projects],
  )

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[12px] font-semibold text-muted/70 uppercase tracking-wider mb-0.5">Delivery</p>
          <h1 className="font-display text-[26px] leading-tight font-semibold tracking-[-0.02em] text-ink flex items-center gap-2">
            <FolderKanban className="text-emerald-600" size={26} /> Projects
          </h1>
          <p className="mt-1 text-[13px] text-muted">
            {seesAll
              ? 'Every project in the company, who is on it, and the hours logged against it.'
              : 'Projects you manage or work on, and the hours logged against them.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-surface border border-hairline p-1 rounded-xl text-xs font-semibold">
            {(['ALL', 'ACTIVE', 'ON_HOLD', 'COMPLETED'] as Filter[]).map((st) => (
              <button
                key={st}
                onClick={() => setFilter(st)}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  filter === st ? 'bg-emerald-600 text-white' : 'text-muted hover:text-ink hover:bg-wash'
                }`}
              >
                {st === 'ALL' ? 'All' : STATUS_LABEL[st]} ({counts[st]})
              </button>
            ))}
          </div>

          {canManage && (
            <Button size="sm" onClick={() => void openForm(null)}>
              <Plus size={14} /> New project
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <AlertCircle size={14} /> {error}
          </span>
          <button onClick={() => void load()} className="font-semibold underline cursor-pointer">
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted">Loading projects…</p>
      ) : !error && filtered.length === 0 ? (
        <Card className="p-10 text-center">
          <FolderKanban className="mx-auto text-muted/60" size={32} />
          <p className="mt-3 font-semibold text-ink">
            {projects.length === 0 ? 'No projects yet' : 'No projects with this status'}
          </p>
          <p className="mt-1 text-[13px] text-muted">
            {projects.length > 0
              ? 'Pick another filter to see the rest.'
              : canManage
                ? 'Create a project, pick its manager and team, and hours from timesheets will show here.'
                : 'You are not on any project yet. Your manager adds you to one.'}
          </p>
          {canManage && projects.length === 0 && (
            <Button size="sm" className="mt-4" onClick={() => void openForm(null)}>
              <Plus size={14} /> New project
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((project) => (
            <button
              key={project.id}
              type="button"
              onClick={() => void openDetail(project)}
              className="text-left cursor-pointer"
            >
              <Card className="p-5 h-full flex flex-col justify-between hover:border-emerald-300 transition">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <Badge tone={STATUS_TONE[project.status]}>{STATUS_LABEL[project.status]}</Badge>
                    <span className="text-[11.5px] font-medium text-muted flex items-center gap-1">
                      <Calendar size={12} /> {project.endDate ? `Due ${formatDate(project.endDate)}` : 'No end date'}
                    </span>
                  </div>
                  <h3 className="font-semibold text-ink text-[15px] leading-snug">{project.name}</h3>
                  <p className="text-xs text-muted mt-1">
                    {project.code}
                    {project.client ? ` · ${project.client}` : ''}
                  </p>
                  {project.manager && (
                    <p className="text-xs text-muted mt-2">Manager: {project.manager.name}</p>
                  )}
                </div>

                <div className="mt-5 pt-3.5 border-t border-hairline flex items-center justify-between text-xs text-muted">
                  <span className="flex items-center gap-1.5">
                    <Users size={14} /> {project.members.length} {project.members.length === 1 ? 'member' : 'members'}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock size={13} className="text-emerald-600" /> {hours(project.loggedHours)} logged
                  </span>
                </div>
              </Card>
            </button>
          ))}
        </div>
      )}

      {/* Detail */}
      <Drawer
        open={detail !== null}
        onClose={closeDetail}
        title={detail?.name ?? ''}
        subtitle={detail ? `${detail.code}${detail.client ? ` · ${detail.client}` : ''}` : undefined}
      >
        {detail && (
          <div className="space-y-5 text-[13px]">
            {detailError && (
              <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {detailError}
              </div>
            )}

            <div className="flex items-center gap-2">
              <Badge tone={STATUS_TONE[detail.status]}>{STATUS_LABEL[detail.status]}</Badge>
              <span className="text-muted text-xs">
                {formatDate(detail.startDate)} – {formatDate(detail.endDate)}
              </span>
            </div>

            {detail.description && <p className="text-ink whitespace-pre-line">{detail.description}</p>}

            <div>
              <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-1.5">Manager</p>
              <p className="text-ink">{detail.manager?.name ?? 'Not set'}</p>
            </div>

            <div>
              <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-1.5">
                Team ({detail.members.length})
              </p>
              {detail.members.length === 0 ? (
                <p className="text-muted">No members yet.</p>
              ) : (
                <ul className="space-y-1">
                  {detail.members.map((m) => (
                    <li key={m.id} className="flex justify-between">
                      <span className="text-ink">{m.name}</span>
                      <span className="text-muted text-xs">{m.department}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-1.5">Hours from timesheets</p>
              <div className="grid grid-cols-2 gap-3">
                <Card className="p-3">
                  <p className="text-xs text-muted">Logged</p>
                  <p className="text-lg font-semibold text-ink">{hours(detail.loggedHours)}</p>
                </Card>
                <Card className="p-3">
                  <p className="text-xs text-muted">Approved</p>
                  <p className="text-lg font-semibold text-emerald-700">{hours(detail.approvedHours)}</p>
                </Card>
              </div>
              <p className="mt-1.5 text-[11px] text-muted">
                Counts submitted and approved timesheet rows whose project is “{detail.name}” or “{detail.code}”.
              </p>
              {detailLoading && <p className="mt-2 text-xs text-muted">Loading hours…</p>}
              {detail.hoursByEmployee && detail.hoursByEmployee.length > 0 && (
                <table className="mt-3 w-full text-xs">
                  <thead>
                    <tr className="text-muted border-b border-hairline">
                      <th className="py-1.5 text-left font-medium">Person</th>
                      <th className="py-1.5 text-right font-medium">Logged</th>
                      <th className="py-1.5 text-right font-medium">Approved</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.hoursByEmployee.map((h) => (
                      <tr key={h.employeeId} className="border-b border-hairline/60">
                        <td className="py-1.5 text-ink">{h.name}</td>
                        <td className="py-1.5 text-right">{hours(h.loggedHours)}</td>
                        <td className="py-1.5 text-right">{hours(h.approvedHours)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {canManage && (
              <div className="flex gap-2 pt-2 border-t border-hairline">
                <Button size="sm" variant="secondary" onClick={() => void openForm(detail)}>
                  <Pencil size={13} /> Edit
                </Button>
                <Button size="sm" variant="danger" onClick={() => void remove(detail)}>
                  <Trash2 size={13} /> Delete
                </Button>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Create / edit */}
      {canManage && (
        <Drawer open={formOpen} onClose={closeForm} title={editing ? 'Edit project' : 'New project'}>
          <form onSubmit={save} className="space-y-4">
            <Input
              label="Project name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Mobile app"
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Code"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="e.g. MOB"
                hint="Used to match timesheet rows."
              />
              <Input
                label="Client"
                value={form.client}
                onChange={(e) => setForm({ ...form, client: e.target.value })}
                placeholder="Optional"
              />
            </div>
            <div>
              <label htmlFor="prj-desc" className="block text-[13px] font-medium">
                Description
              </label>
              <textarea
                id="prj-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1.5 w-full rounded-ctl border border-hairline bg-surface px-3 py-2 text-[14px] focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Select
                label="Status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}
                options={(Object.keys(STATUS_LABEL) as ProjectStatus[]).map((s) => ({
                  value: s,
                  label: STATUS_LABEL[s],
                }))}
              />
              <Input
                label="Start"
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
              <Input
                label="End"
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </div>

            {peopleError && (
              <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {peopleError}
              </div>
            )}

            <Select
              label="Project manager"
              value={form.managerEmployeeId}
              onChange={(e) => setForm({ ...form, managerEmployeeId: e.target.value })}
              options={[
                { value: '', label: 'Not set' },
                ...people.map((p) => ({ value: p.id, label: `${p.name} · ${p.department}` })),
              ]}
            />

            <div>
              <p className="text-[13px] font-medium">Team members ({form.memberEmployeeIds.length})</p>
              <div className="relative mt-1.5">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search by name or department"
                  className="h-9 w-full rounded-ctl border border-hairline bg-surface pl-8 pr-3 text-[13px] focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="mt-2 max-h-56 overflow-y-auto rounded-ctl border border-hairline divide-y divide-hairline/60">
                {visiblePeople.length === 0 ? (
                  <p className="p-3 text-xs text-muted">No employees found.</p>
                ) : (
                  visiblePeople.map((p) => (
                    <label key={p.id} className="flex items-center gap-2.5 px-3 py-2 text-[13px] cursor-pointer hover:bg-wash">
                      <input
                        type="checkbox"
                        checked={form.memberEmployeeIds.includes(p.id)}
                        onChange={() => toggleMember(p.id)}
                        className="size-4 accent-emerald-600"
                      />
                      <span className="flex-1 text-ink">{p.name}</span>
                      <span className="text-xs text-muted">{p.department}</span>
                    </label>
                  ))
                )}
              </div>
            </div>

            {formError && (
              <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start justify-between gap-2">
                <span>{formError}</span>
                <button type="button" onClick={() => setFormError(null)} aria-label="Dismiss">
                  <X size={13} />
                </button>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" size="sm" onClick={closeForm}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Create project'}
              </Button>
            </div>
          </form>
        </Drawer>
      )}
    </div>
  )
}
