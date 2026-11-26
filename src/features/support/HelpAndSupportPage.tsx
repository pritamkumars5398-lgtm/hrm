import { useEffect, useState } from 'react';
import {
  LifeBuoy,
  Plus,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertCircle,
  Send,
  X,
  FileText,
  User,
  ShieldAlert,
} from 'lucide-react';
import {
  tenantTicketsService,
  type SupportTicket,
  type CreateTicketPayload,
} from '@/services/tenantTicketsService';
import Button from '@/shared/components/Button';

export default function HelpAndSupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // New Ticket Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [newTicket, setNewTicket] = useState<CreateTicketPayload>({
    subject: '',
    category: 'Technical',
    priority: 'medium',
    description: '',
  });

  // Conversation Drawer State
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);

  // Feedback Notification
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const data = await tenantTicketsService.getMyTickets();
      setTickets(data);
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicket.subject.trim() || !newTicket.description.trim()) {
      setFeedback({ type: 'error', message: 'Subject and description are required.' });
      return;
    }

    try {
      setCreateSubmitting(true);
      const created = await tenantTicketsService.createTicket(newTicket);
      setCreateModalOpen(false);
      setNewTicket({
        subject: '',
        category: 'Technical',
        priority: 'medium',
        description: '',
      });
      setFeedback({
        type: 'success',
        message: `Support ticket #${created.ticketNo} created successfully.`,
      });
      await fetchTickets();
      setSelectedTicket(created);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to create ticket.' });
    } finally {
      setCreateSubmitting(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;

    try {
      setReplySubmitting(true);
      const updated = await tenantTicketsService.replyTicket(selectedTicket.id, replyText.trim());
      setReplyText('');
      setSelectedTicket(updated);
      await fetchTickets();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to send reply.' });
    } finally {
      setReplySubmitting(false);
    }
  };

  const filteredTickets = tickets.filter((t) => {
    if (statusFilter === 'all') return true;
    return t.status === statusFilter;
  });

  const PRIORITY_BADGES: Record<string, string> = {
    urgent: 'bg-rose-100 text-rose-800 border-rose-200',
    high: 'bg-amber-100 text-amber-800 border-amber-200',
    medium: 'bg-blue-100 text-blue-800 border-blue-200',
    low: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  const STATUS_BADGES: Record<string, string> = {
    open: 'bg-blue-50 text-blue-700 border-blue-200',
    in_progress: 'bg-amber-50 text-amber-700 border-amber-200',
    waiting: 'bg-purple-50 text-purple-700 border-purple-200',
    resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    closed: 'bg-slate-50 text-slate-600 border-slate-200',
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Toast Feedback */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between text-sm font-medium shadow-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 size={18} className="text-emerald-600" />
            ) : (
              <AlertCircle size={18} className="text-rose-600" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-xs opacity-60 hover:opacity-100 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold tracking-widest uppercase text-muted-deep mb-1">
            CUSTOMER ASSISTANCE
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
            Help & Support
          </h1>
          <p className="text-sm text-muted mt-1">
            Submit service requests, report system anomalies, or track inquiries with our technical team.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => setCreateModalOpen(true)}
          className="text-xs font-bold"
        >
          <Plus size={15} className="mr-1" /> New Support Ticket
        </Button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        {['all', 'open', 'in_progress', 'resolved', 'closed'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-lg border font-semibold capitalize transition-all cursor-pointer ${
              statusFilter === st
                ? 'bg-pine text-white border-pine shadow-xs'
                : 'bg-surface text-muted border-hairline hover:border-hairline-strong'
            }`}
          >
            {st.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Tickets List */}
      <div className="rounded-2xl border border-hairline bg-surface shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-4 animate-pulse">
            <div className="h-10 bg-slate-200 rounded" />
            <div className="h-10 bg-slate-200 rounded" />
            <div className="h-10 bg-slate-200 rounded" />
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="py-16 text-center text-muted">
            <LifeBuoy className="mx-auto size-12 text-muted/40 mb-3" />
            <p className="text-base font-semibold text-ink">No support tickets found</p>
            <p className="text-xs text-muted mt-1">
              Have a question or encountering an issue? Open a ticket to receive assistance from our engineering and billing staff.
            </p>
            <button
              onClick={() => setCreateModalOpen(true)}
              className="mt-4 px-4 py-2 bg-pine text-white rounded-xl text-xs font-bold hover:bg-pine-deep cursor-pointer"
            >
              Open Ticket
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-hairline bg-wash/40 text-muted uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">Ticket</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date Raised</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filteredTickets.map((t) => (
                  <tr
                    key={t.id}
                    className="hover:bg-wash/60 transition-colors cursor-pointer"
                    onClick={() => setSelectedTicket(t)}
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-ink">
                      {t.ticketNo}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-ink max-w-xs truncate">
                      {t.subject}
                    </td>
                    <td className="py-3.5 px-4 text-muted">
                      {t.category}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                          PRIORITY_BADGES[t.priority.toLowerCase()] || PRIORITY_BADGES.medium
                        }`}
                      >
                        {t.priority}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                          STATUS_BADGES[t.status.toLowerCase()] || STATUS_BADGES.open
                        }`}
                      >
                        {t.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-muted">
                      {new Date(t.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTicket(t);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-hairline bg-surface hover:bg-wash text-[11px] font-bold text-pine transition-colors cursor-pointer"
                      >
                        <MessageSquare size={13} /> View Thread ({t.messages?.length || 0})
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* New Ticket Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-surface border border-hairline p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <h3 className="font-display text-lg font-semibold text-ink flex items-center gap-2">
                <LifeBuoy size={18} className="text-pine" /> Create Support Ticket
              </h3>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="text-muted hover:text-ink text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTicket} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-ink mb-1">
                  Subject *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. November statutory deductions mismatch in payslips"
                  value={newTicket.subject}
                  onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })}
                  className="w-full text-xs rounded-xl border border-hairline p-2.5 focus:outline-none focus:ring-2 focus:ring-pine/30 bg-surface"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    Category
                  </label>
                  <select
                    value={newTicket.category}
                    onChange={(e) => setNewTicket({ ...newTicket, category: e.target.value })}
                    className="w-full text-xs rounded-xl border border-hairline p-2.5 focus:outline-none focus:ring-2 focus:ring-pine/30 bg-surface"
                  >
                    <option value="Technical">Technical</option>
                    <option value="Billing">Billing</option>
                    <option value="Account">Account Access</option>
                    <option value="Feature request">Feature Request</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    Priority
                  </label>
                  <select
                    value={newTicket.priority}
                    onChange={(e) => setNewTicket({ ...newTicket, priority: e.target.value })}
                    className="w-full text-xs rounded-xl border border-hairline p-2.5 focus:outline-none focus:ring-2 focus:ring-pine/30 bg-surface"
                  >
                    <option value="low">Low (General guidance)</option>
                    <option value="medium">Medium (Standard request)</option>
                    <option value="high">High (Workflow impacted)</option>
                    <option value="urgent">Urgent (System blocker)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">
                  Detailed Description *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Provide complete steps, employee IDs affected, or screenshots describing what occurred..."
                  value={newTicket.description}
                  onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
                  className="w-full text-xs rounded-xl border border-hairline p-3 focus:outline-none focus:ring-2 focus:ring-pine/30 bg-surface"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-hairline">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setCreateModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={createSubmitting}>
                  {createSubmitting ? 'Submitting...' : 'Open Support Ticket'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Conversation Thread Drawer */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/30 backdrop-blur-xs">
          <div className="w-full max-w-xl h-full bg-surface shadow-2xl border-l border-hairline flex flex-col animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="p-5 border-b border-hairline flex items-start justify-between bg-wash/40">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-muted bg-surface px-2 py-0.5 rounded border border-hairline">
                    {selectedTicket.ticketNo}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                      STATUS_BADGES[selectedTicket.status.toLowerCase()] || STATUS_BADGES.open
                    }`}
                  >
                    {selectedTicket.status.replace('_', ' ')}
                  </span>
                </div>
                <h3 className="font-display text-base font-semibold text-ink mt-2">
                  {selectedTicket.subject}
                </h3>
                <p className="text-xs text-muted mt-0.5">
                  Category: {selectedTicket.category} • Priority: {selectedTicket.priority}
                </p>
              </div>
              <button
                onClick={() => setSelectedTicket(null)}
                className="p-1 text-muted hover:text-ink cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Conversation Messages */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Original ticket issue */}
              {selectedTicket.description && (
                <div className="p-3.5 rounded-xl border border-hairline bg-wash/30 text-xs">
                  <div className="flex items-center justify-between text-muted mb-1 text-[11px]">
                    <span className="font-bold text-ink">Original Ticket Description</span>
                    <span>
                      {new Date(selectedTicket.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-ink leading-relaxed whitespace-pre-line">
                    {selectedTicket.description}
                  </p>
                </div>
              )}

              {/* Message thread */}
              {selectedTicket.messages?.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-3.5 rounded-xl text-xs space-y-1 ${
                    msg.isStaff
                      ? 'border border-emerald-200 bg-emerald-50/60 ml-4'
                      : 'border border-hairline bg-surface mr-4'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-1.5 font-bold">
                      {msg.isStaff ? (
                        <>
                          <span className="text-emerald-700">★ Keystone Support</span>
                          <span className="text-muted font-normal">({msg.senderName})</span>
                        </>
                      ) : (
                        <span className="text-ink">{msg.senderName}</span>
                      )}
                    </div>
                    <span className="text-muted text-[10px]">
                      {new Date(msg.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-ink leading-relaxed whitespace-pre-line pt-1">
                    {msg.text}
                  </p>
                </div>
              ))}
            </div>

            {/* Reply Composer */}
            <div className="p-4 border-t border-hairline bg-wash/20">
              <form onSubmit={handleSendReply} className="space-y-3">
                <textarea
                  rows={3}
                  placeholder="Type your response to the support team..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="w-full text-xs rounded-xl border border-hairline p-3 focus:outline-none focus:ring-2 focus:ring-pine/30 bg-surface"
                />
                <div className="flex justify-between items-center">
                  <span className="text-[11px] text-muted">
                    Support responses typically arrive within 4 hours during business days.
                  </span>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={replySubmitting || !replyText.trim()}
                    className="text-xs font-bold"
                  >
                    <Send size={13} className="mr-1" />
                    {replySubmitting ? 'Sending...' : 'Send Reply'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

