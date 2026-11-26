import React, { useState, useEffect } from 'react'
import {
  Search,
  Filter,
  RotateCw,
  Trash2,
  Copy,
  Eye,
  Download,
  Calendar,
  CheckCircle2,
  Clock,
  Pin,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  X,
  FileSpreadsheet,
} from 'lucide-react'
import Card from '@/shared/components/Card'
import Button from '@/shared/components/Button'
import Drawer from '@/shared/components/Drawer'
import {
  notificationsService,
  type AdminBroadcast,
  type CreateBroadcastPayload,
} from '@/services/notificationsService'

type HistoryTabProps = {
  onDuplicate: (payload: Partial<CreateBroadcastPayload>) => void
  onSuccess: (msg: string) => void
}

export default function HistoryTab({ onDuplicate, onSuccess }: HistoryTabProps) {
  const [broadcasts, setBroadcasts] = useState<AdminBroadcast[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

  // Drawer state for detailed recipient audit
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedBroadcast, setSelectedBroadcast] = useState<AdminBroadcast | null>(null)
  const [drawerRecipients, setDrawerRecipients] = useState<any[]>([])
  const [loadingDrawer, setLoadingDrawer] = useState(false)

  const loadBroadcasts = async () => {
    setLoading(true)
    try {
      const data = await notificationsService.getBroadcasts({
        type: categoryFilter !== 'ALL' ? categoryFilter : undefined,
        limit: 100,
      })
      setBroadcasts(data.broadcasts)
    } catch {
      // Mock / fallback
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadBroadcasts()
  }, [categoryFilter])

  // Actions
  const handleResend = async (id: string) => {
    try {
      const res = await notificationsService.resendBroadcast(id)
      onSuccess(`Reminder push notification dispatched to ${res.resentCount} employee(s)!`)
    } catch {
      alert('Could not resend notification.')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this announcement? This action cannot be undone.')) return
    try {
      await notificationsService.deleteBroadcast(id)
      setBroadcasts((prev) => prev.filter((b) => b.id !== id))
      onSuccess('Announcement deleted.')
    } catch {
      alert('Failed to delete announcement.')
    }
  }

  const handleCancelScheduled = async (id: string) => {
    try {
      await notificationsService.updateBroadcast(id, { status: 'cancelled' })
      setBroadcasts((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b)),
      )
      onSuccess('Scheduled announcement cancelled.')
    } catch {
      alert('Failed to cancel scheduled announcement.')
    }
  }

  const openDrawer = async (b: AdminBroadcast) => {
    setSelectedBroadcast(b)
    setDrawerOpen(true)
    setLoadingDrawer(true)
    try {
      const details = await notificationsService.getBroadcastDetails(b.id)
      setDrawerRecipients(details.recipients || [])
    } catch {
      setDrawerRecipients([])
    } finally {
      setLoadingDrawer(false)
    }
  }

  // Export CSV
  const exportRecipientsCSV = () => {
    if (!selectedBroadcast || drawerRecipients.length === 0) return

    const headers = ['Recipient ID', 'Employee ID', 'Push Status', 'Delivered At', 'Read At', 'Acknowledged At']
    const rows = drawerRecipients.map((r) => [
      r.id,
      r.employeeId || 'N/A',
      r.pushStatus || 'DELIVERED',
      r.deliveredAt ? new Date(r.deliveredAt).toLocaleString() : 'N/A',
      r.readAt ? new Date(r.readAt).toLocaleString() : 'Unread',
      r.acknowledgedAt ? new Date(r.acknowledgedAt).toLocaleString() : 'Pending',
    ])

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((row) => row.map((cell) => `"${cell}"`).join(','))].join('\n')

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `announcement_${selectedBroadcast.id}_recipients.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Filtering & Pagination
  const filtered = broadcasts.filter((b) => {
    const matchesSearch =
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.body.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = categoryFilter === 'ALL' || b.type === categoryFilter
    const matchesStatus =
      statusFilter === 'ALL' ||
      (b.status || 'sent').toLowerCase() === statusFilter.toLowerCase()

    return matchesSearch && matchesCategory && matchesStatus
  })

  const totalPages = Math.ceil(filtered.length / pageSize) || 1
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  return (
    <div className="space-y-4">
      {/* Search & Filter Toolbar */}
      <Card className="p-3.5 bg-white border border-black/5 shadow-2xs">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setCurrentPage(1)
              }}
              placeholder="Search announcements by title or content..."
              className="w-full text-xs pl-9 pr-3 py-2 border border-black/10 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Filters */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-ink-muted">
              <Filter className="w-3.5 h-3.5" />
              <span>Category:</span>
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value)
                setCurrentPage(1)
              }}
              className="text-xs px-2.5 py-1.5 border border-black/10 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="ALL">All Categories</option>
              <option value="HOLIDAY">🪔 Holidays & Festivals</option>
              <option value="ANNOUNCEMENT">📢 Announcements</option>
              <option value="URGENT">🚨 Urgent Alerts</option>
              <option value="POLICY">📄 Policies</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setCurrentPage(1)
              }}
              className="text-xs px-2.5 py-1.5 border border-black/10 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="sent">Sent</option>
              <option value="scheduled">Scheduled</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>
      </Card>

      {/* History Table */}
      <Card className="bg-white border border-black/5 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs text-ink-muted">Loading history records...</div>
        ) : paginated.length === 0 ? (
          <div className="py-16 text-center text-xs text-ink-muted">
            No announcements match your search or filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-black/5 text-[11px] font-extrabold uppercase tracking-wider text-muted">
                <tr>
                  <th className="py-3 px-4">Title & Details</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Audience</th>
                  <th className="py-3 px-3">Sent Time</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Read Rate</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {paginated.map((b) => {
                  const readPct =
                    b.totalRecipients > 0 ? Math.round((b.readCount / b.totalRecipients) * 100) : 0
                  const isScheduled = b.status === 'scheduled'

                  return (
                    <tr key={b.id} className="hover:bg-slate-50/60 transition">
                      {/* Title & Preview */}
                      <td className="py-3 px-4 max-w-xs">
                        <div className="flex items-start gap-2">
                          <span className="text-base mt-0.5">{b.icon || '📢'}</span>
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-ink">{b.title}</span>
                              {b.pinned && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 bg-emerald-50 text-emerald-800 rounded text-[9px] font-extrabold">
                                  <Pin className="w-2.5 h-2.5" /> PINNED
                                </span>
                              )}
                              {b.requiresAck && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 bg-purple-50 text-purple-700 rounded text-[9px] font-extrabold">
                                  <ShieldAlert className="w-2.5 h-2.5" /> ACK REQ
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-ink-muted truncate max-w-xs mt-0.5">
                              {b.body}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Type Badge */}
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            b.type === 'HOLIDAY'
                              ? 'bg-amber-100 text-amber-900'
                              : b.type === 'URGENT'
                              ? 'bg-red-100 text-red-900'
                              : b.type === 'POLICY'
                              ? 'bg-blue-100 text-blue-900'
                              : 'bg-emerald-100 text-emerald-900'
                          }`}
                        >
                          {b.type}
                        </span>
                      </td>

                      {/* Audience */}
                      <td className="py-3 px-3">
                        <span className="font-semibold text-ink">
                          {b.audienceFilter?.department
                            ? b.audienceFilter.department
                            : b.audienceFilter?.location
                            ? b.audienceFilter.location
                            : 'All Staff'}
                        </span>
                        <span className="block text-[10px] text-muted">
                          {b.totalRecipients} recipient{b.totalRecipients === 1 ? '' : 's'}
                        </span>
                      </td>

                      {/* Sent Time */}
                      <td className="py-3 px-3 text-ink-muted text-[11px]">
                        {b.sentAt
                          ? new Date(b.sentAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : b.scheduledAt
                          ? `Scheduled: ${new Date(b.scheduledAt).toLocaleDateString()}`
                          : new Date(b.createdAt).toLocaleDateString()}
                      </td>

                      {/* Status Chip */}
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                            b.status === 'scheduled'
                              ? 'bg-sky-100 text-sky-800'
                              : b.status === 'cancelled'
                              ? 'bg-slate-200 text-slate-700'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {b.status || 'Sent'}
                        </span>
                      </td>

                      {/* Read Rate Progress Bar */}
                      <td className="py-3 px-3 min-w-[130px]">
                        <div className="flex items-center justify-between text-[10px] font-semibold text-ink mb-1">
                          <span>
                            {b.readCount}/{b.totalRecipients} read
                          </span>
                          <span className="text-emerald-700">{readPct}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                            style={{ width: `${readPct}%` }}
                          />
                        </div>
                        {b.requiresAck && (
                          <span className="block text-[9px] text-purple-700 font-bold mt-1">
                            {b.acknowledgedCount} acknowledged
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openDrawer(b)}
                            title="View delivery details & export"
                            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-slate-100 transition"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onDuplicate({
                                title: b.title,
                                body: b.body,
                                type: b.type as any,
                                priority: b.priority as any,
                                holidayFrom: b.holidayFrom ?? undefined,
                                holidayTo: b.holidayTo ?? undefined,
                                reopenDate: b.reopenDate ?? undefined,
                                requiresAck: b.requiresAck,
                                pinned: b.pinned,
                              })
                            }
                            title="Duplicate announcement to compose"
                            className="p-1.5 rounded-lg text-ink-muted hover:text-emerald-700 hover:bg-slate-100 transition"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResend(b.id)}
                            title="Resend Push Notification to unread staff"
                            className="p-1.5 rounded-lg text-ink-muted hover:text-emerald-700 hover:bg-slate-100 transition"
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                          </button>
                          {isScheduled && (
                            <button
                              type="button"
                              onClick={() => handleCancelScheduled(b.id)}
                              title="Cancel scheduled announcement"
                              className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 transition"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(b.id)}
                            title="Delete announcement"
                            className="p-1.5 rounded-lg text-ink-muted hover:text-red-600 hover:bg-red-50 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-3 border-t border-black/5 text-xs text-ink-muted">
            <span>
              Showing {(currentPage - 1) * pageSize + 1} to{' '}
              {Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} announcements
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="h-7 px-2"
              >
                <ChevronLeft className="w-3 h-3" />
              </Button>
              <span className="font-semibold text-ink px-2">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="h-7 px-2"
              >
                <ChevronRight className="w-3 h-3" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Recipient Audit Drawer with CSV Export */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={selectedBroadcast?.title || 'Announcement Details'}
        subtitle="Individual employee delivery, read, and acknowledgment records"
      >
        {selectedBroadcast && (
          <div className="space-y-4 p-1">
            {/* Header Summary */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-black/5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-muted">
                  Delivery Overview
                </span>
                <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                  {selectedBroadcast.status || 'SENT'}
                </span>
              </div>
              <p className="text-xs text-ink-muted whitespace-pre-line leading-relaxed">
                {selectedBroadcast.body}
              </p>
              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="p-2 bg-white rounded-lg border border-black/5">
                  <span className="text-[10px] text-muted block">Recipients</span>
                  <span className="text-base font-bold text-ink">
                    {selectedBroadcast.totalRecipients}
                  </span>
                </div>
                <div className="p-2 bg-white rounded-lg border border-black/5">
                  <span className="text-[10px] text-muted block">Read</span>
                  <span className="text-base font-bold text-emerald-600">
                    {selectedBroadcast.readCount}
                  </span>
                </div>
                <div className="p-2 bg-white rounded-lg border border-black/5">
                  <span className="text-[10px] text-muted block">Acknowledged</span>
                  <span className="text-base font-bold text-purple-600">
                    {selectedBroadcast.acknowledgedCount}
                  </span>
                </div>
              </div>
            </div>

            {/* CSV Export Button */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-bold text-ink">Staff Recipient Audit</span>
              <Button
                variant="secondary"
                size="sm"
                onClick={exportRecipientsCSV}
                className="flex items-center gap-1.5 text-xs text-emerald-800 border-emerald-300"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Export to CSV</span>
              </Button>
            </div>

            {/* Recipients List Table */}
            {loadingDrawer ? (
              <div className="py-12 text-center text-xs text-ink-muted">Loading recipient statuses...</div>
            ) : drawerRecipients.length === 0 ? (
              <div className="py-12 text-center text-xs text-ink-muted">
                No recipient records found for this announcement.
              </div>
            ) : (
              <div className="max-h-[50vh] overflow-y-auto border border-black/5 rounded-xl divide-y divide-black/5 bg-white text-xs">
                {drawerRecipients.map((r) => (
                  <div key={r.id} className="p-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-ink">Employee #{r.employeeId}</p>
                      <p className="text-[10px] text-ink-muted mt-0.5">
                        {r.deliveredAt ? `Delivered: ${new Date(r.deliveredAt).toLocaleTimeString()}` : 'Push pending'}
                      </p>
                    </div>

                    <div className="text-right">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          r.readAt
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {r.readAt ? 'Read' : 'Unread'}
                      </span>
                      {selectedBroadcast.requiresAck && (
                        <span
                          className={`block mt-1 text-[10px] font-bold ${
                            r.acknowledgedAt ? 'text-emerald-700' : 'text-amber-600'
                          }`}
                        >
                          {r.acknowledgedAt ? '✓ Acknowledged' : '• Pending Ack'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  )
}

