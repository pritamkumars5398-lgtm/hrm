import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FormInput, Plus, Share2, Copy, Check, Send, X, Eye, Download, FileText, Trash2, AlertCircle } from 'lucide-react'
import { useFormStore, type FormDefinition, type FormResponse } from './store/formStore'
import { AssignFormModal } from './AssignFormModal'
import { formsService } from '@/services/formsService'
import { apiErrorMessage } from '@/services/apiClient'
import { useAuthStore } from '@/features/auth/store/authStore'
import { hasPermission } from '@/shared/config/navigation'

export default function FormsListPage() {
  const user = useAuthStore((s) => s.user)
  const canManage = hasPermission(user?.permissions, 'forms.manage')
  const { forms, fetchForms, deleteForm, error: loadError, loading } = useFormStore()
  const [search, setSearch] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    void fetchForms()
  }, [fetchForms])

  const [sharingForm, setSharingForm] = useState<FormDefinition | null>(null)
  const [assigningForm, setAssigningForm] = useState<FormDefinition | null>(null)
  const [inspectingResponses, setInspectingResponses] = useState<FormDefinition | null>(null)
  const [responses, setResponses] = useState<FormResponse[]>([])
  const [responsesLoading, setResponsesLoading] = useState(false)
  const [responsesError, setResponsesError] = useState<string | null>(null)

  const [copied, setCopied] = useState(false)

  const filteredForms = forms.filter((f) => {
    if (search && !f.title.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const getFormUrl = (id: string) => `${window.location.origin}/dashboard/forms/fill/${id}`

  const handleCopyLink = (id: string) => {
    void navigator.clipboard.writeText(getFormUrl(id))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const openResponses = async (form: FormDefinition) => {
    setInspectingResponses(form)
    setResponses([])
    setResponsesError(null)
    setResponsesLoading(true)
    try {
      setResponses(await formsService.listResponses(form.id))
    } catch (err) {
      setResponsesError(apiErrorMessage(err, 'Could not load the responses.'))
    } finally {
      setResponsesLoading(false)
    }
  }

  const handleDelete = async (form: FormDefinition) => {
    if (!window.confirm(`Delete form "${form.title}" and all its responses? This cannot be undone.`)) return
    setError(null)
    try {
      await deleteForm(form.id)
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete the form.'))
    }
  }

  const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`

  const handleExportCSV = (form: FormDefinition) => {
    const headers = ['Respondent', 'Submitted at', ...form.fields.map((f) => f.label)].map(csvCell).join(',')
    const rows = responses.map((r) =>
      [r.respondentName, r.submittedAt, ...form.fields.map((f) => r.answers[f.id] ?? '')].map(csvCell).join(','),
    )
    const blob = new Blob([[headers, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${form.title.replace(/\s+/g, '_')}_responses.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 to-indigo-950 text-white p-6 rounded-2xl border border-indigo-500/20 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <FormInput size={14} /> Forms
          </div>
          <h1 className="text-2xl font-bold font-display">Surveys, appraisals and onboarding forms</h1>
          <p className="text-slate-300 text-sm mt-1">
            {canManage
              ? 'Build forms, send them to people, and read the answers.'
              : 'Forms your company has published. Each can be filled once.'}
          </p>
        </div>
        {canManage && (
        <Link
          to="/dashboard/forms/builder"
          className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-400 text-white font-bold px-4 py-2.5 rounded-xl transition cursor-pointer text-xs shrink-0"
        >
          <Plus size={16} /> Create form
        </Link>
        )}
      </div>

      {(error || loadError) && (
        <div role="alert" className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle size={16} />
          <span>{error || loadError}</span>
        </div>
      )}
      {notice && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs">{notice}</div>
      )}
      {loading && forms.length === 0 && <p className="text-xs text-muted">Loading forms…</p>}
      {!loading && !loadError && forms.length === 0 && (
        <div className="bg-white p-8 rounded-2xl text-center text-xs text-muted">
          No forms yet.
        </div>
      )}

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3 bg-white p-3 rounded-2xl">
        <span className="text-xs font-bold text-ink px-2">Forms ({forms.length})</span>

        <input
          type="text"
          placeholder="Search forms by title…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3 py-1.5 text-xs rounded-xl border border-hairline focus:border-indigo-500 focus:outline-none w-full sm:w-72"
        />
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {filteredForms.map((f) => (
          <div
            key={f.id}
            className="bg-white p-5 rounded-2xl hover:border-indigo-300 flex flex-col justify-between space-y-4 transition"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-wash text-ink border border-hairline">
                  {f.category}
                </span>

                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-muted bg-slate-100 px-2 py-0.5 rounded-md">
                    One answer each
                  </span>
                  {canManage && (
                    <button
                      onClick={() => void handleDelete(f)}
                      title="Delete form"
                      className="p-1 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>

              <h3 className="font-bold text-sm text-ink mt-3 leading-snug">{f.title}</h3>
              <p className="text-xs text-muted mt-1 line-clamp-2">{f.description}</p>
              <p className="text-[10px] text-muted/70 mt-2">Created {f.createdAt} · {f.fields.length} questions</p>
            </div>

            <div className="pt-3 border-t border-hairline flex flex-col gap-2.5 text-xs">
              {canManage && (
                <div className="flex items-center justify-between font-semibold">
                  <span className="text-ink">{(f.responses ?? []).length} responses</span>
                  <button
                    onClick={() => void openResponses(f)}
                    className="text-indigo-600 font-bold hover:underline flex items-center gap-1 text-[11.5px]"
                  >
                    <Eye size={13} /> View responses
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                {canManage ? (
                  <button
                    onClick={() => setSharingForm(f)}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 font-bold hover:bg-indigo-100 transition cursor-pointer"
                  >
                    <Share2 size={13} /> Share
                  </button>
                ) : (
                  <span />
                )}

                <Link
                  to={`/dashboard/forms/fill/${f.id}`}
                  className="text-emerald-700 font-bold hover:underline flex items-center gap-1 text-xs"
                >
                  Open →
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Share Form Modal */}
      {sharingForm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full rounded-2xl p-6 shadow-2xl border border-hairline space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Share form</span>
                <h3 className="font-bold text-lg text-ink mt-0.5">{sharingForm.title}</h3>
              </div>
              <button onClick={() => setSharingForm(null)} className="text-muted hover:text-ink cursor-pointer p-1">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-ink block">Link (only people in your company can open it)</label>
              <div className="flex items-center gap-2 bg-wash p-2 rounded-xl">
                <input
                  type="text"
                  readOnly
                  value={getFormUrl(sharingForm.id)}
                  className="flex-1 bg-transparent text-xs font-mono text-ink outline-none px-2"
                />
                <button
                  onClick={() => handleCopyLink(sharingForm.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-500 transition cursor-pointer shrink-0"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Copied' : 'Copy link'}
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-hairline flex items-center justify-between gap-3 text-xs">
              <p className="text-muted">Or send it to one person. They get a notification.</p>
              <button
                onClick={() => {
                  setAssigningForm(sharingForm)
                  setSharingForm(null)
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-800 font-bold hover:bg-indigo-100 transition cursor-pointer shrink-0"
              >
                <Send size={14} /> Send to employee
              </button>
            </div>
          </div>
        </div>
      )}

      <AssignFormModal
        formId={assigningForm?.id ?? ''}
        formTitle={assigningForm?.title ?? ''}
        isOpen={assigningForm !== null}
        onClose={() => setAssigningForm(null)}
        onAssigned={(name) => {
          setNotice(`Sent to ${name}.`)
          setTimeout(() => setNotice(null), 4000)
        }}
      />

      {/* Inspect Responses Modal */}
      {inspectingResponses && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white max-w-3xl w-full rounded-2xl p-6 shadow-2xl border border-hairline space-y-5 max-h-[85vh] flex flex-col">
            <div className="flex items-start justify-between border-b border-hairline pb-4">
              <div>
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Responses</span>
                <h3 className="font-bold text-lg text-ink mt-0.5">{inspectingResponses.title}</h3>
                <p className="text-xs text-muted">{responsesLoading ? 'Loading…' : `${responses.length} responses`}</p>
              </div>
              <div className="flex items-center gap-2">
                {responses.length > 0 && (
                  <button
                    onClick={() => handleExportCSV(inspectingResponses)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-500 transition cursor-pointer"
                  >
                    <Download size={14} /> Export CSV
                  </button>
                )}
                <button onClick={() => setInspectingResponses(null)} className="text-muted hover:text-ink cursor-pointer p-1">
                  <X size={18} />
                </button>
              </div>
            </div>

            {responsesError ? (
              <div role="alert" className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs">
                {responsesError}
              </div>
            ) : !responsesLoading && responses.length === 0 ? (
              <div className="py-12 text-center text-muted text-xs space-y-2">
                <FileText size={32} className="mx-auto text-slate-300" />
                <p className="font-bold text-ink">No responses yet</p>
                <p>Share the link or send the form to people to collect answers.</p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                {responses.map((resp) => (
                  <div key={resp.id} className="bg-wash/40 p-4 rounded-xl space-y-3">
                    <div className="flex items-center justify-between border-b border-hairline/60 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="size-7 rounded-full bg-indigo-100 text-indigo-800 font-bold flex items-center justify-center text-xs">
                          {(resp.respondentName || '?')[0]}
                        </span>
                        <span className="font-bold text-xs text-ink">{resp.respondentName}</span>
                      </div>
                      <span className="text-[11px] text-muted font-mono">{resp.submittedAt}</span>
                    </div>

                    <div className="space-y-2 text-xs">
                      {inspectingResponses.fields.map((f) => (
                        <div key={f.id} className="bg-white p-2.5 rounded-lg border border-hairline/60">
                          <p className="font-bold text-muted text-[11px]">{f.label}</p>
                          <p className="font-bold text-ink mt-0.5">
                            {String(resp.answers[f.id] ?? '—')}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
