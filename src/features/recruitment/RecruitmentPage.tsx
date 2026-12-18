import { useState, useEffect, useCallback, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  Briefcase,
  Plus,
  Users,
  Search,
  FileCheck,
  UserCheck,
  UserPlus,
  ArrowRight,
  XCircle,
  Send,
  X,
} from 'lucide-react'
import { Tabs, TabPanel } from '@/shared/components/Tabs'
import {
  recruitmentService,
  CANDIDATE_STAGES,
  type Candidate,
  type CandidateStage,
  type JobPosting,
} from '@/services/recruitmentService'
import { employeeService, type Employee } from '@/services/employeeService'
import { apiErrorMessage } from '@/services/apiClient'
import { useAuthStore } from '@/features/auth/store/authStore'
import { hasPermission } from '@/shared/config/navigation'

const COLUMNS: CandidateStage[] = [...CANDIDATE_STAGES, 'REJECTED']

const STAGE_LABEL: Record<CandidateStage, string> = {
  APPLIED: 'Applied',
  SCREENED: 'Screening',
  INTERVIEW: 'Interview',
  OFFERED: 'Offer',
  HIRED: 'Hired',
  REJECTED: 'Rejected',
}

/** The only forward move the backend allows from this stage, if any. */
function nextStage(stage: CandidateStage): CandidateStage | null {
  const idx = (CANDIDATE_STAGES as readonly string[]).indexOf(stage)
  if (idx === -1 || idx >= CANDIDATE_STAGES.length - 1) return null
  return CANDIDATE_STAGES[idx + 1]!
}

const JOB_STATUS_CLASS: Record<string, string> = {
  OPEN: 'bg-emerald-100 text-emerald-800',
  PENDING: 'bg-amber-100 text-amber-800',
  DRAFT: 'bg-slate-100 text-slate-700',
  CLOSED: 'bg-rose-100 text-rose-800',
}

const inputClass =
  'w-full px-3 py-2 rounded-lg border border-hairline focus:border-emerald-500 focus:outline-none'

