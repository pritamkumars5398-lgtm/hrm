import { useState, useEffect, useCallback } from 'react'
import { Users, Search, Download, RefreshCw, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formerEmployeesService, type FormerEmployee } from '../../services/formerEmployeesService'
import { apiErrorMessage } from '@/services/apiClient'
import { hasBackend } from '@/config/env'
import { money, EXIT_TYPE_LABEL } from '@/features/offboarding/offboardingService'

/**
 * People whose exit is closed. Rows come from closed exit cases joined with
 * the employee record. Exits are started and run from Offboarding.
 */
export default function FormerEmployeesPage() {
  const [former, setFormer] = useState<FormerEmployee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  // Wait a moment after typing before asking the server.
  useEffect(() => {
    const t = setTimeout(() => setQuery(search), 300)
    return () => clearTimeout(t)
  }, [search])

  const fetchFormer = useCallback(async () => {
    if (!hasBackend) {
      setFormer([])
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      setError(null)
      setFormer(await formerEmployeesService.getAll(query))
    } catch (err: unknown) {
      setError(apiErrorMessage(err, 'We could not load former employees.'))
    } finally {
      setLoading(false)
    }
  }, [query])

  useEffect(() => {
    void fetchFormer()
  }, [fetchFormer])

  const handleDownloadRelieving = async (row: FormerEmployee) => {
    try {
      setDownloadingId(row.id)
      setError(null)
      const blob = await formerEmployeesService.getRelievingLetter(row.caseId)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `relieving-letter-${row.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (err: unknown) {
      setError(apiErrorMessage(err, 'We could not get the relieving letter.'))
    } finally {
      setDownloadingId(null)
    }
  }

  const totalSettled = former.reduce((s, f) => s + (f.settledAmount ?? 0), 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] font-semibold text-muted/70 uppercase tracking-wider mb-0.5">Offboarding</p>
          <h1 className="font-display text-[28px] leading-tight font-semibold tracking-[-0.02em] text-ink">
            Former employees
          </h1>
          <p className="mt-1 text-[13.5px] text-muted">
            People whose exit is closed. Download their relieving letter here.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => void fetchFormer()}
            className="inline-flex h-10 items-center gap-1.5 rounded-ctl border border-hairline-strong bg-surface hover:bg-wash px-3.5 text-[13px] font-semibold text-ink transition-colors cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <Link
            to="/dashboard/offboarding"
            className="inline-flex h-10 items-center gap-1.5 rounded-ctl bg-pine hover:bg-pine px-4 text-[13px] font-semibold text-white transition-colors"
          >
            Active exits <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {!hasBackend && (
        <div className="p-4 bg-wash border border-hairline rounded-xl text-[13px] text-muted">
          Former employees need the server. Connect the backend to see them.
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-[13px] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
          <button onClick={() => void fetchFormer()} className="font-semibold underline cursor-pointer">
            Try again
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded-xl">
          <span className="text-muted text-xs font-medium">Former employees</span>
          <p className="text-2xl font-bold text-ink mt-1">{former.length}</p>
        </div>
        <div className="bg-white p-4 rounded-xl">
          <span className="text-muted text-xs font-medium">Total F&F paid</span>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{money(totalSettled)}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search by name, role or department"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-[13px] rounded-lg border border-hairline focus:border-pine focus:outline-none bg-wash/30"
          />
        </div>
        <span className="text-xs text-muted font-medium">
          {former.length} record{former.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="bg-white rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-[13px] text-muted">
            <RefreshCw size={22} className="animate-spin mx-auto mb-2 text-pine" />
            Loading…
          </div>
        ) : former.length === 0 ? (
          <div className="p-12 text-center text-[13px] text-muted space-y-2">
            <Users size={32} className="mx-auto text-slate-300" />
            <p className="font-semibold text-ink">No former employees yet</p>
            <p className="text-[12px]">Someone appears here once their exit is closed in Offboarding.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-wash/80 border-b border-hairline text-muted font-semibold uppercase text-[10px]">
                <tr>
                  <th className="p-3.5">Name</th>
                  <th className="p-3.5">Role</th>
                  <th className="p-3.5">Department</th>
                  <th className="p-3.5">Last working day</th>
                  <th className="p-3.5">Exit type</th>
                  <th className="p-3.5">F&F</th>
                  <th className="p-3.5 text-right">Relieving letter</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {former.map((emp) => (
                  <tr key={emp.id} className="hover:bg-wash/30 transition">
                    <td className="p-3.5 font-medium text-ink">
                      <div className="flex items-center gap-2">
                        <div className="size-7 rounded-full bg-slate-100 text-slate-700 font-semibold flex items-center justify-center text-[10px]">
                          {emp.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div>{emp.name}</div>
                          {emp.employeeCode && <div className="text-[11px] text-muted">{emp.employeeCode}</div>}
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 text-muted">{emp.jobTitle}</td>
                    <td className="p-3.5 text-muted">{emp.department}</td>
                    <td className="p-3.5 text-muted tnum">{emp.exitDate}</td>
                    <td className="p-3.5 text-muted">
                      <div>{EXIT_TYPE_LABEL[emp.type] ?? emp.type}</div>
                      <div className="max-w-[180px] truncate text-[11px]" title={emp.exitReason}>
                        {emp.exitReason}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-100 text-emerald-800">
                        <CheckCircle2 size={11} />
                        {emp.settledAmount != null ? money(emp.settledAmount) : 'Settled'}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => void handleDownloadRelieving(emp)}
                        disabled={downloadingId === emp.id}
                        className="inline-flex items-center gap-1 text-pine font-medium hover:underline cursor-pointer disabled:opacity-50"
                      >
                        <Download size={13} />
                        {downloadingId === emp.id ? 'Preparing…' : 'Download PDF'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
