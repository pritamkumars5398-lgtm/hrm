import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldAlert,
  Search,
  Filter,
  Download,
  Calendar,
  ChevronDown,
  ChevronUp,
  User,
  Clock,
  ArrowRight,
  Building,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { auditLogsService, type PlatformAuditLog } from '../services/auditLogsService';

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'Asia/Kolkata',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<PlatformAuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [availableActions, setAvailableActions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Expanded row id for before/after diff
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await auditLogsService.list({
        search: search || undefined,
        action: actionFilter !== 'all' ? actionFilter : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        page,
        limit: 25,
      });
      setLogs(res.logs);
      setTotal(res.total);
      setTotalPages(res.totalPages);
      setAvailableActions(res.availableActions || []);
    } catch (err) {
      console.error('Audit logs fetch failed:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, actionFilter, startDate, endDate]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  const handleDownloadCsv = async () => {
    setDownloading(true);
    try {
      await auditLogsService.downloadCsv({
        search: search || undefined,
        action: actionFilter !== 'all' ? actionFilter : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
    } catch (err) {
      alert('Failed to export audit trail CSV.');
    } finally {
      setDownloading(false);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const getActionBadge = (action: string) => {
    if (action.includes('suspend') || action.includes('delete') || action.includes('failed')) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          {action}
        </span>
      );
    }
    if (action.includes('create') || action.includes('success') || action.includes('renew')) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          {action}
        </span>
      );
    }
    if (action.includes('update') || action.includes('2fa')) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          {action}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-blue-50 text-blue-700 border border-blue-200">
        {action}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#3A8A55] mb-1">
            SECURITY & GOVERNANCE
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14201C] flex items-center gap-2.5">
            <ShieldAlert className="w-6 h-6 text-[#16403A]" />
            Platform Audit Trail
          </h1>
          <p className="text-sm text-[#6B7770] mt-1">
            Immutable, append-only security logs capturing all administrative state mutations and authorizations.
          </p>
        </div>

        <button
          onClick={handleDownloadCsv}
          disabled={downloading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#E7EAE6] text-xs font-semibold text-[#14201C] hover:bg-[#F8F9F7] shadow-sm transition-all cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#3A8A55]" />
          <span>{downloading ? 'Exporting...' : 'Export Audit CSV'}</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="p-4 rounded-2xl bg-white border border-[#E7EAE6] shadow-sm space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[#6B7770] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by action, IP address, or company ID..."
              className="w-full h-9 pl-8 pr-3 rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] text-xs text-[#14201C] placeholder:text-[#6B7770] focus:outline-none focus:ring-1 focus:ring-[#3A8A55]"
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] text-xs font-medium text-[#14201C] focus:outline-none focus:ring-1 focus:ring-[#3A8A55]"
          >
            <option value="all">All Actions</option>
            {availableActions.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="h-9 px-2.5 rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] text-xs text-[#14201C]"
            />
            <span className="text-xs text-[#6B7770]">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="h-9 px-2.5 rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] text-xs text-[#14201C]"
            />
          </div>

          <button
            type="submit"
            className="h-9 px-4 rounded-xl bg-[#16403A] text-white text-xs font-semibold hover:bg-[#123631] transition-colors cursor-pointer"
          >
            Filter
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-[#6B7770] pt-1">
          <span>
            Total Entries: <strong className="text-[#14201C]">{total}</strong>
          </span>
          <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
            <Lock className="w-3.5 h-3.5" /> Read-Only Security Ledger
          </span>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="rounded-2xl bg-white border border-[#E7EAE6] shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 text-center">
            <div className="w-6 h-6 border-2 border-[#3A8A55] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <span className="text-xs text-[#6B7770]">Retrieving audit trail...</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-16 text-center text-[#6B7770] text-sm">
            No audit records found matching your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E7EAE6] text-[10px] font-bold uppercase tracking-wider text-[#6B7770] bg-[#F8F9F7]">
                  <th className="py-3 px-4 w-10"></th>
                  <th className="py-3 px-4">Timestamp (IST)</th>
                  <th className="py-3 px-4">Staff Actor</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Target Organization</th>
                  <th className="py-3 px-4">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAE6] text-xs">
                {logs.map((log) => {
                  const isExpanded = expandedId === log.id;
                  const hasDiff = Boolean(log.before || log.after);

                  return (
                    <React.Fragment key={log.id}>
                      <tr
                        onClick={() => hasDiff && toggleExpand(log.id)}
                        className={`transition-colors ${
                          hasDiff ? 'cursor-pointer hover:bg-[#F8F9F7]' : ''
                        } ${isExpanded ? 'bg-[#F8F9F7]' : ''}`}
                      >
                        <td className="py-3 px-4 text-center">
                          {hasDiff ? (
                            isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-[#6B7770] mx-auto" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-[#6B7770] mx-auto" />
                            )
                          ) : null}
                        </td>
                        <td className="py-3 px-4 font-mono text-[#6B7770]">
                          {formatDate(log.createdAt)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#14201C]">
                            {log.actor?.name || 'System / Automated'}
                          </div>
                          <div className="text-[11px] text-[#6B7770] flex items-center gap-1.5">
                            <span>{log.actor?.email || 'internal'}</span>
                            {log.actor?.role && (
                              <span className="uppercase text-[9px] px-1.5 py-0.2 bg-[#E7EAE6] rounded text-[#14201C] font-semibold">
                                {log.actor.role}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">{getActionBadge(log.action)}</td>
                        <td className="py-3 px-4">
                          {log.companyName ? (
                            <span className="font-medium text-[#14201C]">{log.companyName}</span>
                          ) : log.companyId ? (
                            <span className="font-mono text-[11px] text-[#6B7770]">
                              {log.companyId}
                            </span>
                          ) : (
                            <span className="text-[#6B7770] italic">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-[#6B7770]">
                          {log.ip || '127.0.0.1'}
                        </td>
                      </tr>

                      {/* Expandable JSON Diff Row */}
                      <AnimatePresence>
                        {isExpanded && hasDiff && (
                          <tr>
                            <td colSpan={6} className="p-0 border-b border-[#E7EAE6] bg-[#F8F9F7]">
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="p-4 sm:p-6"
                              >
                                <div className="text-xs font-bold uppercase tracking-wider text-[#14201C] mb-3 flex items-center justify-between">
                                  <span>State Mutation Difference (Before vs After)</span>
                                  <span className="font-mono text-[11px] text-[#6B7770]">
                                    Log ID: {log.id}
                                  </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                                  {/* Before */}
                                  <div className="p-3.5 rounded-xl bg-rose-50/50 border border-rose-200">
                                    <div className="text-[10px] font-bold uppercase text-rose-800 mb-1.5 flex items-center justify-between">
                                      <span>BEFORE</span>
                                      <span>Original State</span>
                                    </div>
                                    <pre className="text-[11px] text-rose-950 overflow-x-auto whitespace-pre-wrap max-h-60 leading-relaxed">
                                      {log.before
                                        ? JSON.stringify(log.before, null, 2)
                                        : '— [No prior state or initial creation]'}
                                    </pre>
                                  </div>

                                  {/* After */}
                                  <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200">
                                    <div className="text-[10px] font-bold uppercase text-emerald-800 mb-1.5 flex items-center justify-between">
                                      <span>AFTER</span>
                                      <span>Mutated State</span>
                                    </div>
                                    <pre className="text-[11px] text-emerald-950 overflow-x-auto whitespace-pre-wrap max-h-60 leading-relaxed">
                                      {log.after
                                        ? JSON.stringify(log.after, null, 2)
                                        : '— [Deleted / purged]'}
                                    </pre>
                                  </div>
                                </div>
                              </motion.div>
                            </td>
                          </tr>
                        )}
                      </AnimatePresence>
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-[#E7EAE6] flex items-center justify-between text-xs text-[#6B7770]">
            <div>
              Page <strong>{page}</strong> of <strong>{totalPages}</strong>
            </div>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 rounded-lg border border-[#E7EAE6] bg-[#F8F9F7] text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-[#E7EAE6] bg-[#F8F9F7] text-xs font-semibold disabled:opacity-40 cursor-pointer"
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
