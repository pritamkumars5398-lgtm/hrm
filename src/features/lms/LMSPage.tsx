import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  GraduationCap,
  Play,
  Award,
  CheckCircle,
  Clock,
  Plus,
  Search,
  Trash2,
  Pencil,
  UserPlus,
  ExternalLink,
  AlertCircle,
  BarChart3,
  BookOpen,
} from 'lucide-react'
import { pdf } from '@react-pdf/renderer'
import {
  lmsService,
  type Course,
  type CoursePayload,
  type LmsPeople,
  type LmsReport,
} from '@/services/lmsService'
import { apiErrorMessage } from '@/services/apiClient'
import { useAuthStore } from '@/features/auth/store/authStore'
import { hasPermission } from '@/shared/config/navigation'
import Badge from '@/shared/components/Badge'
import Button from '@/shared/components/Button'
import Card from '@/shared/components/Card'
import Drawer from '@/shared/components/Drawer'
import Input from '@/shared/components/Input'
import { Tabs, TabPanel, type TabItem } from '@/shared/components/Tabs'
import CertificateDocument from './CertificateDocument'

type Tab = 'mine' | 'catalogue' | 'completed' | 'report'

const CATEGORIES = ['Compliance', 'Engineering', 'Management', 'Security', 'Sales', 'Soft skills', 'Onboarding']

type CourseForm = {
  title: string
  category: string
  durationMins: string
  contentUrl: string
  instructor: string
  description: string
  isMandatory: boolean
}

const EMPTY_COURSE: CourseForm = {
  title: '',
  category: 'Compliance',
  durationMins: '30',
  contentUrl: '',
  instructor: '',
  description: '',
  isMandatory: false,
}

