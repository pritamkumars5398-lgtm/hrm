import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  GitBranch,
  Plus,
  Play,
  Trash2,
  RefreshCw,
  AlertCircle,
  PauseCircle,
  ChevronRight,
  ArrowDown,
  ArrowUp,
  Pencil,
  UserCheck,
  Users,
  User,
  CheckCircle2,
  XCircle,
  X,
} from 'lucide-react'
import {
  workflowsService,
  type ApprovalWorkflow,
  type StepKind,
  type TestRunResult,
  type WorkflowModule,
  type WorkflowOptions,
  type WorkflowStep,
} from '../../services/workflowsService'
import Modal from '@/shared/components/Modal'
import Button from '@/shared/components/Button'
import Badge from '@/shared/components/Badge'
import { useAuthStore } from '@/features/auth/store/authStore'
import { hasPermission } from '@/shared/config/navigation'

const STEP_KIND_LABEL: Record<StepKind, string> = {
  REPORTING_MANAGER: 'Reporting manager',
  ROLE: 'Anyone with a role',
  EMPLOYEE: 'A named person',
}

const STEP_ICON: Record<StepKind, typeof User> = {
  REPORTING_MANAGER: UserCheck,
  ROLE: Users,
  EMPLOYEE: User,
}

function errorText(err: unknown, fallback: string) {
  return err instanceof Error && err.message ? err.message : fallback
}

type Draft = {
  id: string | null
  name: string
  module: WorkflowModule
  description: string
  steps: WorkflowStep[]
}

const emptyDraft = (): Draft => ({
  id: null,
  name: '',
  module: 'LEAVE',
  description: '',
  steps: [{ kind: 'REPORTING_MANAGER' }],
})