export default function RecruitmentPage() {
  const user = useAuthStore((s) => s.user)
  const canManage = hasPermission(user?.permissions, 'recruitment.manage')

  const [activeTab, setActiveTab] = useState<'pipeline' | 'jobs'>('pipeline')
  const [search, setSearch] = useState('')
  const [jobs, setJobs] = useState<JobPosting[]>([])
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  // New job
  const [showNewJobModal, setShowNewJobModal] = useState(false)
  const [jobForm, setJobForm] = useState({
    title: '',
    department: 'Engineering',
    location: '',
    headcount: 1,
    description: '',
    draft: false,
  })
  const [jobSaving, setJobSaving] = useState(false)
  const [jobError, setJobError] = useState<string | null>(null)

  // New candidate
  const [showCandidateModal, setShowCandidateModal] = useState(false)
  const [candForm, setCandForm] = useState({ name: '', email: '', phone: '', resumeUrl: '', requisitionId: '' })
  const [candSaving, setCandSaving] = useState(false)
  const [candError, setCandError] = useState<string | null>(null)

  // Hire dialog
  const [hiring, setHiring] = useState<Candidate | null>(null)
  const [buddyId, setBuddyId] = useState('')
  const [employees, setEmployees] = useState<Employee[]>([])

  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const [fetchedJobs, fetchedCandidates] = await Promise.all([
        recruitmentService.getJobs(),
        recruitmentService.listCandidates(),
      ])
      setJobs(fetchedJobs ?? [])
      setCandidates(fetchedCandidates ?? [])
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load jobs and candidates.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const jobTitle = useMemo(() => {
    const map = new Map(jobs.map((j) => [j.id, j.title]))
    return (id: string) => map.get(id) ?? 'Unknown job'
  }, [jobs])

  const openJobs = jobs.filter((j) => j.status === 'OPEN')

  const flash = (text: string) => {
    setNotice(text)
    setTimeout(() => setNotice(null), 5000)
  }

  const handleAddJob = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!jobForm.title.trim() || !jobForm.location.trim()) return
    setJobSaving(true)
    setJobError(null)
    try {
      const created = await recruitmentService.createJob({
        title: jobForm.title.trim(),
        department: jobForm.department,
        location: jobForm.location.trim(),
        headcount: Math.max(1, Number(jobForm.headcount) || 1),
        description: jobForm.description.trim() || undefined,
        ...(jobForm.draft ? { status: 'DRAFT' as const } : {}),
      })
      setJobs((prev) => [created, ...prev])
      setShowNewJobModal(false)
      setJobForm({ title: '', department: 'Engineering', location: '', headcount: 1, description: '', draft: false })
      flash(
        created.status === 'DRAFT'
          ? 'Saved as a draft.'
          : 'Sent for approval. The job opens once it is approved.',
      )
    } catch (err) {
      setJobError(apiErrorMessage(err, 'Could not create the job.'))
    } finally {
      setJobSaving(false)
    }
  }

  const handleSubmitJob = async (job: JobPosting) => {
    setBusyId(job.id)
    setError(null)
    try {
      const updated = await recruitmentService.submitJob(job.id)
      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, ...updated } : j)))
      flash('Sent for approval.')
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not send the job for approval.'))
    } finally {
      setBusyId(null)
    }
  }

  const handleAddCandidate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!candForm.name.trim() || !candForm.email.trim() || !candForm.requisitionId) return
    setCandSaving(true)
    setCandError(null)
    try {
      const created = await recruitmentService.createCandidate({
        name: candForm.name.trim(),
        email: candForm.email.trim(),
        phone: candForm.phone.trim() || undefined,
        resumeUrl: candForm.resumeUrl.trim() || undefined,
        requisitionId: candForm.requisitionId,
      })
      setCandidates((prev) => [created, ...prev])
      setShowCandidateModal(false)
      setCandForm({ name: '', email: '', phone: '', resumeUrl: '', requisitionId: '' })
    } catch (err) {
      setCandError(apiErrorMessage(err, 'Could not add the candidate.'))
    } finally {
      setCandSaving(false)
    }
  }

  /** Optimistic stage move; rolls back and shows the error if the server refuses. */
  const moveCandidate = async (cand: Candidate, stage: CandidateStage, buddy?: string) => {
    setBusyId(cand.id)
    setError(null)
    setCandidates((prev) => prev.map((c) => (c.id === cand.id ? { ...c, stage } : c)))
    try {
      await recruitmentService.updateCandidateStage(cand.id, stage, buddy)
      if (stage === 'HIRED') {
        flash(`${cand.name} is hired. We emailed them an invite and started their onboarding checklist.`)
      }
    } catch (err) {
      setCandidates((prev) => prev.map((c) => (c.id === cand.id ? { ...c, stage: cand.stage } : c)))
      setError(apiErrorMessage(err, 'Could not move the candidate.'))
    } finally {
      setBusyId(null)
    }
  }

  const onAdvance = (cand: Candidate) => {
    const next = nextStage(cand.stage)
    if (!next) return
    if (next === 'HIRED') {
      setBuddyId('')
      setHiring(cand)
      if (employees.length === 0) {
        employeeService
          .getAll({ pageSize: 1000 }, 'ACTIVE')
          .then((page) => setEmployees(page.rows))
          .catch(() => setEmployees([]))
      }
      return
    }
    void moveCandidate(cand, next)
  }

  const onReject = (cand: Candidate) => {
    if (!window.confirm(`Reject ${cand.name}? This cannot be undone.`)) return
    void moveCandidate(cand, 'REJECTED')
  }

  const confirmHire = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!hiring) return
    const cand = hiring
    setHiring(null)
    await moveCandidate(cand, 'HIRED', buddyId || undefined)
  }

  const q = search.toLowerCase()
  const filteredCandidates = candidates.filter(
    (c) => c.name.toLowerCase().includes(q) || jobTitle(c.requisitionId).toLowerCase().includes(q),
  )
  const filteredJobs = jobs.filter(
    (j) => j.title.toLowerCase().includes(q) || j.department.toLowerCase().includes(q),
  )

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-900 text-white p-6 rounded-2xl border border-emerald-500/20 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs uppercase tracking-wider mb-1">
            <Briefcase size={14} /> Hiring
          </div>
          <h1 className="text-2xl font-bold font-display">Recruitment</h1>
          <p className="text-emerald-100/70 text-sm mt-1">
            Open jobs, move candidates through the pipeline, and hire.
          </p>
        </div>
        {canManage && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setCandError(null)
                setCandForm((f) => ({ ...f, requisitionId: f.requisitionId || openJobs[0]?.id || '' }))
                setShowCandidateModal(true)
              }}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-semibold px-4 py-2.5 rounded-xl transition border border-white/10 cursor-pointer text-xs"
            >
              <UserPlus size={16} /> Add candidate
            </button>
            <button
              onClick={() => {
                setJobError(null)
                setShowNewJobModal(true)
              }}
              className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl transition shadow-lg cursor-pointer text-xs"
            >
              <Plus size={16} /> New job
            </button>
          </div>
        )}
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl">
          <div className="flex items-center justify-between text-muted text-xs font-medium">
            <span>Open jobs</span>
            <Briefcase size={16} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-ink mt-2">{openJobs.length}</p>
          <span className="text-[11px] text-muted mt-1 inline-block">
            {jobs.filter((j) => j.status === 'PENDING').length} waiting for approval
          </span>
        </div>
        <div className="bg-white p-4 rounded-xl">
          <div className="flex items-center justify-between text-muted text-xs font-medium">
            <span>Candidates</span>
            <Users size={16} className="text-blue-600" />
          </div>
          <p className="text-2xl font-bold text-ink mt-2">{candidates.length}</p>
          <span className="text-[11px] text-muted mt-1 inline-block">All stages</span>
        </div>
        <div className="bg-white p-4 rounded-xl">
          <div className="flex items-center justify-between text-muted text-xs font-medium">
            <span>Offers out</span>
            <FileCheck size={16} className="text-purple-600" />
          </div>
          <p className="text-2xl font-bold text-ink mt-2">{candidates.filter((c) => c.stage === 'OFFERED').length}</p>
        </div>
        <div className="bg-white p-4 rounded-xl">
          <div className="flex items-center justify-between text-muted text-xs font-medium">
            <span>Hired</span>
            <UserCheck size={16} className="text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-ink mt-2">{candidates.filter((c) => c.stage === 'HIRED').length}</p>
        </div>
      </div>

      {/* Tabs & search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-3 rounded-xl">
        <Tabs
          variant="pill"
          aria-label="Recruitment view"
          tabs={[
            { key: 'pipeline', label: 'Pipeline' },
            { key: 'jobs', label: 'Jobs', count: jobs.length },
          ]}
          value={activeTab}
          onChange={setActiveTab}
        />

        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search candidates or jobs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-hairline focus:outline-none focus:border-emerald-500 bg-wash/30"
          />
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-clay/30 bg-clay/5 p-3 text-[13px] text-clay">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[13px] text-emerald-800">
          {notice}
        </div>
      )}
      {loading && <p className="text-[13px] text-muted">Loading recruitment data…</p>}

      <TabPanel tabKey={activeTab}>
      {/* Pipeline */}
      {activeTab === 'pipeline' && (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3 overflow-x-auto pb-4">
          {COLUMNS.map((stg) => {
            const stageCandidates = filteredCandidates.filter((c) => c.stage === stg)
            return (
              <div key={stg} className="bg-wash/50 p-3 rounded-xl min-w-[200px]">
                <div className="flex items-center justify-between mb-3 px-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-deep">
                    {STAGE_LABEL[stg]}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-ink border border-hairline">
                    {stageCandidates.length}
                  </span>
                </div>

                <div className="space-y-2">
                  {stageCandidates.map((cand) => {
                    const next = nextStage(cand.stage)
                    const open = cand.stage !== 'HIRED' && cand.stage !== 'REJECTED'
                    const busy = busyId === cand.id
                    return (
                      <motion.div
                        key={cand.id}
                        layout
                        className="bg-white p-3 rounded-xl hover:border-emerald-400 transition"
                      >
                        <h4 className="font-bold text-xs text-ink">{cand.name}</h4>
                        <p className="text-[11px] text-muted mt-1">{jobTitle(cand.requisitionId)}</p>
                        <p className="text-[10px] text-muted mt-1 truncate" title={cand.email}>
                          {cand.email}
                        </p>
                        {cand.resumeUrl && (
                          <a
                            href={cand.resumeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[10px] text-emerald-700 font-semibold hover:underline"
                          >
                            Resume
                          </a>
                        )}

                        {canManage && open && (
                          <div className="mt-3 flex items-center gap-1.5">
                            {next && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => onAdvance(cand)}
                                className="flex-1 flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-[10px] py-1 px-2 rounded transition cursor-pointer"
                              >
                                {next === 'HIRED' ? <UserCheck size={11} /> : <ArrowRight size={11} />}
                                {next === 'HIRED' ? 'Hire' : STAGE_LABEL[next]}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onReject(cand)}
                              title="Reject"
                              className="p-1 rounded border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                            >
                              <XCircle size={12} />
                            </button>
                          </div>
                        )}
                      </motion.div>
                    )
                  })}
                  {stageCandidates.length === 0 && (
                    <div className="p-4 text-center text-muted text-[11px] border border-dashed border-hairline rounded-xl">
                      No candidates
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Jobs */}
      {activeTab === 'jobs' && (
        <div className="bg-white rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-wash border-b border-hairline text-muted font-semibold uppercase text-[10px]">
              <tr>
                <th className="p-3">Job</th>
                <th className="p-3">Department</th>
                <th className="p-3">Location</th>
                <th className="p-3">Openings</th>
                <th className="p-3">Candidates</th>
                <th className="p-3">Status</th>
                {canManage && <th className="p-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filteredJobs.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-muted">
                    No jobs yet.
                  </td>
                </tr>
              )}
              {filteredJobs.map((job) => (
                <tr key={job.id} className="hover:bg-wash/30 transition">
                  <td className="p-3 font-semibold text-ink">{job.title}</td>
                  <td className="p-3 text-muted">{job.department}</td>
                  <td className="p-3 text-muted">{job.location}</td>
                  <td className="p-3 font-semibold text-ink">{job.headcount ?? 1}</td>
                  <td className="p-3 text-emerald-600 font-bold">
                    {candidates.filter((c) => c.requisitionId === job.id).length}
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        JOB_STATUS_CLASS[job.status] ?? 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {job.status === 'PENDING' ? 'WAITING FOR APPROVAL' : job.status}
                    </span>
                  </td>
                  {canManage && (
                    <td className="p-3 text-right">
                      {job.status === 'DRAFT' && (
                        <button
                          disabled={busyId === job.id}
                          onClick={() => void handleSubmitJob(job)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-emerald-200 text-emerald-700 hover:bg-emerald-50 font-semibold text-[11px] cursor-pointer disabled:opacity-50"
                        >
                          <Send size={11} /> Send for approval
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </TabPanel>

      {/* New job */}
      {showNewJobModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md p-6 rounded-2xl shadow-xl border border-hairline">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-ink">New job</h3>
              <button onClick={() => setShowNewJobModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddJob} className="space-y-4 text-xs">
              {jobError && (
                <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                  {jobError}
                </div>
              )}
              <div>
                <label className="block text-muted font-semibold mb-1">Job title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Senior Frontend Engineer"
                  value={jobForm.title}
                  onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted font-semibold mb-1">Department</label>
                  <select
                    value={jobForm.department}
                    onChange={(e) => setJobForm({ ...jobForm, department: e.target.value })}
                    className={inputClass}
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Human Resources">Human Resources</option>
                    <option value="Product">Product</option>
                    <option value="Sales">Sales</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Finance">Finance</option>
                    <option value="Operations">Operations</option>
                  </select>
                </div>
                <div>
                  <label className="block text-muted font-semibold mb-1">Openings</label>
                  <input
                    type="number"
                    min="1"
                    value={jobForm.headcount}
                    onChange={(e) => setJobForm({ ...jobForm, headcount: Number(e.target.value) })}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="block text-muted font-semibold mb-1">Location *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bengaluru or Remote"
                  value={jobForm.location}
                  onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-muted font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  value={jobForm.description}
                  onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                  className={`${inputClass} resize-none`}
                />
              </div>
              <label className="flex items-center gap-2 text-muted">
                <input
                  type="checkbox"
                  checked={jobForm.draft}
                  onChange={(e) => setJobForm({ ...jobForm, draft: e.target.checked })}
                />
                Save as draft (don't send for approval yet)
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewJobModal(false)}
                  className="px-4 py-2 rounded-lg border border-hairline text-muted hover:bg-wash font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={jobSaving}
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-50"
                >
                  {jobSaving ? 'Saving…' : jobForm.draft ? 'Save draft' : 'Send for approval'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New candidate */}
      {showCandidateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md p-6 rounded-2xl shadow-xl border border-hairline">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-ink">Add candidate</h3>
              <button onClick={() => setShowCandidateModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            {openJobs.length === 0 ? (
              <p className="text-xs text-muted">
                There is no open job yet. A job opens once its approval is granted.
              </p>
            ) : (
              <form onSubmit={handleAddCandidate} className="space-y-4 text-xs">
                {candError && (
                  <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                    {candError}
                  </div>
                )}
                <div>
                  <label className="block text-muted font-semibold mb-1">Job *</label>
                  <select
                    required
                    value={candForm.requisitionId}
                    onChange={(e) => setCandForm({ ...candForm, requisitionId: e.target.value })}
                    className={inputClass}
                  >
                    {openJobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.title} · {j.department}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-muted font-semibold mb-1">Full name *</label>
                  <input
                    type="text"
                    required
                    value={candForm.name}
                    onChange={(e) => setCandForm({ ...candForm, name: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-muted font-semibold mb-1">Email *</label>
                    <input
                      type="email"
                      required
                      value={candForm.email}
                      onChange={(e) => setCandForm({ ...candForm, email: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-muted font-semibold mb-1">Phone</label>
                    <input
                      type="tel"
                      value={candForm.phone}
                      onChange={(e) => setCandForm({ ...candForm, phone: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-muted font-semibold mb-1">Resume link</label>
                  <input
                    type="url"
                    placeholder="https://…"
                    value={candForm.resumeUrl}
                    onChange={(e) => setCandForm({ ...candForm, resumeUrl: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCandidateModal(false)}
                    className="px-4 py-2 rounded-lg border border-hairline text-muted hover:bg-wash font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={candSaving}
                    className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {candSaving ? 'Adding…' : 'Add candidate'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Hire */}
      {hiring && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md p-6 rounded-2xl shadow-xl border border-hairline">
            <h3 className="text-base font-bold text-ink mb-1">Hire {hiring.name}?</h3>
            <p className="text-xs text-muted mb-4">
              They get an email invite to join the workspace, an employee record is created, and
              their onboarding checklist starts.
            </p>
            <form onSubmit={confirmHire} className="space-y-3 text-xs">
              <label className="block text-muted font-semibold">Onboarding buddy (optional)</label>
              <select value={buddyId} onChange={(e) => setBuddyId(e.target.value)} className={inputClass}>
                <option value="">No buddy</option>
                {employees.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.department ? ` · ${p.department}` : ''}
                  </option>
                ))}
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setHiring(null)}
                  className="px-4 py-2 rounded-lg border border-hairline text-muted hover:bg-wash font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                >
                  Hire
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