function formatDate(key: string | null | undefined): string {
  if (!key) return '—'
  const [y, m, d] = key.slice(0, 10).split('-').map(Number)
  return new Date(y!, m! - 1, d!).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export default function LMSPage() {
  const permissions = useAuthStore((s) => s.user?.permissions)
  const canManage = hasPermission(permissions, 'lms.manage') || hasPermission(permissions, 'employees.manage')

  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('mine')
  const [busyId, setBusyId] = useState<string | null>(null)

  // Course form
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Course | null>(null)
  const [form, setForm] = useState<CourseForm>(EMPTY_COURSE)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Assign
  const [assignCourse, setAssignCourse] = useState<Course | null>(null)
  const [people, setPeople] = useState<LmsPeople | null>(null)
  const [pickedPeople, setPickedPeople] = useState<string[]>([])
  const [pickedDepts, setPickedDepts] = useState<string[]>([])
  const [dueDate, setDueDate] = useState('')
  const [peopleSearch, setPeopleSearch] = useState('')
  const [assignError, setAssignError] = useState<string | null>(null)
  const [assigning, setAssigning] = useState(false)

  // Report
  const [report, setReport] = useState<LmsReport | null>(null)
  const [reportLoading, setReportLoading] = useState(false)
  const [reportError, setReportError] = useState<string | null>(null)
  const [reportCourse, setReportCourse] = useState('ALL')
  const [reportStatus, setReportStatus] = useState('ALL')

  // Certificate
  const [certCourse, setCertCourse] = useState<Course | null>(null)
  const [certError, setCertError] = useState<string | null>(null)
  const [certBusy, setCertBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setCourses(await lmsService.getCourses())
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load courses.'))
    } finally {
      setLoading(false)
    }
  }, [])

  const loadReport = useCallback(async () => {
    setReportLoading(true)
    setReportError(null)
    try {
      setReport(await lmsService.getReport())
    } catch (err) {
      setReportError(apiErrorMessage(err, 'Could not load the completion report.'))
    } finally {
      setReportLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (tab === 'report' && canManage) void loadReport()
  }, [tab, canManage, loadReport])

  const replaceCourse = (updated: Course) =>
    setCourses((prev) => prev.map((c) => (c.id === updated.id ? { ...updated, stats: updated.stats ?? c.stats } : c)))

  // ── Learner actions ────────────────────────────────────────────────
  const setProgress = async (course: Course, progress: number) => {
    setBusyId(course.id)
    setError(null)
    try {
      const updated = await lmsService.updateProgress(course.id, progress)
      replaceCourse(updated)
      if (updated.myAssignment?.status === 'COMPLETED') {
        setCertError(null)
        setCertCourse(updated)
      }
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save your progress.'))
    } finally {
      setBusyId(null)
    }
  }

  const startCourse = async (course: Course) => {
    if (course.contentUrl) window.open(course.contentUrl, '_blank', 'noopener,noreferrer')
    await setProgress(course, Math.max(course.myAssignment?.progress ?? 0, 10))
  }

  const downloadCertificate = async (course: Course) => {
    setCertBusy(true)
    setCertError(null)
    try {
      const cert = await lmsService.getCertificate(course.id)
      const blob = await pdf(
        <CertificateDocument
          recipient={cert.recipient}
          courseTitle={cert.courseTitle}
          category={cert.category}
          issuedOn={formatDate(cert.issuedOn)}
        />,
      ).toBlob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `certificate-${slug(cert.courseTitle)}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      setCertError(apiErrorMessage(err, 'Could not create the certificate PDF.'))
    } finally {
      setCertBusy(false)
    }
  }

  // ── Authoring ──────────────────────────────────────────────────────
  const openForm = (course: Course | null) => {
    setEditing(course)
    setForm(
      course
        ? {
            title: course.title,
            category: course.category,
            durationMins: String(course.durationMins),
            contentUrl: course.contentUrl ?? '',
            instructor: course.instructor ?? '',
            description: course.description ?? '',
            isMandatory: course.isMandatory,
          }
        : EMPTY_COURSE,
    )
    setFormError(null)
    setFormOpen(true)
  }
  const closeForm = useCallback(() => setFormOpen(false), [])

  const saveCourse = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    const duration = Number(form.durationMins)
    if (!form.title.trim()) return setFormError('Add a course title.')
    if (!Number.isInteger(duration) || duration < 1) return setFormError('Duration must be a whole number of minutes.')
    setSaving(true)
    setFormError(null)
    const payload: CoursePayload = {
      title: form.title.trim(),
      category: form.category.trim() || 'General',
      durationMins: duration,
      contentUrl: form.contentUrl.trim() || null,
      instructor: form.instructor.trim() || null,
      description: form.description.trim() || null,
      isMandatory: form.isMandatory,
    }
    try {
      if (editing) {
        replaceCourse(await lmsService.updateCourse(editing.id, payload))
      } else {
        const created = await lmsService.createCourse(payload)
        setCourses((prev) => [created, ...prev])
        setTab('catalogue')
      }
      setFormOpen(false)
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Could not save the course.'))
    } finally {
      setSaving(false)
    }
  }

  const deleteCourse = async (course: Course) => {
    if (!window.confirm(`Delete "${course.title}"? Open assignments are removed too.`)) return
    setError(null)
    try {
      await lmsService.deleteCourse(course.id)
      setCourses((prev) => prev.filter((c) => c.id !== course.id))
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete the course.'))
    }
  }

  // ── Assigning ──────────────────────────────────────────────────────
  const openAssign = async (course: Course) => {
    setAssignCourse(course)
    setPickedPeople([])
    setPickedDepts([])
    setDueDate('')
    setPeopleSearch('')
    setAssignError(null)
    if (!people) {
      try {
        setPeople(await lmsService.getPeople())
      } catch (err) {
        setAssignError(apiErrorMessage(err, 'Could not load employees.'))
      }
    }
  }
  const closeAssign = useCallback(() => setAssignCourse(null), [])
  const closeCert = useCallback(() => setCertCourse(null), [])

  const submitAssign = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!assignCourse || assigning) return
    if (pickedPeople.length === 0 && pickedDepts.length === 0) {
      setAssignError('Pick at least one person or department.')
      return
    }
    setAssigning(true)
    setAssignError(null)
    try {
      const res = await lmsService.assign(assignCourse.id, {
        employeeIds: pickedPeople.length ? pickedPeople : undefined,
        departments: pickedDepts.length ? pickedDepts : undefined,
        dueDate: dueDate || undefined,
      })
      const parts = [`${res.assigned} newly assigned`]
      if (res.updated) parts.push(`${res.updated} due date updated`)
      if (res.alreadyCompleted) parts.push(`${res.alreadyCompleted} already done`)
      setNotice(`"${assignCourse.title}": ${parts.join(', ')}.`)
      setAssignCourse(null)
      await load()
      if (tab === 'report') await loadReport()
    } catch (err) {
      setAssignError(apiErrorMessage(err, 'Could not assign the course.'))
    } finally {
      setAssigning(false)
    }
  }

  const unassign = async (courseId: string, assignmentId: string, name: string) => {
    if (!window.confirm(`Remove this course from ${name}?`)) return
    setReportError(null)
    try {
      await lmsService.unassign(courseId, assignmentId)
      await Promise.all([loadReport(), load()])
    } catch (err) {
      setReportError(apiErrorMessage(err, 'Could not remove the assignment.'))
    }
  }

  // ── Derived lists ──────────────────────────────────────────────────
  const mine = courses.filter((c) => c.myAssignment && c.myAssignment.status !== 'COMPLETED')
  const completed = courses.filter((c) => c.myAssignment?.status === 'COMPLETED')
  const overdueCount = mine.filter((c) => c.myAssignment?.overdue).length
  const shown = tab === 'mine' ? mine : tab === 'completed' ? completed : courses

  const visiblePeople = useMemo(() => {
    const q = peopleSearch.trim().toLowerCase()
    const list = people?.employees ?? []
    return q ? list.filter((p) => p.name.toLowerCase().includes(q) || p.department.toLowerCase().includes(q)) : list
  }, [people, peopleSearch])

  const reportRows = useMemo(() => {
    const rows = report?.rows ?? []
    return rows.filter((r) => {
      if (reportCourse !== 'ALL' && r.courseId !== reportCourse) return false
      if (reportStatus === 'OVERDUE') return r.overdue
      if (reportStatus !== 'ALL' && r.status !== reportStatus) return false
      return true
    })
  }, [report, reportCourse, reportStatus])

  const tabs: TabItem<Tab>[] = [
    { key: 'mine', label: `My learning (${mine.length})` },
    { key: 'catalogue', label: `All courses (${courses.length})` },
    { key: 'completed', label: `Completed (${completed.length})` },
    ...(canManage ? [{ key: 'report' as Tab, label: 'Completion report', icon: BarChart3 }] : []),
  ]

  const emptyText: Record<Exclude<Tab, 'report'>, string> = {
    mine: courses.length
      ? 'Nothing assigned to you right now. Browse all courses to start one yourself.'
      : canManage
        ? 'No courses yet. Add the first course, then assign it.'
        : 'No courses yet. Your HR team adds them here.',
    catalogue: canManage ? 'No courses yet. Add the first course.' : 'No courses yet. Your HR team adds them here.',
    completed: 'You have not completed a course yet.',
  }

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 to-emerald-950 text-white p-6 rounded-2xl border border-emerald-500/20">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <GraduationCap size={14} /> LMS Academy
          </div>
          <h1 className="text-2xl font-bold font-display">Training and certificates</h1>
          <p className="text-slate-300 text-sm mt-1">
            Take assigned courses, track your progress and download a certificate when you finish.
          </p>
        </div>
        {canManage && (
          <button
            onClick={() => openForm(null)}
            className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl transition cursor-pointer text-xs"
          >
            <Plus size={16} /> Add course
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertCircle size={14} /> {error}
          </span>
          <button onClick={() => void load()} className="font-semibold underline cursor-pointer">
            Try again
          </button>
        </div>
      )}
      {notice && (
        <div role="status" className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button onClick={() => setNotice(null)} className="font-semibold cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <span className="text-muted text-xs font-medium">Assigned to me</span>
          <p className="text-2xl font-bold text-ink mt-1">{mine.length}</p>
          <span className="text-[11px] text-muted mt-1 inline-block">Not finished yet</span>
        </Card>
        <Card className="p-4">
          <span className="text-muted text-xs font-medium">Certificates earned</span>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{completed.length}</p>
          <span className="text-[11px] text-muted mt-1 inline-block">Download from Completed</span>
        </Card>
        <Card className="p-4">
          <span className="text-muted text-xs font-medium">Overdue</span>
          <p className={`text-2xl font-bold mt-1 ${overdueCount ? 'text-rose-600' : 'text-ink'}`}>{overdueCount}</p>
          <span className="text-[11px] text-muted mt-1 inline-block">Past the due date</span>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs<Tab> aria-label="Learning sections" value={tab} onChange={setTab} tabs={tabs} />

      <TabPanel tabKey={tab}>
      {tab === 'report' && canManage ? (
        <div className="space-y-4">
          {reportError && (
            <div role="alert" className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs">
              {reportError}
            </div>
          )}
          {reportLoading && !report ? (
            <p className="text-sm text-muted">Loading report…</p>
          ) : report ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  ['Assigned', report.summary.assigned, 'text-ink'],
                  ['Completed', report.summary.completed, 'text-emerald-600'],
                  ['In progress', report.summary.inProgress, 'text-ink'],
                  ['Not started', report.summary.notStarted, 'text-ink'],
                  ['Overdue', report.summary.overdue, report.summary.overdue ? 'text-rose-600' : 'text-ink'],
                ].map(([label, value, cls]) => (
                  <Card key={label as string} className="p-3">
                    <p className="text-xs text-muted">{label}</p>
                    <p className={`text-xl font-bold ${cls}`}>{value}</p>
                  </Card>
                ))}
              </div>
              <p className="text-xs text-muted">Completion rate: {report.summary.completionRate}%</p>

              <div className="flex flex-wrap gap-2 text-xs">
                <select
                  value={reportCourse}
                  onChange={(e) => setReportCourse(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-hairline bg-surface"
                  aria-label="Filter by course"
                >
                  <option value="ALL">All courses</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <select
                  value={reportStatus}
                  onChange={(e) => setReportStatus(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-hairline bg-surface"
                  aria-label="Filter by status"
                >
                  <option value="ALL">Any status</option>
                  <option value="ASSIGNED">Not started</option>
                  <option value="STARTED">In progress</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="OVERDUE">Overdue</option>
                </select>
              </div>

              {reportRows.length === 0 ? (
                <Card className="p-8 text-center text-sm text-muted">
                  {report.rows.length === 0
                    ? 'No one has been assigned a course yet. Use Assign on a course to start.'
                    : 'No rows match these filters.'}
                </Card>
              ) : (
                <Card flush>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-hairline bg-wash/40 text-muted text-left">
                          <th className="p-3 font-semibold">Employee</th>
                          <th className="p-3 font-semibold">Course</th>
                          <th className="p-3 font-semibold">Status</th>
                          <th className="p-3 font-semibold">Progress</th>
                          <th className="p-3 font-semibold">Due</th>
                          <th className="p-3 font-semibold">Completed</th>
                          <th className="p-3" />
                        </tr>
                      </thead>
                      <tbody>
                        {reportRows.map((r) => (
                          <tr key={r.assignmentId} className="border-b border-hairline/60">
                            <td className="p-3">
                              <p className="text-ink font-medium">{r.employeeName}</p>
                              <p className="text-muted">{r.department}</p>
                            </td>
                            <td className="p-3 text-ink">
                              {r.courseTitle}
                              {r.isMandatory && <Badge tone="danger" className="ml-1.5">Mandatory</Badge>}
                            </td>
                            <td className="p-3">
                              {r.status === 'COMPLETED' ? (
                                <Badge tone="success">Completed</Badge>
                              ) : r.overdue ? (
                                <Badge tone="danger">Overdue</Badge>
                              ) : r.status === 'STARTED' ? (
                                <Badge tone="warning">In progress</Badge>
                              ) : (
                                <Badge>Not started</Badge>
                              )}
                            </td>
                            <td className="p-3">{r.progress}%</td>
                            <td className="p-3">{formatDate(r.dueDate)}</td>
                            <td className="p-3">{r.completedAt ? formatDate(r.completedAt) : '—'}</td>
                            <td className="p-3 text-right">
                              {r.status !== 'COMPLETED' && (
                                <button
                                  onClick={() => void unassign(r.courseId, r.assignmentId, r.employeeName)}
                                  className="text-rose-600 hover:underline cursor-pointer"
                                >
                                  Remove
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}
            </>
          ) : null}
        </div>
      ) : loading ? (
        <p className="text-sm text-muted">Loading courses…</p>
      ) : !error && shown.length === 0 ? (
        <Card className="p-10 text-center">
          <BookOpen className="mx-auto text-muted/60" size={30} />
          <p className="mt-3 text-sm text-muted">{emptyText[tab as Exclude<Tab, 'report'>]}</p>
          {canManage && courses.length === 0 && (
            <Button size="sm" className="mt-4" onClick={() => openForm(null)}>
              <Plus size={14} /> Add course
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {shown.map((course) => {
            const a = course.myAssignment
            const progress = a?.progress ?? 0
            const done = a?.status === 'COMPLETED'
            const busy = busyId === course.id
            return (
              <Card key={course.id} className="p-5 flex flex-col justify-between gap-4 hover:border-emerald-300 transition">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge>{course.category}</Badge>
                      {course.isMandatory && <Badge tone="danger">Mandatory</Badge>}
                      {a?.overdue && <Badge tone="danger">Overdue</Badge>}
                    </div>
                    {canManage && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => void openAssign(course)}
                          className="p-1.5 text-muted hover:text-emerald-700 cursor-pointer"
                          title="Assign"
                          aria-label={`Assign ${course.title}`}
                        >
                          <UserPlus size={14} />
                        </button>
                        <button
                          onClick={() => openForm(course)}
                          className="p-1.5 text-muted hover:text-ink cursor-pointer"
                          title="Edit"
                          aria-label={`Edit ${course.title}`}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          onClick={() => void deleteCourse(course)}
                          className="p-1.5 text-muted hover:text-rose-600 cursor-pointer"
                          title="Delete"
                          aria-label={`Delete ${course.title}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>

                  <h3 className="text-base font-semibold text-ink mt-3">{course.title}</h3>
                  {course.instructor && <p className="text-xs text-muted mt-1">By {course.instructor}</p>}
                  {course.description && <p className="text-xs text-muted mt-2 line-clamp-3">{course.description}</p>}

                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted mt-3">
                    <span className="flex items-center gap-1">
                      <Clock size={13} /> {course.durationMins} min
                    </span>
                    {a?.dueDate && !done && <span>Due {formatDate(a.dueDate)}</span>}
                    {course.contentUrl && (
                      <a
                        href={course.contentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-emerald-700 hover:underline"
                      >
                        <ExternalLink size={12} /> Open lesson
                      </a>
                    )}
                  </div>
                  {canManage && course.stats && (
                    <p className="text-[11px] text-muted mt-2">
                      {course.stats.assigned} assigned · {course.stats.completed} completed
                      {course.stats.overdue ? ` · ${course.stats.overdue} overdue` : ''}
                    </p>
                  )}
                </div>

                <div>
                  {a && (
                    <div className="space-y-1 mb-3">
                      <div className="flex justify-between text-[11px] font-semibold">
                        <span className="text-muted">Your progress</span>
                        <span className="text-emerald-600">{progress}%</span>
                      </div>
                      <div className="w-full bg-wash h-2 rounded-full overflow-hidden">
                        <div className="bg-emerald-500 h-full rounded-full transition-all" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  )}

                  {done ? (
                    <button
                      onClick={() => {
                        setCertError(null)
                        setCertCourse(course)
                      }}
                      className="w-full flex items-center justify-center gap-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold py-2 rounded-xl border border-emerald-200 text-xs transition cursor-pointer"
                    >
                      <Award size={15} /> Certificate
                    </button>
                  ) : progress === 0 ? (
                    <button
                      disabled={busy}
                      onClick={() => void startCourse(course)}
                      className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded-xl text-xs transition cursor-pointer disabled:opacity-50"
                    >
                      <Play size={14} /> {busy ? 'Saving…' : 'Start course'}
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <select
                        disabled={busy}
                        value=""
                        onChange={(e) => e.target.value && void setProgress(course, Number(e.target.value))}
                        className="flex-1 px-3 py-2 rounded-xl border border-hairline bg-surface text-xs"
                        aria-label="Update progress"
                      >
                        <option value="">Update progress…</option>
                        {[25, 50, 75]
                          .filter((p) => p > progress)
                          .map((p) => (
                            <option key={p} value={p}>
                              {p}% done
                            </option>
                          ))}
                      </select>
                      <button
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm(`Mark "${course.title}" as complete?`)) void setProgress(course, 100)
                        }}
                        className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-2 rounded-xl text-xs cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle size={14} /> {busy ? 'Saving…' : 'Mark complete'}
                      </button>
                    </div>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}
      </TabPanel>

      {/* Certificate */}
      <Drawer open={certCourse !== null} onClose={closeCert} title="Certificate of completion">
        {certCourse && (
          <div className="space-y-4 text-center">
            <div className="size-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <Award size={32} />
            </div>
            <h3 className="text-lg font-semibold text-ink">{certCourse.title}</h3>
            <p className="text-xs text-muted">
              Completed on {formatDate(certCourse.myAssignment?.completedAt)} · {certCourse.category}
            </p>
            {certError && (
              <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {certError}
              </div>
            )}
            <Button className="w-full" disabled={certBusy} onClick={() => void downloadCertificate(certCourse)}>
              {certBusy ? 'Preparing PDF…' : 'Download PDF certificate'}
            </Button>
          </div>
        )}
      </Drawer>

      {/* Course form */}
      {canManage && (
        <Drawer open={formOpen} onClose={closeForm} title={editing ? 'Edit course' : 'Add course'}>
          <form onSubmit={saveCourse} className="space-y-4">
            <Input
              label="Title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. POSH awareness"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="crs-cat" className="block text-[13px] font-medium">
                  Category
                </label>
                <input
                  id="crs-cat"
                  list="crs-cat-list"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-ctl border border-hairline bg-surface px-3 text-[14px] focus:outline-none focus:border-emerald-500"
                />
                <datalist id="crs-cat-list">
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
              <Input
                label="Duration (minutes)"
                type="number"
                min={1}
                required
                value={form.durationMins}
                onChange={(e) => setForm({ ...form, durationMins: e.target.value })}
              />
            </div>
            <Input
              label="Lesson link (video or page)"
              type="url"
              value={form.contentUrl}
              onChange={(e) => setForm({ ...form, contentUrl: e.target.value })}
              placeholder="https://…"
            />
            <Input
              label="Instructor or team"
              value={form.instructor}
              onChange={(e) => setForm({ ...form, instructor: e.target.value })}
              placeholder="Optional"
            />
            <div>
              <label htmlFor="crs-desc" className="block text-[13px] font-medium">
                Description
              </label>
              <textarea
                id="crs-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1.5 w-full rounded-ctl border border-hairline bg-surface px-3 py-2 text-[14px] focus:outline-none focus:border-emerald-500"
              />
            </div>
            <label className="flex items-center gap-2 text-[13px]">
              <input
                type="checkbox"
                checked={form.isMandatory}
                onChange={(e) => setForm({ ...form, isMandatory: e.target.checked })}
                className="size-4 accent-emerald-600"
              />
              Mandatory for the people it is assigned to
            </label>

            {formError && (
              <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {formError}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" size="sm" onClick={closeForm}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Add course'}
              </Button>
            </div>
          </form>
        </Drawer>
      )}

      {/* Assign */}
      {canManage && (
        <Drawer
          open={assignCourse !== null}
          onClose={closeAssign}
          title="Assign course"
          subtitle={assignCourse?.title}
        >
          <form onSubmit={submitAssign} className="space-y-4 text-[13px]">
            <Input label="Due date" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} hint="Optional." />

            <div>
              <p className="font-medium">Departments</p>
              {(people?.departments.length ?? 0) === 0 ? (
                <p className="mt-1 text-xs text-muted">No departments found.</p>
              ) : (
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {people!.departments.map((d) => {
                    const on = pickedDepts.includes(d)
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setPickedDepts((p) => (on ? p.filter((x) => x !== d) : [...p, d]))}
                        className={`px-3 py-1.5 rounded-full border text-xs cursor-pointer ${
                          on ? 'bg-emerald-600 text-white border-emerald-600' : 'border-hairline text-ink hover:bg-wash'
                        }`}
                      >
                        {d}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <div>
              <p className="font-medium">People ({pickedPeople.length})</p>
              <div className="relative mt-1.5">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={peopleSearch}
                  onChange={(e) => setPeopleSearch(e.target.value)}
                  placeholder="Search by name or department"
                  className="h-9 w-full rounded-ctl border border-hairline bg-surface pl-8 pr-3 text-[13px] focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="mt-2 max-h-64 overflow-y-auto rounded-ctl border border-hairline divide-y divide-hairline/60">
                {visiblePeople.length === 0 ? (
                  <p className="p-3 text-xs text-muted">No employees found.</p>
                ) : (
                  visiblePeople.map((p) => (
                    <label key={p.id} className="flex items-center gap-2.5 px-3 py-2 cursor-pointer hover:bg-wash">
                      <input
                        type="checkbox"
                        checked={pickedPeople.includes(p.id)}
                        onChange={() =>
                          setPickedPeople((prev) =>
                            prev.includes(p.id) ? prev.filter((x) => x !== p.id) : [...prev, p.id],
                          )
                        }
                        className="size-4 accent-emerald-600"
                      />
                      <span className="flex-1 text-ink">{p.name}</span>
                      <span className="text-xs text-muted">{p.department}</span>
                    </label>
                  ))
                )}
              </div>
            </div>

            {assignError && (
              <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {assignError}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" size="sm" onClick={closeAssign}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={assigning}>
                {assigning ? 'Assigning…' : 'Assign'}
              </Button>
            </div>
          </form>
        </Drawer>
      )}
    </div>
  )
}
