import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  LifeBuoy,
  Plus,
  Search,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
  MessageSquare,
  Send,
} from 'lucide-react'
import {
  helpdeskService,
  type Ticket,
  type TicketStatus,
} from '../../services/helpdeskService'
import { apiErrorMessage } from '@/services/apiClient'
import { useAuthStore } from '@/features/auth/store/authStore'
import { hasPermission } from '@/shared/config/navigation'
import Drawer from '@/shared/components/Drawer'
import { Tabs, TabPanel } from '@/shared/components/Tabs'

const STATUS_LABEL: Record<TicketStatus, string> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
}

function statusClass(status: TicketStatus): string {
  if (status === 'RESOLVED' || status === 'CLOSED') return 'bg-emerald-100 text-emerald-800'
  if (status === 'IN_PROGRESS') return 'bg-amber-100 text-amber-800'
  return 'bg-rose-100 text-rose-800'
}

export default function HelpdeskPage() {
  const user = useAuthStore((s) => s.user)
  // Same rule as the API: the module's manage key, or HR's employees.manage.
  const canManage =
    hasPermission(user?.permissions, 'helpdesk.manage') ||
    hasPermission(user?.permissions, 'employees.manage')

  const [view, setView] = useState<'mine' | 'all'>('mine')
  const [mine, setMine] = useState<Ticket[]>([])
  const [all, setAll] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | TicketStatus>('ALL')

  // New ticket
  const [showModal, setShowModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<Ticket['category']>('IT')
  const [priority, setPriority] = useState<Ticket['priority']>('MEDIUM')

  // Detail drawer
  const [openId, setOpenId] = useState<string | null>(null)
  const [comment, setComment] = useState('')
  const [resolution, setResolution] = useState('')
  const [busy, setBusy] = useState(false)
  const [drawerError, setDrawerError] = useState<string | null>(null)

  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const [own, everyone] = await Promise.all([
        helpdeskService.listMine(),
        canManage ? helpdeskService.listAll() : Promise.resolve([] as Ticket[]),
      ])
      setMine(own)
      setAll(everyone)
    } catch (err: unknown) {
      setError(apiErrorMessage(err, 'Could not load tickets.'))
    } finally {
      setLoading(false)
    }
  }, [canManage])

  useEffect(() => {
    void fetchTickets()
  }, [fetchTickets])

  const myIds = useMemo(() => new Set(mine.map((t) => t.id)), [mine])
  const showingAll = canManage && view === 'all'
  const tickets = showingAll ? all : mine
  const openTicket = [...all, ...mine].find((t) => t.id === openId) ?? null

  const patchTicket = (id: string, patch: Partial<Ticket>) => {
    const apply = (list: Ticket[]) => list.map((t) => (t.id === id ? { ...t, ...patch } : t))
    setAll(apply)
    setMine(apply)
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!subject.trim() || !description.trim()) return
    try {
      setSubmitting(true)
      setFormError(null)
      await helpdeskService.create({
        subject: subject.trim(),
        description: description.trim(),
        category,
        priority,
      })
      setShowModal(false)
      setSubject('')
      setDescription('')
      setCategory('IT')
      setPriority('MEDIUM')
      await fetchTickets()
    } catch (err: unknown) {
      setFormError(apiErrorMessage(err, 'Could not raise the ticket.'))
    } finally {
      setSubmitting(false)
    }
  }

  /** Optimistic status change; rolls back and shows the error if the server refuses. */
  const changeStatus = async (ticket: Ticket, status: TicketStatus, resolutionText?: string) => {
    const before = { status: ticket.status, resolution: ticket.resolution }
    setBusy(true)
    setDrawerError(null)
    patchTicket(ticket.id, { status, ...(resolutionText ? { resolution: resolutionText } : {}) })
    try {
      await helpdeskService.updateStatus(ticket.id, {
        status,
        ...(resolutionText ? { resolution: resolutionText } : {}),
      })
      setResolution('')
    } catch (err) {
      patchTicket(ticket.id, before)
      setDrawerError(apiErrorMessage(err, 'Could not update the ticket.'))
    } finally {
      setBusy(false)
    }
  }

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!openTicket || !comment.trim()) return
    setBusy(true)
    setDrawerError(null)
    try {
      const comments = await helpdeskService.addComment(openTicket.id, comment.trim())
      patchTicket(openTicket.id, { comments })
      setComment('')
    } catch (err) {
      setDrawerError(apiErrorMessage(err, 'Could not add the comment.'))
    } finally {
      setBusy(false)
    }
  }

  const q = search.toLowerCase().trim()
  const filtered = tickets.filter(
    (t) =>
      (statusFilter === 'ALL' || t.status === statusFilter) &&
      (!q ||
        t.subject.toLowerCase().includes(q) ||
        t.ticketNo.toLowerCase().includes(q) ||
        (t.employeeName ?? '').toLowerCase().includes(q)),
  )

  const openCount = tickets.filter((t) => t.status === 'OPEN').length
  const inProgressCount = tickets.filter((t) => t.status === 'IN_PROGRESS').length
  const resolvedCount = tickets.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED').length
  const urgentOpen = tickets.filter(
    (t) => t.priority === 'URGENT' && t.status !== 'RESOLVED' && t.status !== 'CLOSED',
  ).length

  const canAct = openTicket ? canManage || myIds.has(openTicket.id) : false

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-rose-950 to-slate-900 text-white p-6 rounded-2xl border border-rose-500/20 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-rose-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <LifeBuoy size={14} /> HR, IT and admin help
          </div>
          <h1 className="text-2xl font-bold font-display">Helpdesk</h1>
          <p className="text-slate-300 text-sm mt-1">
            Raise a ticket, follow its progress, and talk to the team handling it.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => void fetchTickets()}
            className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white font-medium px-3.5 py-2.5 rounded-xl transition text-xs border border-white/10"
            title="Refresh tickets"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <button
            onClick={() => {
              setFormError(null)
              setShowModal(true)
            }}
            className="flex items-center gap-2 bg-rose-500 hover:bg-rose-400 text-white font-bold px-4 py-2.5 rounded-xl transition cursor-pointer text-xs"
          >
            <Plus size={16} /> Raise ticket
          </button>
        </div>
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
          <button onClick={() => void fetchTickets()} className="font-bold underline cursor-pointer">
            Try again
          </button>
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl">
          <span className="text-muted text-xs font-medium">Open</span>
          <p className="text-2xl font-bold text-rose-600 mt-1">{openCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl">
          <span className="text-muted text-xs font-medium">In progress</span>
          <p className="text-2xl font-bold text-amber-600 mt-1">{inProgressCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl">
          <span className="text-muted text-xs font-medium">Resolved or closed</span>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{resolvedCount}</p>
        </div>
        <div className="bg-white p-4 rounded-xl">
          <span className="text-muted text-xs font-medium">Urgent and still open</span>
          <p className="text-2xl font-bold text-ink mt-1">{urgentOpen}</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {canManage && (
            <Tabs<'mine' | 'all'>
              variant="pill"
              aria-label="Tickets view"
              value={view}
              onChange={setView}
              className="shrink-0"
              tabs={[
                { key: 'mine', label: 'My tickets' },
                { key: 'all', label: 'All tickets' },
              ]}
            />
          )}
          {canManage && <span className="w-px h-5 bg-hairline mx-1" />}
          <Tabs<'ALL' | TicketStatus>
            variant="pill"
            aria-label="Ticket status"
            value={statusFilter}
            onChange={setStatusFilter}
            className="shrink-0"
            tabs={(['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const).map((status) => ({
              key: status,
              label: status === 'ALL' ? 'All' : STATUS_LABEL[status],
            }))}
          />
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search by subject, number or person..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-hairline focus:border-rose-500 focus:outline-none bg-wash/30"
          />
        </div>
      </div>

      {/* Ticket List */}
      <div className="bg-white rounded-xl overflow-hidden">
        <TabPanel tabKey={`${view}-${statusFilter}`}>
        {loading && tickets.length === 0 ? (
          <div className="p-12 text-center text-xs text-muted">
            <RefreshCw size={24} className="animate-spin mx-auto mb-2 text-rose-600" />
            Loading tickets…
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-muted space-y-2">
            <LifeBuoy size={36} className="mx-auto text-slate-300" />
            <p className="font-semibold text-ink">No tickets found</p>
            <p className="text-[11px]">Raise a ticket when you need help.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-wash/80 border-b border-hairline text-muted font-semibold uppercase text-[10px]">
                <tr>
                  <th className="p-3.5">Ticket</th>
                  <th className="p-3.5">Subject</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Priority</th>
                  {showingAll && <th className="p-3.5">Raised by</th>}
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Comments</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filtered.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => {
                      setDrawerError(null)
                      setComment('')
                      setResolution('')
                      setOpenId(t.id)
                    }}
                    className="hover:bg-wash/30 transition cursor-pointer"
                  >
                    <td className="p-3.5 font-mono font-bold text-rose-600">{t.ticketNo}</td>
                    <td className="p-3.5">
                      <div className="font-semibold text-ink">{t.subject}</div>
                      <div className="text-[11px] text-muted truncate max-w-xs mt-0.5">{t.description}</div>
                    </td>
                    <td className="p-3.5 text-muted font-medium">{t.category}</td>
                    <td className="p-3.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                          t.priority === 'URGENT'
                            ? 'bg-rose-100 text-rose-800'
                            : t.priority === 'HIGH'
                              ? 'bg-orange-100 text-orange-800'
                              : t.priority === 'MEDIUM'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {t.priority === 'URGENT' && <AlertTriangle size={10} />}
                        {t.priority}
                      </span>
                    </td>
                    {showingAll && <td className="p-3.5 font-medium text-ink">{t.employeeName}</td>}
                    <td className="p-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusClass(t.status)}`}>
                        {STATUS_LABEL[t.status]}
                      </span>
                    </td>
                    <td className="p-3.5 text-right text-muted">
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare size={12} /> {t.comments?.length ?? 0}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </TabPanel>
      </div>

      {/* Ticket detail */}
      <Drawer
        open={openTicket !== null}
        onClose={() => setOpenId(null)}
        title={openTicket ? `${openTicket.ticketNo} · ${openTicket.subject}` : ''}
        subtitle={openTicket ? `${openTicket.category} · ${openTicket.priority} · raised by ${openTicket.employeeName}` : undefined}
      >
        {openTicket && (
          <div className="space-y-5 text-xs">
            {drawerError && (
              <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                {drawerError}
              </div>
            )}

            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusClass(openTicket.status)}`}>
                {STATUS_LABEL[openTicket.status]}
              </span>
              {openTicket.assignedToName && openTicket.assignedToName !== 'Unassigned' && (
                <span className="text-muted">Assigned to {openTicket.assignedToName}</span>
              )}
            </div>

            <p className="text-ink whitespace-pre-wrap leading-relaxed">{openTicket.description}</p>

            {openTicket.resolution && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900">
                <p className="font-bold text-[11px] mb-0.5">Resolution</p>
                <p className="whitespace-pre-wrap">{openTicket.resolution}</p>
              </div>
            )}

            {/* Status actions */}
            {canAct && (
              <div className="space-y-2 pt-3 border-t border-hairline">
                <p className="font-bold text-ink">Update status</p>
                {canManage && (openTicket.status === 'OPEN' || openTicket.status === 'IN_PROGRESS') && (
                  <>
                    <textarea
                      rows={2}
                      placeholder="What fixed it? (needed to resolve)"
                      value={resolution}
                      onChange={(e) => setResolution(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-hairline focus:border-rose-500 focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-2">
                      {openTicket.status === 'OPEN' && (
                        <button
                          disabled={busy}
                          onClick={() => void changeStatus(openTicket, 'IN_PROGRESS')}
                          className="px-3 py-1.5 rounded-lg border border-hairline hover:bg-wash font-semibold disabled:opacity-50"
                        >
                          Start work
                        </button>
                      )}
                      <button
                        disabled={busy || !resolution.trim()}
                        onClick={() => void changeStatus(openTicket, 'RESOLVED', resolution.trim())}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold disabled:opacity-50"
                      >
                        Mark resolved
                      </button>
                    </div>
                  </>
                )}
                <div className="flex flex-wrap gap-2">
                  {openTicket.status !== 'CLOSED' && (
                    <button
                      disabled={busy}
                      onClick={() => void changeStatus(openTicket, 'CLOSED')}
                      className="px-3 py-1.5 rounded-lg border border-hairline hover:bg-wash font-semibold disabled:opacity-50"
                    >
                      Close ticket
                    </button>
                  )}
                  {(openTicket.status === 'RESOLVED' || openTicket.status === 'CLOSED') && (
                    <button
                      disabled={busy}
                      onClick={() => void changeStatus(openTicket, 'IN_PROGRESS')}
                      className="px-3 py-1.5 rounded-lg border border-hairline hover:bg-wash font-semibold disabled:opacity-50"
                    >
                      Reopen
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Comments */}
            <div className="space-y-2 pt-3 border-t border-hairline">
              <p className="font-bold text-ink">Comments</p>
              {(openTicket.comments ?? []).length === 0 && <p className="text-muted">No comments yet.</p>}
              {(openTicket.comments ?? []).map((c) => (
                <div key={c.id} className="p-2.5 rounded-lg bg-wash/50 border border-hairline">
                  <div className="flex items-center justify-between text-[11px] text-muted mb-0.5">
                    <span className="font-semibold text-ink">{c.author}</span>
                    <span>{new Date(c.timestamp).toLocaleString()}</span>
                  </div>
                  <p className="text-ink whitespace-pre-wrap">{c.comment}</p>
                </div>
              ))}
              <form onSubmit={handleComment} className="flex items-start gap-2 pt-1">
                <textarea
                  rows={2}
                  placeholder="Write a comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="flex-1 p-2.5 rounded-lg border border-hairline focus:border-rose-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy || !comment.trim()}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold disabled:opacity-50"
                >
                  <Send size={12} /> Send
                </button>
              </form>
            </div>
          </div>
        )}
      </Drawer>

      {/* New ticket modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md p-6 rounded-2xl shadow-xl border border-hairline">
            <div className="flex items-center justify-between pb-3 border-b border-hairline">
              <h3 className="text-base font-bold text-ink flex items-center gap-2">
                <LifeBuoy size={18} className="text-rose-600" />
                Raise a ticket
              </h3>
              <button onClick={() => setShowModal(false)} className="text-muted hover:text-ink font-bold text-sm">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-xs mt-4">
              {formError && (
                <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-muted font-semibold mb-1">Subject *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Wi-Fi drops in the 2nd floor meeting room"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-rose-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted font-semibold mb-1">Team</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Ticket['category'])}
                    className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-rose-500 focus:outline-none"
                  >
                    <option value="IT">IT</option>
                    <option value="HR">HR</option>
                    <option value="Finance">Finance</option>
                    <option value="Admin">Admin and facilities</option>
                  </select>
                </div>
                <div>
                  <label className="block text-muted font-semibold mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Ticket['priority'])}
                    className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-rose-500 focus:outline-none"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-muted font-semibold mb-1">What is the problem? *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="What happened, since when, and any error message"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-rose-500 focus:outline-none resize-none"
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
                  className="px-5 py-2 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Submitting…' : 'Submit ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
