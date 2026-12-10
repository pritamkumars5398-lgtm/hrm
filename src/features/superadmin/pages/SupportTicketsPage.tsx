import React, { useEffect, useState, useMemo } from 'react';
import {
  Headphones,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Lock,
  Send,
  Paperclip,
  Clock,
  Building2,
  User,
  AlertCircle,
  MessageSquare,
  Sparkles,
  ChevronRight,
  Shield,
} from 'lucide-react';
import { supportService, type SupportTicket, type TicketStatsResponse } from '../services/supportService';
import { useToast } from '../components/shared/Toast';
import StatCard from '../components/shared/StatCard';
import StatusPill from '../components/shared/StatusPill';
import EmptyState from '../components/shared/EmptyState';
import { formatDateTimeIST } from '../utils/formatters';

const CANNED_REPLIES = [
  {
    title: 'Acknowledge Receipt',
    text: 'Hello, thank you for reaching out to Keystone Support. We have received your ticket and our engineering team is actively investigating the issue. We will update you shortly.',
  },
  {
    title: 'Need More Details',
    text: 'Hi there, to help us isolate this issue quickly, could you please provide us with a screenshot of the error, the browser version used, and steps to reproduce?',
  },
  {
    title: 'Resolution Complete',
    text: 'Hello, the reported issue has now been resolved on our servers. Please refresh your workspace and let us know if everything is working as expected.',
  },
  {
    title: 'Billing Inquiry',
    text: 'Hi, thank you for contacting billing support. We have verified your account ledger and GST invoice details. Please review your updated invoices tab.',
  },
];

