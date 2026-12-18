import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Briefcase, MapPin, Search, UserCheck, AlertCircle, Users } from 'lucide-react'
import Container from '@/shared/components/Container'
import Button from '@/shared/components/Button'
import Modal from '@/shared/components/Modal'
import Logo from '@/shared/components/Logo'
import { apiErrorMessage } from '@/services/apiClient'
import { careersService, type PublicJob } from './careersService'

/**
 * Public careers page for one company: /careers/:orgSlug. No login.
 * Lists the company's OPEN jobs and lets anyone apply. Every application
 * lands in that company's Recruitment pipeline as a new candidate.
 */
export default function CareersPage() {
  const { orgSlug = '' } = useParams<{ orgSlug: string }>()

  const [companyName, setCompanyName] = useState<string | null>(null)
  const [jobs, setJobs] = useState<PublicJob[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('ALL')
  const [selectedJob, setSelectedJob] = useState<PublicJob | null>(null)

  const [applyingJob, setApplyingJob] = useState<PublicJob | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [resumeUrl, setResumeUrl] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [applied, setApplied] = useState(false)
  const [applyError, setApplyError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const data = await careersService.getJobs(orgSlug)
      setCompanyName(data.companyName)
      setJobs(data.jobs)
    } catch (err) {
      setLoadError(apiErrorMessage(err, 'Could not load open jobs.'))
    } finally {
      setLoading(false)
    }
  }, [orgSlug])

  useEffect(() => {
    window.scrollTo(0, 0)
    void load()
  }, [load])

  useEffect(() => {
    document.title = companyName ? `Careers at ${companyName}` : 'Careers'
  }, [companyName])

  const departments = useMemo(
    () => ['ALL', ...Array.from(new Set(jobs.map((j) => j.department).filter(Boolean))).sort()],
    [jobs],
  )

  const visibleJobs = jobs.filter((j) => {
    if (department !== 'ALL' && j.department !== department) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return [j.title, j.department, j.location].some((v) => v?.toLowerCase().includes(q))
  })

  const closeApply = () => {
    setApplyingJob(null)
    setName('')
    setEmail('')
    setPhone('')
    setResumeUrl('')
    setApplied(false)
    setApplyError(null)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!applyingJob) return
    setSubmitting(true)
    setApplyError(null)
    try {
      await careersService.apply(orgSlug, applyingJob.id, {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        resumeUrl: resumeUrl.trim() || undefined,
      })
      setApplied(true)
    } catch (err) {
      setApplyError(apiErrorMessage(err, 'Could not send your application. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  const title = companyName ? `Careers at ${companyName}` : 'Open jobs'
  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-wash/30 text-sm text-ink focus:outline-none focus:border-emerald-500'

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <section className="border-b border-hairline bg-surface">
        <Container className="py-10">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-ink">{title}</h1>
          <p className="mt-2 text-sm text-muted">
            {loading ? 'Loading…' : `${jobs.length} open ${jobs.length === 1 ? 'job' : 'jobs'}`}
          </p>
        </Container>
      </section>

      <section className="py-10 flex-1">
        <Container>
          {loadError ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between gap-4">
              <span className="flex items-center gap-2"><AlertCircle size={16} /> {loadError}</span>
              <button onClick={() => void load()} className="font-semibold underline cursor-pointer">Try again</button>
            </div>
          ) : (
            <>
              <div className="flex flex-col md:flex-row md:items-center gap-3 mb-6">
                <div className="relative flex-1 max-w-md">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by title, team or place"
                    className="w-full pl-10 pr-4 py-2.5 rounded-full border border-hairline bg-surface text-sm text-ink focus:outline-none focus:border-emerald-500"
                  />
                </div>
                {departments.length > 2 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {departments.map((d) => (
                      <button
                        key={d}
                        onClick={() => setDepartment(d)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                          department === d ? 'bg-emerald-600 text-white' : 'bg-wash text-muted hover:text-ink border border-hairline'
                        }`}
                      >
                        {d === 'ALL' ? 'All teams' : d}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {loading ? (
                <div className="py-16 text-center text-sm text-muted">Loading open jobs…</div>
              ) : visibleJobs.length === 0 ? (
                <div className="py-16 text-center rounded-2xl border border-dashed border-hairline bg-surface/50">
                  <Briefcase size={32} className="mx-auto text-muted/50 mb-3" />
                  <p className="text-base font-semibold text-ink">
                    {jobs.length === 0 ? 'No open jobs right now' : 'No jobs match your search'}
                  </p>
                  <p className="text-xs text-muted mt-1">
                    {jobs.length === 0 ? 'Please check back later.' : 'Try another word or team.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleJobs.map((job) => (
                    <div
                      key={job.id}
                      className="p-5 rounded-2xl bg-surface hover:border-emerald-400/50 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="flex-1">
                        <h2 className="text-lg font-semibold text-ink">{job.title}</h2>
                        <div className="flex items-center gap-4 mt-1.5 text-xs text-muted flex-wrap">
                          <span className="flex items-center gap-1"><Briefcase size={13} /> {job.department}</span>
                          <span className="flex items-center gap-1"><MapPin size={13} /> {job.location}</span>
                          {job.headcount && job.headcount > 1 && (
                            <span className="flex items-center gap-1"><Users size={13} /> {job.headcount} openings</span>
                          )}
                        </div>
                        {job.description && (
                          <p className="text-xs text-muted mt-2 line-clamp-2">{job.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {job.description && (
                          <Button variant="secondary" size="sm" onClick={() => setSelectedJob(job)}>
                            Details
                          </Button>
                        )}
                        <Button variant="primary" size="sm" onClick={() => setApplyingJob(job)}>
                          Apply
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </Container>
      </section>

      <footer className="border-t border-hairline py-6">
        <Container className="flex items-center justify-center gap-2 text-xs text-muted">
          <span>Powered by</span>
          <Logo />
        </Container>
      </footer>

      <Modal
        open={!!selectedJob}
        onClose={() => setSelectedJob(null)}
        title={selectedJob?.title ?? ''}
        description={selectedJob ? `${selectedJob.department} · ${selectedJob.location}` : undefined}
      >
        {selectedJob && (
          <div className="space-y-5">
            <p className="text-sm text-ink whitespace-pre-line leading-relaxed">{selectedJob.description}</p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setSelectedJob(null)}>Close</Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  const job = selectedJob
                  setSelectedJob(null)
                  setApplyingJob(job)
                }}
              >
                Apply
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={!!applyingJob}
        onClose={closeApply}
        title={applied ? 'Application sent' : `Apply for ${applyingJob?.title ?? ''}`}
        description={applied ? undefined : applyingJob ? `${applyingJob.department} · ${applyingJob.location}` : undefined}
      >
        {applied ? (
          <div className="text-center py-4">
            <div className="size-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
              <UserCheck size={28} />
            </div>
            <p className="text-sm text-ink">
              Thanks, {name.split(' ')[0] || 'there'}. {companyName ?? 'The team'} will review your application and get in touch.
            </p>
            <Button variant="primary" size="sm" className="mt-5" onClick={closeApply}>Done</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            {applyError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">{applyError}</div>
            )}
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Full name *</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Email *</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted mb-1">Phone</label>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1">Link to your CV</label>
              <input
                type="url"
                value={resumeUrl}
                onChange={(e) => setResumeUrl(e.target.value)}
                placeholder="https://"
                className={inputClass}
              />
              <p className="text-[11px] text-muted mt-1">A Google Drive, Dropbox or LinkedIn link works.</p>
            </div>
            <div className="pt-3 flex justify-end gap-2 border-t border-hairline">
              <Button type="button" variant="secondary" size="sm" onClick={closeApply}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                {submitting ? 'Sending…' : 'Send application'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
