import React, { useEffect, useState } from 'react';
import {
  FileText,
  Mail,
  MessageSquare,
  RotateCw,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Filter,
  Check,
} from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import StatCard from '../components/shared/StatCard';
import StatusPill from '../components/shared/StatusPill';
import {
  communicationService,
  type MessageLogItem,
  type MessageLogStats,
} from '../services/communicationService';
import { useToast } from '../components/shared/Toast';

export default function MessageLogsPage() {
  const { addToast } = useToast();

  const [logs, setLogs] = useState<MessageLogItem[]>([]);
  const [stats, setStats] = useState<MessageLogStats>({
    sentToday: 0,
    delivered: 0,
    failed: 0,
    pending: 0,
  });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filters
  const [channelFilter, setChannelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const data = await communicationService.getLogs({
        channel: channelFilter || undefined,
        status: statusFilter || undefined,
        search: search || undefined,
        page,
        limit: 15,
      });
      setLogs(data.items);
      setTotal(data.total);
      setTotalPages(data.totalPages);
      setStats(data.stats);
    } catch (err: any) {
      addToast('Failed to load message dispatch logs', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [channelFilter, statusFilter, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  const handleRetry = async (log: MessageLogItem) => {
    setRetryingId(log.id);
    try {
      await communicationService.retryLog(log.id);
      addToast(`Retrying dispatch for message ${log.id}`, 'info');
      fetchLogs();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to retry message', 'error');
    } finally {
      setRetryingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'delivered':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Check className="w-3 h-3 text-emerald-600" /> Delivered
          </span>
        );
      case 'sent':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-50 text-[#3F9468] border border-green-200">
            <CheckCircle2 className="w-3 h-3 text-[#52B183]" /> Sent
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3 h-3 text-rose-600" /> Failed
          </span>
        );
      case 'skipped':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-50 text-slate-700 border border-slate-200">
            Opted Out
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3 h-3 text-amber-600" /> Queued
          </span>
        );
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      <PageHeader
        eyebrow="COMMUNICATION AUDIT"
        title="Message Dispatch Logs"
        description="Real-time multi-channel delivery audit, provider responses, opt-out receipts, and dispatch retries."
      />

      {/* TOP KPI CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="SENT TODAY"
          value={stats.sentToday}
          icon={Mail}
          trend={{ value: '24h window', isPositive: true }}
        />
        <StatCard
          label="DELIVERED"
          value={stats.delivered}
          icon={CheckCircle2}
        />
        <StatCard
          label="FAILED"
          value={stats.failed}
          icon={XCircle}
        />
        <StatCard
          label="QUEUED / PENDING"
          value={stats.pending}
          icon={Clock}
        />
      </div>

      {/* FILTERS & SEARCH */}
      <div className="bg-white rounded-2xl border border-[#E7EAE6] p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="flex-1 w-full relative">
          <Search className="w-4 h-4 text-[#6B7770] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by company, recipient, or event..."
            className="w-full text-xs rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] pl-10 pr-4 py-2.5 text-[#14201C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#52B183]/30 focus:border-[#3F9468]"
          />
        </form>

        <div className="flex items-center gap-3 w-full md:w-auto">
          {/* Channel Filter */}
          <select
            value={channelFilter}
            onChange={(e) => {
              setChannelFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] px-3 py-2 text-[#14201C]"
          >
            <option value="">All Channels</option>
            <option value="email">Email</option>
            <option value="whatsapp">WhatsApp</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="text-xs rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] px-3 py-2 text-[#14201C]"
          >
            <option value="">All Statuses</option>
            <option value="sent">Sent</option>
            <option value="delivered">Delivered</option>
            <option value="failed">Failed</option>
            <option value="skipped">Opted Out</option>
            <option value="queued">Queued</option>
          </select>

          <button
            type="button"
            onClick={fetchLogs}
            className="p-2 text-[#6B7770] hover:text-[#14201C] hover:bg-gray-100 rounded-lg transition-colors"
            title="Refresh logs"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* LOGS TABLE */}
      <div className="bg-white rounded-2xl border border-[#E7EAE6] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E7EAE6] text-[11px] font-semibold text-[#6B7770] uppercase tracking-wider bg-[#F8F9F7]/50">
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">Channel</th>
                <th className="py-3 px-4">Event Template</th>
                <th className="py-3 px-4">Recipient (Masked)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Timestamp (IST)</th>
                <th className="py-3 px-4">Error / Notes</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAE6]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-sm text-[#6B7770]">
                    Loading message audit logs...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-sm text-[#6B7770]">
                    No message logs found matching filters.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F8F9F7]/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#14201C]">{log.companyName}</div>
                      {log.companySlug && (
                        <div className="text-[11px] text-[#6B7770] font-mono">
                          {log.companySlug}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {log.channel === 'email' ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#14201C]">
                          <Mail className="w-3.5 h-3.5 text-[#3F9468]" /> Email
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#14201C]">
                          <MessageSquare className="w-3.5 h-3.5 text-emerald-600" /> WhatsApp
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-md bg-[#F8F9F7] border border-[#E7EAE6] text-[11px] font-mono text-[#0F2D2A]">
                        {log.template}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#14201C]">
                      {log.maskedRecipient || log.recipient}
                    </td>
                    <td className="py-3.5 px-4">{getStatusBadge(log.status)}</td>
                    <td className="py-3.5 px-4 text-[#6B7770] whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('en-IN', {
                        timeZone: 'Asia/Kolkata',
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3.5 px-4 max-w-xs truncate text-[11px] text-gray-500">
                      {log.error ? (
                        <span className="text-rose-600" title={log.error}>
                          {log.error}
                        </span>
                      ) : (
                        <span className="text-[#6B7770]">OK</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {log.status === 'failed' && (
                        <button
                          type="button"
                          onClick={() => handleRetry(log)}
                          disabled={retryingId === log.id}
                          className="px-2.5 py-1 text-xs font-semibold text-[#0F2D2A] bg-white border border-[#E7EAE6] rounded-lg hover:bg-gray-50 transition-colors shadow-2xs inline-flex items-center gap-1"
                        >
                          <RotateCw
                            className={`w-3 h-3 text-[#3F9468] ${
                              retryingId === log.id ? 'animate-spin' : ''
                            }`}
                          />
                          Retry
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-[#E7EAE6] flex items-center justify-between text-xs text-[#6B7770]">
            <div>
              Showing page {page} of {totalPages} ({total} entries)
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-3 py-1.5 rounded-lg border border-[#E7EAE6] bg-white hover:bg-gray-50 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-3 py-1.5 rounded-lg border border-[#E7EAE6] bg-white hover:bg-gray-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
