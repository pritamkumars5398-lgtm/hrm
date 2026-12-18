import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Plane,
  Plus,
  Search,
  Calendar,
  MapPin,
  Building,
  CheckCircle2,
  Clock,
  RefreshCw,
  AlertCircle,
  FileCheck2,
  XCircle,
  TrendingUp,
  Check,
  Ban,
} from 'lucide-react'
import {
  travelService,
  type TravelRequest,
  type TravelStatus,
} from '../../services/travelService'
import { apiErrorMessage } from '@/services/apiClient'
import { useAuthStore } from '@/features/auth/store/authStore'
import { hasPermission } from '@/shared/config/navigation'
import { Tabs, TabPanel } from '@/shared/components/Tabs'

type Dialog = { kind: 'reject' | 'book' | 'cancel'; req: TravelRequest }

const DIALOG_COPY: Record<Dialog['kind'], { title: string; label: string; button: string; required: boolean }> = {
  reject: { title: 'Reject this trip?', label: 'Reason (optional)', button: 'Reject', required: false },
  book: { title: 'Add booking details', label: 'Flight, hotel and reference numbers', button: 'Mark booked', required: true },
  cancel: { title: 'Cancel this trip?', label: 'Why are you cancelling?', button: 'Cancel trip', required: true },
}

const STATUS_FILTERS = ['ALL', 'PENDING', 'APPROVED', 'BOOKED', 'REJECTED', 'CANCELLED'] as const