export default function WorkflowsPage() {
  const user = useAuthStore((s) => s.user)
  const canManage = hasPermission(user?.permissions ?? [], 'workflows.manage')

  const [workflows, setWorkflows] = useState<ApprovalWorkflow[]>([])
  const [options, setOptions] = useState<WorkflowOptions | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [testEmployeeId, setTestEmployeeId] = useState('')
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<TestRunResult | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [list, opts] = await Promise.all([workflowsService.getAll(), workflowsService.options()])
      setWorkflows(list)
      setOptions(opts)
      setSelectedId((cur) => (cur && list.some((w) => w.id === cur) ? cur : (list[0]?.id ?? null)))
    } catch (err) {
      setError(errorText(err, 'Could not load workflows.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (canManage) void load()
    else setLoading(false)
  }, [canManage, load])

  const selected = useMemo(
    () => workflows.find((w) => w.id === selectedId) ?? null,
    [workflows, selectedId],
  )

  useEffect(() => {
    setTestResult(null)
  }, [selectedId])

  const employeeName = (id?: string | null) =>
    options?.employees.find((e) => e.id === id)?.name ?? 'Unknown person'
  const roleName = (key?: string | null) => options?.roles.find((r) => r.key === key)?.label ?? key ?? ''

  const replace = (wf: ApprovalWorkflow) => {
    // Activating one workflow pauses the others in the same module, so reload the list.
    setWorkflows((prev) => {
      const next = prev.map((w) => (w.id === wf.id ? wf : w))
      return wf.isActive
        ? next.map((w) => (w.id !== wf.id && w.module === wf.module ? { ...w, isActive: false } : w))
        : next
    })
  }

  const handleToggle = async (wf: ApprovalWorkflow) => {
    setActionError(null)
    try {
      replace(await workflowsService.toggleStatus(wf.id))
    } catch (err) {
      setActionError(errorText(err, 'Could not change the status.'))
    }
  }

  const handleDelete = async (wf: ApprovalWorkflow) => {
    if (!confirm(`Delete "${wf.name}"?`)) return
    setActionError(null)
    try {
      await workflowsService.delete(wf.id)
      setWorkflows((prev) => prev.filter((w) => w.id !== wf.id))
      if (selectedId === wf.id) setSelectedId(null)
    } catch (err) {
      setActionError(errorText(err, 'Could not delete the workflow.'))
    }
  }

  const handleTestRun = async () => {
    if (!selected || !testEmployeeId) return
    setTesting(true)
    setActionError(null)
    try {
      setTestResult(await workflowsService.testRun(selected.id, testEmployeeId))
    } catch (err) {
      setActionError(errorText(err, 'Test run failed.'))
    } finally {
      setTesting(false)
    }
  }

  const openEdit = (wf: ApprovalWorkflow) => {
    setFormError(null)
    setDraft({
      id: wf.id,
      name: wf.name,
      module: wf.module,
      description: wf.description,
      steps: wf.steps.map((s) => ({ kind: s.kind, roleKey: s.roleKey, employeeId: s.employeeId, label: s.label })),
    })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft) return
    setFormError(null)
    if (!draft.name.trim()) {
      setFormError('Give the workflow a name.')
      return
    }
    for (const [i, s] of draft.steps.entries()) {
      if (s.kind === 'ROLE' && !s.roleKey) return setFormError(`Step ${i + 1}: pick a role.`)
      if (s.kind === 'EMPLOYEE' && !s.employeeId) return setFormError(`Step ${i + 1}: pick a person.`)
    }
    const steps = draft.steps.map((s) => ({
      kind: s.kind,
      ...(s.kind === 'ROLE' ? { roleKey: s.roleKey ?? undefined } : {}),
      ...(s.kind === 'EMPLOYEE' ? { employeeId: s.employeeId ?? undefined } : {}),
      ...(s.label?.trim() ? { label: s.label.trim() } : {}),
    }))
    const payload = {
      name: draft.name.trim(),
      module: draft.module,
      description: draft.description.trim(),
      steps,
    }
    setSaving(true)
    try {
      if (draft.id) {
        replace(await workflowsService.update(draft.id, payload))
      } else {
        const created = await workflowsService.create(payload)
        setWorkflows((prev) => [
          created,
          ...prev.map((w) => (w.module === created.module && created.isActive ? { ...w, isActive: false } : w)),
        ])
        setSelectedId(created.id)
      }
      setDraft(null)
    } catch (err) {
      setFormError(errorText(err, 'Could not save the workflow.'))
    } finally {
      setSaving(false)
    }
  }

  const updateStep = (i: number, patch: Partial<WorkflowStep>) =>
    setDraft((d) => (d ? { ...d, steps: d.steps.map((s, j) => (j === i ? { ...s, ...patch } : s)) } : d))
  const moveStep = (i: number, dir: -1 | 1) =>
    setDraft((d) => {
      if (!d) return d
      const j = i + dir
      if (j < 0 || j >= d.steps.length) return d
      const steps = [...d.steps]
      ;[steps[i], steps[j]] = [steps[j]!, steps[i]!]
      return { ...d, steps }
    })

  if (!canManage) {
    return (
      <div className="bg-surface rounded-card p-12 text-center text-muted">
        <GitBranch size={32} className="mx-auto text-pine mb-2 opacity-60" />
        <p className="font-semibold text-ink text-sm">You don't have access to approval workflows</p>
        <p className="text-xs mt-1">Ask the company owner for workflow access.</p>
      </div>
    )
  }

  const activeCount = workflows.filter((w) => w.isActive).length

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-hairline">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-pine uppercase tracking-wider">
            <GitBranch size={14} /> Approval workflows
          </div>
          <h1 className="text-xl font-display font-bold text-ink mt-0.5">Who approves what</h1>
          <p className="text-xs text-muted mt-0.5">
            For each module, set the approvers in order. One workflow per module is active at a time.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => void load()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-ctl border border-hairline bg-surface hover:bg-wash text-xs font-medium text-ink transition cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => {
              setFormError(null)
              setDraft(emptyDraft())
            }}
            disabled={!options}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-ctl bg-pine hover:bg-pine-deep text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
          >
            <Plus size={14} />
            <span>New workflow</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-ctl text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
          <button onClick={() => void load()} className="font-bold underline cursor-pointer">
            Retry
          </button>
        </div>
      )}
      {actionError && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-ctl text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle size={15} />
            <span>{actionError}</span>
          </div>
          <button onClick={() => setActionError(null)} className="cursor-pointer" aria-label="Dismiss">
            <X size={14} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* List */}
        <div className="lg:col-span-4 bg-surface rounded-card overflow-hidden">
          <div className="p-3 border-b border-hairline flex items-center justify-between bg-wash/40">
            <span className="text-xs font-bold text-ink">Workflows ({workflows.length})</span>
            <span className="text-[11px] font-semibold text-pine bg-pine-tint px-2 py-0.5 rounded-full">{activeCount} active</span>
          </div>
          <div className="divide-y divide-hairline max-h-[600px] overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center text-xs text-muted">
                <RefreshCw size={18} className="animate-spin mx-auto mb-2 text-pine" />
                Loading workflows...
              </div>
            ) : workflows.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted space-y-1">
                <p className="font-medium text-ink">No workflows yet</p>
                <p className="text-[11px]">Click "New workflow" to set up your first approval chain.</p>
              </div>
            ) : (
              workflows.map((wf) => {
                const isSelected = selected?.id === wf.id
                return (
                  <button
                    key={wf.id}
                    onClick={() => setSelectedId(wf.id)}
                    className={`w-full text-left p-3.5 text-xs cursor-pointer transition flex items-center justify-between gap-2 ${
                      isSelected ? 'bg-pine-tint/40' : 'hover:bg-wash/50'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`size-2 rounded-full shrink-0 ${wf.isActive ? 'bg-emerald-600' : 'bg-slate-300'}`} />
                        <h4 className="font-bold text-ink truncate">{wf.name}</h4>
                      </div>
                      <p className="text-[11px] text-muted truncate mt-0.5 pl-4">
                        {wf.moduleLabel} · {wf.steps.length} step{wf.steps.length === 1 ? '' : 's'}
                      </p>
                    </div>
                    <ChevronRight size={14} className={isSelected ? 'text-pine' : 'text-hairline-strong'} />
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Detail */}
        <div className="lg:col-span-8 space-y-4">
          {selected ? (
            <div className="bg-surface rounded-card p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-hairline">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-ink">{selected.name}</h2>
                    <Badge tone={selected.isActive ? 'success' : 'neutral'}>{selected.isActive ? 'Active' : 'Paused'}</Badge>
                    <Badge tone="accent">{selected.moduleLabel}</Badge>
                  </div>
                  {selected.description && <p className="text-[11px] text-muted mt-1">{selected.description}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEdit(selected)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-ctl text-xs font-semibold border border-hairline hover:bg-wash transition cursor-pointer"
                  >
                    <Pencil size={12} /> Edit
                  </button>
                  <button
                    onClick={() => void handleToggle(selected)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-ctl text-xs font-semibold border border-hairline hover:bg-wash transition cursor-pointer"
                  >
                    {selected.isActive ? (
                      <>
                        <PauseCircle size={13} className="text-amber-600" /> Pause
                      </>
                    ) : (
                      <>
                        <Play size={13} className="text-emerald-600" /> Activate
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => void handleDelete(selected)}
                    className="p-1.5 rounded-ctl text-muted hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                    title="Delete workflow"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Steps */}
              <div className="bg-wash/30 p-5 rounded-card">
                <div className="text-[11px] font-extrabold text-muted uppercase tracking-wider mb-4">Approval order</div>
                <ol className="space-y-2">
                  {selected.steps.map((s) => {
                    const Icon = STEP_ICON[s.kind]
                    return (
                      <li key={s.order} className="flex items-center gap-3 bg-white p-3 rounded-card">
                        <span className="size-6 rounded-full bg-pine-tint text-pine font-bold text-[11px] flex items-center justify-center shrink-0">
                          {s.order}
                        </span>
                        <Icon size={15} className="text-pine shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-ink truncate">{s.label}</p>
                          <p className="text-[10px] text-muted">
                            {s.kind === 'ROLE'
                              ? `Anyone with the ${roleName(s.roleKey)} role`
                              : s.kind === 'EMPLOYEE'
                                ? employeeName(s.employeeId)
                                : "The requester's reporting manager"}
                          </p>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </div>

              {/* Test run */}
              <div className="p-4 rounded-card space-y-3">
                <div className="text-[11px] font-extrabold text-muted uppercase tracking-wider">Test run</div>
                <p className="text-[11px] text-muted">Pick an employee to see who would approve their request. Nothing is sent.</p>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={testEmployeeId}
                    onChange={(e) => setTestEmployeeId(e.target.value)}
                    aria-label="Employee to test with"
                    className="px-3 py-1.5 rounded-ctl border border-hairline bg-white text-xs min-w-[220px]"
                  >
                    <option value="">Pick an employee</option>
                    {options?.employees.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name} ({e.department})
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => void handleTestRun()}
                    disabled={!testEmployeeId || testing}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-ctl text-xs font-semibold bg-pine text-white hover:bg-pine-deep transition cursor-pointer disabled:opacity-50"
                  >
                    <Play size={12} /> {testing ? 'Running...' : 'Run'}
                  </button>
                </div>
                {testResult && (
                  <div className="space-y-2">
                    <p className={`text-xs font-semibold flex items-center gap-1.5 ${testResult.ready ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {testResult.ready ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                      {testResult.ready
                        ? `Every step has an approver for ${testResult.employee.name}.`
                        : `Some steps have nobody to approve for ${testResult.employee.name}.`}
                    </p>
                    {testResult.steps.map((s) => (
                      <div key={s.order} className="text-xs p-2.5 rounded-ctl bg-wash/50 border border-hairline">
                        <span className="font-bold text-ink">
                          {s.order}. {s.label}:{' '}
                        </span>
                        {s.problem ? (
                          <span className="text-amber-700">{s.problem}</span>
                        ) : (
                          <span className="text-ink">
                            {s.approvers.map((a) => a.name).join(', ')}
                            {s.kind === 'ROLE' && s.approvers.length > 1 ? ' (any one of them)' : ''}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            !loading && (
              <div className="bg-surface rounded-card p-12 text-center text-muted">
                <GitBranch size={32} className="mx-auto text-pine mb-2 opacity-60" />
                <p className="font-semibold text-ink text-sm">Pick a workflow</p>
                <p className="text-xs mt-1">Or create one to set who approves leave, expenses and more.</p>
              </div>
            )
          )}
        </div>
      </div>

      <Modal
        open={draft !== null}
        onClose={() => setDraft(null)}
        title={draft?.id ? 'Edit workflow' : 'New workflow'}
        description="Approvers are asked in this order. Nobody approves their own request."
      >
        {draft && options && (
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-ink font-semibold mb-1" htmlFor="wf-name">
                  Name
                </label>
                <input
                  id="wf-name"
                  value={draft.name}
                  maxLength={120}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="e.g. Leave approval"
                  className="w-full px-3 py-2 rounded-ctl border border-hairline focus:border-pine focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-ink font-semibold mb-1" htmlFor="wf-module">
                  Module
                </label>
                <select
                  id="wf-module"
                  value={draft.module}
                  onChange={(e) => setDraft({ ...draft, module: e.target.value as WorkflowModule })}
                  className="w-full px-3 py-2 rounded-ctl border border-hairline bg-white"
                >
                  {options.modules.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-ink font-semibold mb-1" htmlFor="wf-desc">
                Description (optional)
              </label>
              <input
                id="wf-desc"
                value={draft.description}
                maxLength={500}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="w-full px-3 py-2 rounded-ctl border border-hairline focus:border-pine focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-ink font-semibold">Steps</span>
              {draft.steps.map((s, i) => (
                <div key={i} className="p-2.5 rounded-ctl border border-hairline space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="size-5 rounded-full bg-pine-tint text-pine font-bold text-[10px] flex items-center justify-center">
                      {i + 1}
                    </span>
                    <select
                      value={s.kind}
                      onChange={(e) => updateStep(i, { kind: e.target.value as StepKind, roleKey: null, employeeId: null })}
                      aria-label={`Step ${i + 1} type`}
                      className="flex-1 px-2 py-1.5 rounded-ctl border border-hairline bg-white"
                    >
                      {(Object.keys(STEP_KIND_LABEL) as StepKind[]).map((k) => (
                        <option key={k} value={k}>
                          {STEP_KIND_LABEL[k]}
                        </option>
                      ))}
                    </select>
                    <button type="button" onClick={() => moveStep(i, -1)} disabled={i === 0} className="p-1 text-muted disabled:opacity-30 cursor-pointer" aria-label="Move up">
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveStep(i, 1)}
                      disabled={i === draft.steps.length - 1}
                      className="p-1 text-muted disabled:opacity-30 cursor-pointer"
                      aria-label="Move down"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, steps: draft.steps.filter((_x, j) => j !== i) })}
                      disabled={draft.steps.length === 1}
                      className="p-1 text-muted hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                      aria-label="Remove step"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  {s.kind === 'ROLE' && (
                    <select
                      value={s.roleKey ?? ''}
                      onChange={(e) => updateStep(i, { roleKey: e.target.value })}
                      aria-label={`Step ${i + 1} role`}
                      className="w-full px-2 py-1.5 rounded-ctl border border-hairline bg-white"
                    >
                      <option value="">Pick a role</option>
                      {options.roles.map((r) => (
                        <option key={r.key} value={r.key}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  )}
                  {s.kind === 'EMPLOYEE' && (
                    <select
                      value={s.employeeId ?? ''}
                      onChange={(e) => updateStep(i, { employeeId: e.target.value })}
                      aria-label={`Step ${i + 1} person`}
                      className="w-full px-2 py-1.5 rounded-ctl border border-hairline bg-white"
                    >
                      <option value="">Pick a person</option>
                      {options.employees.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name} ({e.department})
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    value={s.label ?? ''}
                    maxLength={80}
                    onChange={(e) => updateStep(i, { label: e.target.value })}
                    placeholder="Step name (optional)"
                    className="w-full px-2 py-1.5 rounded-ctl border border-hairline"
                  />
                </div>
              ))}
              {draft.steps.length < 6 && (
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, steps: [...draft.steps, { kind: 'ROLE' }] })}
                  className="text-[11px] font-semibold text-pine cursor-pointer"
                >
                  + Add step
                </button>
              )}
            </div>

            {formError && <p className="text-rose-700">{formError}</p>}
            <div className="flex justify-end gap-2 pt-3 border-t border-hairline">
              <Button type="button" variant="secondary" size="sm" onClick={() => setDraft(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? 'Saving...' : 'Save workflow'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
