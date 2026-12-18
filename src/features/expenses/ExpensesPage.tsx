import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  CreditCard,
  Plus,
  Search,
  FileText,
  AlertCircle,
  Check,
  XCircle,
  Banknote,
  X,
} from 'lucide-react'
import {
  expenseService,
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type ExpenseClaim,
} from '@/services/expenseService'
import { apiErrorMessage } from '@/services/apiClient'
import { useAuthStore } from '@/features/auth/store/authStore'
import { hasPermission } from '@/shared/config/navigation'
import { Tabs, TabPanel } from '@/shared/components/Tabs'

const today = () => new Date().toISOString().slice(0, 10)

export default function ExpensesPage() {
  const user = useAuthStore((s) => s.user)
  // Same rule as the API: the module's manage key, or HR's employees.manage.
  const canManage =
    hasPermission(user?.permissions, 'expenses.manage') ||
    hasPermission(user?.permissions, 'employees.manage')

  const [view, setView] = useState<'mine' | 'all'>('mine')
  const [myClaims, setMyClaims] = useState<ExpenseClaim[]>([])
  const [allClaims, setAllClaims] = useState<ExpenseClaim[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  // New claim form
  const [showModal, setShowModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState<ExpenseCategory>('Travel')
  const [claimDate, setClaimDate] = useState(today())
  const [receiptUrl, setReceiptUrl] = useState('')

  // Reject dialog
  const [rejecting, setRejecting] = useState<ExpenseClaim | null>(null)
  const [rejectReason, setRejectReason] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [mine, all] = await Promise.all([
        expenseService.list(),
        canManage ? expenseService.listAll() : Promise.resolve([] as ExpenseClaim[]),
      ])
      setMyClaims(mine)
      setAllClaims(all)
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load expense claims.'))
    } finally {
      setLoading(false)
    }
  }, [canManage])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const myIds = useMemo(() => new Set(myClaims.map((c) => c.id)), [myClaims])
  const showingAll = canManage && view === 'all'
  const claims = showingAll ? allClaims : myClaims

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    const value = parseFloat(amount)
    if (!title.trim() || !(value > 0) || submitting) return

    setSubmitting(true)
    setFormError(null)
    try {
      const created = await expenseService.create({
        title: title.trim(),
        category,
        amount: value,
        claimDate,
        receiptUrl: receiptUrl.trim() || undefined,
      })
      setMyClaims((prev) => [created, ...prev])
      if (canManage) setAllClaims((prev) => [created, ...prev])
      setTitle('')
      setAmount('')
      setReceiptUrl('')
      setClaimDate(today())
      setShowModal(false)
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Could not submit the claim.'))
    } finally {
      setSubmitting(false)
    }
  }

  /** Optimistic status change; rolls back and shows the error if the server refuses. */
  const runAction = async (
    claim: ExpenseClaim,
    optimistic: ExpenseClaim['status'],
    action: () => Promise<unknown>,
  ) => {
    const patch = (status: ExpenseClaim['status']) => (list: ExpenseClaim[]) =>
      list.map((c) => (c.id === claim.id ? { ...c, status } : c))
    setBusyId(claim.id)
    setError(null)
    setAllClaims(patch(optimistic))
    setMyClaims(patch(optimistic))
    try {
      await action()
    } catch (err) {
      setAllClaims(patch(claim.status))
      setMyClaims(patch(claim.status))
      setError(apiErrorMessage(err, 'Could not update the claim.'))
    } finally {
      setBusyId(null)
    }
  }

  const handleApprove = (claim: ExpenseClaim) =>
    runAction(claim, 'APPROVED', () => expenseService.decide(claim.id, 'APPROVED'))

  const handleReimburse = (claim: ExpenseClaim) =>
    runAction(claim, 'REIMBURSED', () => expenseService.reimburse(claim.id))

  const confirmReject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rejecting) return
    const claim = rejecting
    const reason = rejectReason.trim() || undefined
    setRejecting(null)
    setRejectReason('')
    await runAction(claim, 'REJECTED', () => expenseService.decide(claim.id, 'REJECTED', reason))
  }

  const q = search.toLowerCase()
  const filtered = claims.filter(
    (e) =>
      e.title.toLowerCase().includes(q) ||
      (e.employeeName ?? '').toLowerCase().includes(q) ||
      e.category.toLowerCase().includes(q),
  )

  const sum = (status: ExpenseClaim['status']) =>
    claims.filter((e) => e.status === status).reduce((a, b) => a + b.amount, 0)
  const pendingCount = claims.filter((e) => e.status === 'PENDING').length

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 to-purple-950 text-white p-6 rounded-2xl border border-purple-500/20 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-purple-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <CreditCard size={14} /> Expense claims
          </div>
          <h1 className="text-2xl font-bold font-display">Expense Reimbursements</h1>
          <p className="text-slate-300 text-sm mt-1">
            Submit a claim, follow its approval, and see when it is paid.
          </p>
        </div>
        <button
          onClick={() => {
            setFormError(null)
            setShowModal(true)
          }}
          className="flex items-center gap-2 bg-purple-500 hover:bg-purple-400 text-white font-bold px-4 py-2.5 rounded-xl transition cursor-pointer text-xs"
        >
          <Plus size={16} /> New claim
        </button>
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
          <span className="text-muted text-xs font-medium">Waiting for approval</span>
          <p className="text-2xl font-bold text-amber-600 mt-1">₹{sum('PENDING').toLocaleString()}</p>
          <span className="text-[11px] text-amber-600 font-semibold mt-1 inline-block">
            {pendingCount} claim{pendingCount === 1 ? '' : 's'}
          </span>
        </div>
        <div className="bg-white p-4 rounded-xl">
          <span className="text-muted text-xs font-medium">Approved, not paid</span>
          <p className="text-2xl font-bold text-purple-600 mt-1">₹{sum('APPROVED').toLocaleString()}</p>
        </div>
        <div className="bg-white p-4 rounded-xl">
          <span className="text-muted text-xs font-medium">Reimbursed</span>
          <p className="text-2xl font-bold text-emerald-600 mt-1">₹{sum('REIMBURSED').toLocaleString()}</p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {canManage ? (
            <Tabs<'mine' | 'all'>
              variant="pill"
              aria-label="Claims view"
              value={view}
              onChange={setView}
              tabs={[
                { key: 'mine', label: 'My claims' },
                { key: 'all', label: 'All claims' },
              ]}
            />
          ) : (
            <span className="text-xs font-bold text-ink">My claims</span>
          )}
          <div className="relative w-full sm:w-72">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Search claim, employee, category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-hairline focus:border-purple-500 focus:outline-none bg-wash/30"
            />
          </div>
        </div>

        <TabPanel tabKey={view} className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-wash border-b border-hairline text-muted font-semibold uppercase text-[10px]">
              <tr>
                <th className="p-3">Claim</th>
                <th className="p-3">Category</th>
                {showingAll && <th className="p-3">Employee</th>}
                <th className="p-3">Date</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Receipt</th>
                <th className="p-3">Status</th>
                {showingAll && <th className="p-3 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {loading && claims.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-muted">
                    Loading claims…
                  </td>
                </tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-muted">
                    No claims yet.
                  </td>
                </tr>
              )}
              {filtered.map((e) => {
                const own = myIds.has(e.id)
                return (
                  <tr key={e.id} className="hover:bg-wash/30 transition">
                    <td className="p-3 font-semibold text-ink">
                      {e.title}
                      {e.status === 'REJECTED' && e.rejectionReason && (
                        <div className="text-[10px] text-rose-600 font-normal mt-0.5">
                          Reason: {e.rejectionReason}
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-muted">{e.category}</td>
                    {showingAll && <td className="p-3 font-medium text-ink">{e.employeeName ?? '—'}</td>}
                    <td className="p-3 text-muted">{String(e.claimDate).slice(0, 10)}</td>
                    <td className="p-3 font-bold text-ink">₹{e.amount.toLocaleString()}</td>
                    <td className="p-3">
                      {e.receiptUrl ? (
                        <a
                          href={e.receiptUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-indigo-600 font-medium hover:underline"
                        >
                          <FileText size={14} className="inline mr-1" /> View
                        </a>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          e.status === 'REIMBURSED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : e.status === 'APPROVED'
                              ? 'bg-purple-100 text-purple-800'
                              : e.status === 'PENDING'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {e.status}
                      </span>
                    </td>
                    {showingAll && (
                      <td className="p-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {e.status === 'PENDING' && !own && (
                            <>
                              <button
                                disabled={busyId === e.id}
                                onClick={() => {
                                  setRejectReason('')
                                  setRejecting(e)
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-semibold text-[11px] cursor-pointer disabled:opacity-50"
                              >
                                <XCircle size={12} /> Reject
                              </button>
                              <button
                                disabled={busyId === e.id}
                                onClick={() => void handleApprove(e)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white font-semibold text-[11px] cursor-pointer disabled:opacity-50"
                              >
                                <Check size={12} /> Approve
                              </button>
                            </>
                          )}
                          {e.status === 'PENDING' && own && (
                            <span className="text-[11px] text-muted">Your own claim</span>
                          )}
                          {e.status === 'APPROVED' && !own && (
                            <button
                              disabled={busyId === e.id}
                              onClick={() => void handleReimburse(e)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] cursor-pointer disabled:opacity-50"
                            >
                              <Banknote size={12} /> Mark reimbursed
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </TabPanel>
      </div>

      {/* New claim modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md p-6 rounded-2xl shadow-xl border border-hairline">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-ink">New expense claim</h3>
              <button onClick={() => setShowModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-4 text-xs">
              {formError && (
                <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-muted font-semibold mb-1">Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Taxi to client site"
                  value={title}
                  onChange={(ev) => setTitle(ev.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-purple-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted font-semibold mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(ev) => setCategory(ev.target.value as ExpenseCategory)}
                    className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-purple-500 focus:outline-none"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-muted font-semibold mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    placeholder="e.g. 1500"
                    value={amount}
                    onChange={(ev) => setAmount(ev.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-purple-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted font-semibold mb-1">Date spent *</label>
                  <input
                    type="date"
                    required
                    max={today()}
                    value={claimDate}
                    onChange={(ev) => setClaimDate(ev.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-purple-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-muted font-semibold mb-1">Receipt link</label>
                  <input
                    type="url"
                    placeholder="https://…"
                    value={receiptUrl}
                    onChange={(ev) => setReceiptUrl(ev.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-purple-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border border-hairline text-muted hover:bg-wash font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-semibold transition"
                >
                  {submitting ? 'Submitting…' : 'Submit claim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject modal */}
      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md p-6 rounded-2xl shadow-xl border border-hairline">
            <h3 className="text-base font-bold text-ink mb-1">Reject “{rejecting.title}”?</h3>
            <p className="text-xs text-muted mb-4">The employee will see your reason.</p>
            <form onSubmit={confirmReject} className="space-y-3 text-xs">
              <textarea
                rows={3}
                placeholder="Reason (optional)"
                value={rejectReason}
                onChange={(ev) => setRejectReason(ev.target.value)}
                className="w-full p-2.5 rounded-lg border border-hairline focus:border-rose-500 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejecting(null)}
                  className="px-4 py-2 rounded-lg border border-hairline text-muted hover:bg-wash font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold"
                >
                  Reject claim
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