export default function TravelPage() {
  const user = useAuthStore((s) => s.user)
  // Same rule as the API: the module's manage key, or HR's employees.manage.
  const canManage =
    hasPermission(user?.permissions, 'travel.manage') ||
    hasPermission(user?.permissions, 'employees.manage')

  const [view, setView] = useState<'mine' | 'all'>('mine')
  const [mine, setMine] = useState<TravelRequest[]>([])
  const [all, setAll] = useState<TravelRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | TravelStatus>('ALL')
  const [showModal, setShowModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [dialogText, setDialogText] = useState('')

  // Form State
  const [destination, setDestination] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [purpose, setPurpose] = useState('')
  const [estimatedCost, setEstimatedCost] = useState('')

  const fetchTravel = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const [own, everyone] = await Promise.all([
        travelService.listMine(),
        canManage ? travelService.listAll() : Promise.resolve([] as TravelRequest[]),
      ])
      setMine(own)
      setAll(everyone)
    } catch (err: unknown) {
      setError(apiErrorMessage(err, 'Could not load travel requests.'))
    } finally {
      setLoading(false)
    }
  }, [canManage])

  useEffect(() => {
    void fetchTravel()
  }, [fetchTravel])

  const myIds = useMemo(() => new Set(mine.map((r) => r.id)), [mine])
  const showingAll = canManage && view === 'all'
  const requests = showingAll ? all : mine

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!destination || !startDate || !endDate || !purpose || !estimatedCost) return
    if (endDate < startDate) {
      setFormError('The end date must be on or after the start date.')
      return
    }
    try {
      setSubmitting(true)
      setFormError(null)
      await travelService.create({
        destination: destination.trim(),
        startDate,
        endDate,
        purpose: purpose.trim(),
        estimatedCost: Number(estimatedCost),
      })
      setShowModal(false)
      setDestination('')
      setStartDate('')
      setEndDate('')
      setPurpose('')
      setEstimatedCost('')
      await fetchTravel()
    } catch (err: unknown) {
      setFormError(apiErrorMessage(err, 'Could not submit the travel request.'))
    } finally {
      setSubmitting(false)
    }
  }

  /** Optimistic status change; rolls back and shows the error if the server refuses. */
  const runAction = async (
    req: TravelRequest,
    next: TravelStatus,
    action: () => Promise<unknown>,
    extra: Partial<TravelRequest> = {},
  ) => {
    const apply = (patch: Partial<TravelRequest>) => (list: TravelRequest[]) =>
      list.map((r) => (r.id === req.id ? { ...r, ...patch } : r))
    setBusyId(req.id)
    setError(null)
    setAll(apply({ status: next, ...extra }))
    setMine(apply({ status: next, ...extra }))
    try {
      await action()
    } catch (err) {
      setAll(apply(req))
      setMine(apply(req))
      setError(apiErrorMessage(err, 'Could not update the travel request.'))
    } finally {
      setBusyId(null)
    }
  }

  const handleApprove = (req: TravelRequest) =>
    runAction(req, 'APPROVED', () => travelService.decide(req.id, 'APPROVED'))

  const openDialog = (kind: Dialog['kind'], req: TravelRequest) => {
    setDialogText('')
    setDialog({ kind, req })
  }

  const confirmDialog = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!dialog) return
    const { kind, req } = dialog
    const text = dialogText.trim()
    if (DIALOG_COPY[kind].required && !text) return
    setDialog(null)
    if (kind === 'reject') {
      await runAction(req, 'REJECTED', () => travelService.decide(req.id, 'REJECTED', text || undefined))
    } else if (kind === 'book') {
      await runAction(req, 'BOOKED', () => travelService.book(req.id, text), { bookingDetails: text })
    } else {
      await runAction(req, 'CANCELLED', () => travelService.cancel(req.id, text), {
        cancellationReason: text,
      })
    }
  }

  const q = search.toLowerCase()
  const filtered = requests.filter(
    (r) =>
      (statusFilter === 'ALL' || r.status === statusFilter) &&
      (r.destination.toLowerCase().includes(q) ||
        r.purpose.toLowerCase().includes(q) ||
        (r.employeeName ?? '').toLowerCase().includes(q)),
  )

  // Metrics
  const totalCost = requests
    .filter((r) => r.status !== 'REJECTED' && r.status !== 'CANCELLED')
    .reduce((acc, r) => acc + (r.estimatedCost || 0), 0)
  const bookedCount = requests.filter((r) => r.status === 'BOOKED').length
  const pendingCount = requests.filter((r) => r.status === 'PENDING').length
  const approvedCount = requests.filter((r) => r.status === 'APPROVED').length

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-sky-950 to-blue-900 text-white p-6 rounded-2xl border border-sky-500/20 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-sky-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <Plane size={14} /> Business travel
          </div>
          <h1 className="text-2xl font-bold font-display">Travel requests</h1>
          <p className="text-slate-300 text-sm mt-1">
            Ask for approval before a trip, then see the booking once it is made.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => void fetchTravel()}
            className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white font-medium px-3.5 py-2.5 rounded-xl transition text-xs border border-white/10"
            title="Refresh requests"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <button
            onClick={() => {
              setFormError(null)
              setShowModal(true)
            }}
            className="flex items-center gap-2 bg-sky-500 hover:bg-sky-400 text-white font-bold px-4 py-2.5 rounded-xl transition cursor-pointer text-xs"
          >
            <Plus size={16} /> New Travel Request
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
          <button
            onClick={() => void fetchTravel()}
            className="font-bold underline cursor-pointer"
          >
            Try again
          </button>
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl">
          <div className="flex items-center justify-between text-muted text-xs font-medium">
            <span>Total Requests</span>
            <Plane size={14} className="text-sky-600" />
          </div>
          <p className="text-2xl font-bold text-ink mt-1">{requests.length}</p>
          <span className="text-[11px] text-muted mt-1 inline-block">{showingAll ? 'Whole company' : 'Yours'}</span>
        </div>
        <div className="bg-white p-4 rounded-xl">
          <div className="flex items-center justify-between text-muted text-xs font-medium">
            <span>Pending Approvals</span>
            <Clock size={14} className="text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-amber-600 mt-1">{pendingCount}</p>
          <span className="text-[11px] text-amber-600 font-semibold mt-1 inline-block">Waiting for a decision</span>
        </div>
        <div className="bg-white p-4 rounded-xl">
          <div className="flex items-center justify-between text-muted text-xs font-medium">
            <span>Approved or booked</span>
            <CheckCircle2 size={14} className="text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{bookedCount + approvedCount}</p>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 inline-block">{bookedCount} booked</span>
        </div>
        <div className="bg-white p-4 rounded-xl">
          <div className="flex items-center justify-between text-muted text-xs font-medium">
            <span>Estimated cost</span>
            <TrendingUp size={14} className="text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-ink mt-1">₹{totalCost.toLocaleString('en-IN')}</p>
          <span className="text-[11px] text-muted mt-1 inline-block">Excludes rejected and cancelled</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {canManage && (
            <Tabs
              variant="pill"
              aria-label="Whose trips"
              tabs={[
                { key: 'mine', label: 'My trips' },
                { key: 'all', label: 'Everyone' },
              ]}
              value={view}
              onChange={setView}
              className="shrink-0"
            />
          )}
          {canManage && <span className="w-px h-5 bg-hairline mx-1" />}
          <Tabs
            variant="pill"
            aria-label="Filter by status"
            tabs={STATUS_FILTERS.map((st) => ({ key: st, label: st === 'ALL' ? 'All' : st }))}
            value={statusFilter}
            onChange={setStatusFilter}
            className="shrink-0"
          />
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search destination, employee, purpose..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-hairline focus:border-sky-500 focus:outline-none bg-wash/30"
          />
        </div>
      </div>

      {/* Travel Requests Table / Cards */}
      <TabPanel tabKey={`${view}-${statusFilter}`}>
      <div className="bg-white rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-muted">
            <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-sky-600" />
            Loading travel itineraries...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-muted space-y-2">
            <Plane size={36} className="mx-auto text-slate-300" />
            <p className="font-semibold text-ink">No travel requests found</p>
            <p className="text-[11px]">Submit a new travel request or adjust your filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-wash/80 border-b border-hairline text-muted font-semibold uppercase text-[10px]">
                <tr>
                  <th className="p-3.5">Employee</th>
                  <th className="p-3.5">Destination & Purpose</th>
                  <th className="p-3.5">Travel Dates</th>
                  <th className="p-3.5">Booking</th>
                  <th className="p-3.5">Estimated Cost</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filtered.map((req) => (
                  <tr key={req.id} className="hover:bg-wash/30 transition">
                    <td className="p-3.5 font-semibold text-ink">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-sky-100 text-sky-700 font-bold flex items-center justify-center text-[10px]">
                          {(req.employeeName || '?').slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div>{req.employeeName}</div>
                          <span className="text-[10px] text-muted font-normal">
                            {myIds.has(req.id) ? 'You' : 'Requester'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold text-ink flex items-center gap-1.5">
                        <MapPin size={13} className="text-sky-600 shrink-0" />
                        {req.destination}
                      </div>
                      <div className="text-[11px] text-muted truncate max-w-xs mt-0.5">
                        {req.purpose}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="flex items-center gap-1 font-mono text-[11px] text-ink">
                        <Calendar size={12} className="text-muted" />
                        {req.startDate} → {req.endDate}
                      </div>
                    </td>
                    <td className="p-3.5 text-muted">
                      {req.bookingDetails ? (
                        <div className="flex items-center gap-1 text-[11px]">
                          <Building size={12} className="text-slate-400" />
                          <span className="truncate max-w-[160px]" title={req.bookingDetails}>
                            {req.bookingDetails}
                          </span>
                        </div>
                      ) : req.status === 'CANCELLED' && req.cancellationReason ? (
                        <span className="text-[10px] text-rose-600" title={req.cancellationReason}>
                          Cancelled: {req.cancellationReason}
                        </span>
                      ) : (
                        <span className="text-slate-300 italic text-[10px]">Not booked yet</span>
                      )}
                    </td>
                    <td className="p-3.5 font-bold font-mono text-ink">
                      ₹{req.estimatedCost.toLocaleString('en-IN')}
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          req.status === 'BOOKED'
                            ? 'bg-blue-100 text-blue-800'
                            : req.status === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : req.status === 'REJECTED'
                                ? 'bg-rose-100 text-rose-800'
                                : req.status === 'CANCELLED'
                                  ? 'bg-slate-100 text-slate-600'
                                  : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {req.status === 'BOOKED' && <CheckCircle2 size={10} />}
                        {req.status === 'APPROVED' && <FileCheck2 size={10} />}
                        {req.status === 'REJECTED' && <XCircle size={10} />}
                        {req.status === 'PENDING' && <Clock size={10} />}
                        {req.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      {(() => {
                        const own = myIds.has(req.id)
                        const busy = busyId === req.id
                        const btn =
                          'inline-flex items-center gap-1 px-2 py-1 rounded font-semibold text-[11px] cursor-pointer disabled:opacity-50'
                        return (
                          <div className="flex items-center justify-end gap-1.5">
                            {canManage && !own && req.status === 'PENDING' && (
                              <>
                                <button
                                  disabled={busy}
                                  onClick={() => openDialog('reject', req)}
                                  className={`${btn} border border-rose-200 text-rose-700 hover:bg-rose-50`}
                                >
                                  <XCircle size={12} /> Reject
                                </button>
                                <button
                                  disabled={busy}
                                  onClick={() => void handleApprove(req)}
                                  className={`${btn} bg-sky-600 hover:bg-sky-500 text-white`}
                                >
                                  <Check size={12} /> Approve
                                </button>
                              </>
                            )}
                            {canManage && req.status === 'APPROVED' && (
                              <button
                                disabled={busy}
                                onClick={() => openDialog('book', req)}
                                className={`${btn} bg-blue-600 hover:bg-blue-500 text-white`}
                              >
                                <CheckCircle2 size={12} /> Mark booked
                              </button>
                            )}
                            {own && (req.status === 'PENDING' || req.status === 'APPROVED' || req.status === 'BOOKED') && (
                              <button
                                disabled={busy}
                                onClick={() => openDialog('cancel', req)}
                                className={`${btn} border border-hairline text-muted hover:text-rose-600`}
                              >
                                <Ban size={12} /> Cancel
                              </button>
                            )}
                          </div>
                        )
                      })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      </TabPanel>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-lg p-6 rounded-2xl shadow-xl border border-hairline">
            <div className="flex items-center justify-between pb-3 border-b border-hairline">
              <h3 className="text-base font-bold text-ink flex items-center gap-2">
                <Plane size={18} className="text-sky-600" />
                New travel request
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-muted hover:text-ink font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3.5 text-xs mt-4">
              {formError && (
                <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-muted font-semibold mb-1">Destination & City</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mumbai (BOM) - Head Office Visit"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted font-semibold mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-muted font-semibold mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-muted font-semibold mb-1">Business Purpose</label>
                <textarea
                  required
                  rows={2}
                  placeholder="e.g. Client presentation for Q3 SaaS agreement renewal"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-sky-500 focus:outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-muted font-semibold mb-1">Estimated cost (₹)</label>
                <input
                  type="number"
                  required
                  min={0}
                  placeholder="25000"
                  value={estimatedCost}
                  onChange={(e) => setEstimatedCost(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-hairline">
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
                  className="px-5 py-2 rounded-lg bg-sky-600 text-white font-semibold hover:bg-sky-500 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {dialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md p-6 rounded-2xl shadow-xl border border-hairline">
            <h3 className="text-base font-bold text-ink mb-1">{DIALOG_COPY[dialog.kind].title}</h3>
            <p className="text-xs text-muted mb-4">
              {dialog.req.destination} · {dialog.req.startDate} → {dialog.req.endDate}
            </p>
            <form onSubmit={confirmDialog} className="space-y-3 text-xs">
              <label className="block text-muted font-semibold">{DIALOG_COPY[dialog.kind].label}</label>
              <textarea
                rows={3}
                required={DIALOG_COPY[dialog.kind].required}
                value={dialogText}
                onChange={(e) => setDialogText(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-hairline focus:border-sky-500 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDialog(null)}
                  className="px-4 py-2 rounded-lg border border-hairline text-muted hover:bg-wash font-semibold"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={DIALOG_COPY[dialog.kind].required && !dialogText.trim()}
                  className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold disabled:opacity-50"
                >
                  {DIALOG_COPY[dialog.kind].button}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