export default function SupportTicketsPage() {
  const { addToast } = useToast();

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [stats, setStats] = useState<TicketStatsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Composer
  const [replyText, setReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedStatusOnReply, setSelectedStatusOnReply] = useState<string>('');

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [statsRes, listRes] = await Promise.all([
        supportService.getStats(),
        supportService.getTickets({
          status: statusFilter,
          priority: priorityFilter,
          category: categoryFilter,
          search: searchQuery,
          limit: 100,
        }),
      ]);
      setStats(statsRes);
      setTickets(listRes.items);
      if (listRes.items.length > 0 && !selectedTicketId) {
        setSelectedTicketId(listRes.items[0].id);
      }
    } catch (err: any) {
      addToast(err?.response?.data?.message || err.message || 'Failed to load tickets', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, priorityFilter, categoryFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const selectedTicket = useMemo(() => {
    return tickets.find((t) => t.id === selectedTicketId) || null;
  }, [tickets, selectedTicketId]);

  const handleSendReply = async () => {
    if (!selectedTicket || !replyText.trim()) return;
    setIsSubmitting(true);
    try {
      const updated = await supportService.replyTicket(selectedTicket.id, {
        text: replyText.trim(),
        isInternalNote,
        status: selectedStatusOnReply || undefined,
      });

      // Update state
      setTickets((prev) =>
        prev.map((t) => (t.id === updated.id ? { ...updated, company: t.company } : t)),
      );
      setReplyText('');
      setSelectedStatusOnReply('');
      addToast(
        isInternalNote ? 'Internal note added (confidential)' : 'Reply sent to customer workspace',
        'success',
      );
    } catch (err: any) {
      addToast(err?.response?.data?.message || err.message || 'Failed to send reply', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!selectedTicket) return;
    try {
      const updated = await supportService.updateTicket(selectedTicket.id, {
        status: newStatus,
      });
      setTickets((prev) =>
        prev.map((t) => (t.id === updated.id ? { ...updated, company: t.company } : t)),
      );
      addToast(`Ticket status updated to ${newStatus}`, 'success');
    } catch (err: any) {
      addToast(err?.response?.data?.message || err.message || 'Failed to update status', 'error');
    }
  };

  const handlePriorityChange = async (newPriority: string) => {
    if (!selectedTicket) return;
    try {
      const updated = await supportService.updateTicket(selectedTicket.id, {
        priority: newPriority,
      });
      setTickets((prev) =>
        prev.map((t) => (t.id === updated.id ? { ...updated, company: t.company } : t)),
      );
      addToast(`Priority changed to ${newPriority}`, 'success');
    } catch (err: any) {
      addToast(err?.response?.data?.message || err.message || 'Failed to update priority', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B7770]">
          CUSTOMER SERVICE & TICKETING
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14201C] mt-1">
          Support Tickets Queue
        </h1>
        <p className="text-xs text-[#6B7770] mt-1">
          Multi-tenant inbound customer requests, staff resolution timeline, and internal engineering notes.
        </p>
      </div>

      {/* KPI Stats */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Active Open"
            value={stats.activeOpenTotal}
            icon={Headphones}
            iconColor="text-rose-700"
            iconBg="bg-rose-50 border-rose-100"
            subtitle={`${stats.urgent} urgent escalation${stats.urgent === 1 ? '' : 's'}`}
          />
          <StatCard
            label="In Progress"
            value={stats.inProgress}
            icon={Clock}
            iconColor="text-blue-700"
            iconBg="bg-blue-50 border-blue-100"
            subtitle="Staff assigned"
          />
          <StatCard
            label="Waiting On Customer"
            value={stats.waiting}
            icon={MessageSquare}
            iconColor="text-amber-700"
            iconBg="bg-amber-50 border-amber-100"
            subtitle="Pending client feedback"
          />
          <StatCard
            label="Resolved"
            value={stats.resolved + stats.closed}
            icon={CheckCircle2}
            iconColor="text-[#3A8A55]"
            iconBg="bg-emerald-50 border-emerald-100"
            subtitle="Historical resolutions"
          />
        </div>
      )}

      {/* Split Inbox Layout */}
      <div className="bg-white rounded-3xl border border-[#E7EAE6] shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[680px]">
        {/* Left Column: Ticket List */}
        <div className="lg:col-span-5 border-r border-[#E7EAE6] flex flex-col bg-[#F8F9F7]/40">
          {/* Search & Status Filters */}
          <div className="p-4 border-b border-[#E7EAE6] space-y-3 bg-white">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7770]" />
              <input
                type="text"
                placeholder="Search ticket #, subject, text..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30 focus:border-[#3A8A55]"
              />
            </form>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'all', label: 'All' },
                { key: 'open', label: 'Open' },
                { key: 'in_progress', label: 'In Progress' },
                { key: 'waiting', label: 'Waiting' },
                { key: 'resolved', label: 'Resolved' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tracking-tight transition-colors cursor-pointer ${
                    statusFilter === tab.key
                      ? 'bg-[#0F2D2A] text-white'
                      : 'bg-[#F8F9F7] text-[#6B7770] hover:bg-gray-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#6B7770] pt-1">
              <div className="flex items-center gap-2">
                <span>Priority:</span>
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="bg-transparent font-semibold text-[#14201C] outline-none cursor-pointer"
                >
                  <option value="all">All Priorities</option>
                  <option value="urgent">Urgent</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span>Category:</span>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="bg-transparent font-semibold text-[#14201C] outline-none cursor-pointer"
                >
                  <option value="all">All Categories</option>
                  <option value="Billing">Billing</option>
                  <option value="Technical">Technical</option>
                  <option value="Account">Account</option>
                  <option value="Feature request">Feature</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
          </div>

          {/* Ticket Item Cards */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#E7EAE6]">
            {isLoading ? (
              <div className="p-8 text-center text-xs text-[#6B7770]">Loading tickets...</div>
            ) : tickets.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#6B7770]">No tickets match the selected filters.</div>
            ) : (
              tickets.map((t) => {
                const isSelected = t.id === selectedTicketId;
                const isUrgent = t.priority === 'urgent';
                return (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTicketId(t.id)}
                    className={`p-4 transition-colors cursor-pointer flex flex-col gap-1.5 ${
                      isSelected
                        ? 'bg-emerald-50/70 border-l-4 border-l-[#52B183]'
                        : 'bg-white hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#0F2D2A]">
                          {t.ticketNo}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                            isUrgent
                              ? 'bg-rose-100 text-rose-800'
                              : t.priority === 'high'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {t.priority}
                        </span>
                      </div>
                      <StatusPill status={t.status} />
                    </div>

                    <div className="text-xs font-bold text-[#14201C] line-clamp-1">
                      {t.subject}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#6B7770] pt-1">
                      <div className="flex items-center gap-1.5 truncate max-w-[200px]">
                        <Building2 className="w-3 h-3 shrink-0" />
                        <span className="truncate">{t.company.name}</span>
                      </div>
                      <span className="shrink-0">{formatDateTimeIST(t.updatedAt)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Ticket Conversation Pane */}
        <div className="lg:col-span-7 flex flex-col h-full bg-white">
          {selectedTicket ? (
            <>
              {/* Ticket Top Bar */}
              <div className="p-5 border-b border-[#E7EAE6] bg-[#F8F9F7]/60 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#0F2D2A]">
                        {selectedTicket.ticketNo}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold border border-emerald-200">
                        {selectedTicket.category}
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-[#14201C] mt-1">
                      {selectedTicket.subject}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedTicket.status !== 'resolved' && (
                      <button
                        onClick={() => handleStatusChange('resolved')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Resolve
                      </button>
                    )}
                    {selectedTicket.status !== 'closed' ? (
                      <button
                        onClick={() => handleStatusChange('closed')}
                        className="px-3 py-1.5 rounded-xl border border-[#E7EAE6] bg-white hover:bg-gray-50 text-xs font-semibold text-[#14201C] transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Close
                      </button>
                    ) : (
                      <button
                        onClick={() => handleStatusChange('open')}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reopen
                      </button>
                    )}
                  </div>
                </div>

                {/* Company & Meta details row */}
                <div className="flex flex-wrap items-center gap-y-2 gap-x-4 text-xs text-[#6B7770] pt-1">
                  <div className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-[#3A8A55]" />
                    <strong className="text-[#14201C]">{selectedTicket.company.name}</strong>
                  </div>
                  <div>•</div>
                  <div className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    <span>Raised by: </span>
                    <strong className="text-[#14201C]">
                      {selectedTicket.raisedByName || selectedTicket.raisedByEmail || 'Company Admin'}
                    </strong>
                  </div>
                  <div>•</div>
                  <div className="flex items-center gap-1.5">
                    <span>Priority:</span>
                    <select
                      value={selectedTicket.priority}
                      onChange={(e) => handlePriorityChange(e.target.value)}
                      className="font-bold text-[#14201C] bg-white border border-[#E7EAE6] rounded-md px-1.5 py-0.5 text-xs outline-none cursor-pointer"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Message Thread */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4 max-h-[460px]">
                {selectedTicket.messages.map((msg, idx) => {
                  const isStaff = msg.isStaff;
                  const isInternal = msg.isInternalNote;

                  if (isInternal) {
                    return (
                      <div
                        key={msg.id || idx}
                        className="rounded-2xl border-2 border-amber-300 bg-amber-50/80 p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2 font-bold text-amber-900">
                            <Lock className="w-3.5 h-3.5 text-amber-700" />
                            <span>INTERNAL NOTE — NOT VISIBLE TO CUSTOMER</span>
                          </div>
                          <span className="text-[11px] text-amber-700">
                            {formatDateTimeIST(msg.createdAt)}
                          </span>
                        </div>
                        <div className="text-xs text-amber-950 whitespace-pre-wrap leading-relaxed">
                          {msg.text}
                        </div>
                        <div className="text-[11px] text-amber-800 font-semibold pt-1">
                          Added by {msg.senderName}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id || idx}
                      className={`flex flex-col ${isStaff ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl p-4 shadow-sm border ${
                          isStaff
                            ? 'bg-emerald-50/90 border-emerald-200 text-[#0F2D2A]'
                            : 'bg-white border-[#E7EAE6] text-[#14201C]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-4 mb-2 pb-1.5 border-b border-black/5 text-xs">
                          <span className="font-bold">
                            {msg.senderName} {isStaff && <span className="text-[10px] text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded ml-1">Staff</span>}
                          </span>
                          <span className="text-[11px] text-[#6B7770]">
                            {formatDateTimeIST(msg.createdAt)}
                          </span>
                        </div>
                        <div className="text-xs whitespace-pre-wrap leading-relaxed">
                          {msg.text}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Composer Box */}
              <div className="p-4 border-t border-[#E7EAE6] bg-[#F8F9F7] space-y-3">
                {/* Mode Selector and Canned Responses */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsInternalNote(false)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        !isInternalNote
                          ? 'bg-[#3A8A55] text-white shadow-xs'
                          : 'bg-white text-[#6B7770] border border-[#E7EAE6]'
                      }`}
                    >
                      Reply to Customer
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsInternalNote(true)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        isInternalNote
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'bg-white text-[#6B7770] border border-[#E7EAE6]'
                      }`}
                    >
                      <Lock className="w-3 h-3" />
                      Internal Note
                    </button>
                  </div>

                  {!isInternalNote && (
                    <select
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val) setReplyText(val);
                      }}
                      className="text-xs text-[#6B7770] bg-white border border-[#E7EAE6] rounded-xl px-2.5 py-1.5 outline-none cursor-pointer"
                      defaultValue=""
                    >
                      <option value="" disabled>
                        Insert Canned Reply...
                      </option>
                      {CANNED_REPLIES.map((c) => (
                        <option key={c.title} value={c.text}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {isInternalNote && (
                  <div className="text-[11px] font-semibold text-amber-800 bg-amber-100/80 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-700" />
                    <span>This note is internal only. Customer will NOT see this or receive an email notification.</span>
                  </div>
                )}

                <textarea
                  rows={4}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={
                    isInternalNote
                      ? 'Write a private internal note for platform support/engineering...'
                      : 'Type your message to the customer workspace admin (notifies via email)...'
                  }
                  className="w-full p-3 rounded-2xl border border-[#E7EAE6] text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30 focus:border-[#3A8A55] leading-relaxed"
                />

                <div className="flex items-center justify-between">
                  <div className="text-[11px] text-[#6B7770]">
                    Press <strong>Send</strong> to dispatch.
                  </div>

                  <button
                    type="button"
                    disabled={isSubmitting || !replyText.trim()}
                    onClick={handleSendReply}
                    className={`px-5 py-2 rounded-xl text-xs font-bold text-white transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 ${
                      isInternalNote
                        ? 'bg-amber-600 hover:bg-amber-700 shadow-sm'
                        : 'bg-gradient-to-r from-[#52B183] to-[#3A8A55] hover:opacity-95 shadow-sm'
                    }`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    {isSubmitting
                      ? 'Sending...'
                      : isInternalNote
                        ? 'Save Internal Note'
                        : 'Send Reply'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8">
              <EmptyState
                icon={Headphones}
                title="No Ticket Selected"
                description="Choose a support ticket from the inbox on the left to review the conversation or reply."
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

