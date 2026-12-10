import React, { useEffect, useState } from 'react';
import {
  Bell,
  Clock,
  Send,
  RotateCw,
  Search,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import PlanBadge from '../components/shared/PlanBadge';
import StatusPill from '../components/shared/StatusPill';
import SendReminderModal from '../components/SendReminderModal';
import {
  subscriptionsService,
  type SubscriptionItem,
} from '../services/subscriptionsService';
import { useToast } from '../components/shared/Toast';

export default function ExpiringSubscriptionsPage() {
  const { addToast } = useToast();

  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');

  // Modals
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [singleTargetCompany, setSingleTargetCompany] = useState<{ id: string; name: string } | null>(null);

  const fetchExpiring = async () => {
    setLoading(true);
    try {
      const data = await subscriptionsService.list({
        status: 'expiring',
        search: search || undefined,
        limit: 50,
      });
      setSubscriptions(data?.items || (data as any)?.subscriptions || []);
      setSelectedIds([]);
    } catch {
      addToast('Failed to load expiring subscriptions', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpiring();
  }, []);

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(subscriptions.map((s) => s.companyId));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (companyId: string) => {
    setSelectedIds((prev) =>
      prev.includes(companyId) ? prev.filter((id) => id !== companyId) : [...prev, companyId],
    );
  };

  const handleRenew = async (sub: SubscriptionItem) => {
    try {
      await subscriptionsService.renew(sub.id);
      addToast(`Renewed subscription for ${sub.companyName}!`, 'success');
      fetchExpiring();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to renew', 'error');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          eyebrow="EXPIRING SOON"
          title="Subscriptions Expiring (≤15 Days)"
          description="Accounts reaching trial completion or payment renewal within 15 days. Dispatch single or bulk Email & WhatsApp reminders."
        />

        {selectedIds.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setSingleTargetCompany(null);
              setReminderModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#52B183] to-[#3A8A55] shadow-sm hover:opacity-95 flex items-center gap-2 self-start sm:self-auto"
          >
            <Send className="w-3.5 h-3.5" />
            Bulk Send Reminder ({selectedIds.length} selected)
          </button>
        )}
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="bg-white rounded-2xl border border-[#E7EAE6] p-4 shadow-xs flex items-center justify-between gap-4">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-[#6B7770] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchExpiring()}
            placeholder="Search expiring accounts by company name or admin email..."
            className="w-full text-xs rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] pl-10 pr-4 py-2.5 text-[#14201C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#52B183]/30"
          />
        </div>

        <button
          type="button"
          onClick={fetchExpiring}
          className="p-2 text-[#6B7770] hover:text-[#14201C] hover:bg-gray-100 rounded-lg transition-colors"
          title="Refresh"
        >
          <RotateCw className="w-4 h-4" />
        </button>
      </div>

      {/* EXPIRING TABLE */}
      <div className="bg-white rounded-2xl border border-[#E7EAE6] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E7EAE6] text-[11px] font-semibold text-[#6B7770] uppercase tracking-wider bg-[#F8F9F7]/50">
                <th className="py-3 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={
                      (subscriptions || []).length > 0 &&
                      selectedIds.length === (subscriptions || []).length
                    }
                    onChange={handleSelectAll}
                    className="rounded text-[#52B183] focus:ring-[#52B183]"
                  />
                </th>
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">Current Plan</th>
                <th className="py-3 px-4">Expiration Date</th>
                <th className="py-3 px-4">Time Remaining</th>
                <th className="py-3 px-4">Auto-Renew</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAE6]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-[#6B7770]">
                    Loading expiring subscriptions...
                  </td>
                </tr>
              ) : !subscriptions || subscriptions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-[#6B7770]">
                    No accounts currently expiring in the next 15 days.
                  </td>
                </tr>
              ) : (
                (subscriptions || []).map((sub) => {
                  const isChecked = selectedIds.includes(sub.companyId);
                  const days = sub.daysRemaining ?? (sub as any).daysLeft ?? 0;

                  return (
                    <tr
                      key={sub.id}
                      className={`hover:bg-[#F8F9F7]/70 transition-colors ${
                        isChecked ? 'bg-[#52B183]/5' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleSelect(sub.companyId)}
                          className="rounded text-[#52B183] focus:ring-[#52B183]"
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#14201C]">{sub.companyName}</div>
                        <div className="text-[11px] text-[#6B7770] font-mono">{sub.adminEmail}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <PlanBadge plan={sub.planKey} />
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#14201C]">
                        {new Date(sub.endDate).toLocaleDateString('en-IN', {
                          timeZone: 'Asia/Kolkata',
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                          <Clock className="w-3 h-3 text-amber-600" />
                          {days === 0 ? 'Today' : `${days} days left`}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${sub.autoRenew ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                          {sub.autoRenew ? 'ON' : 'OFF'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSingleTargetCompany({ id: sub.companyId, name: sub.companyName });
                              setReminderModalOpen(true);
                            }}
                            className="px-2.5 py-1 text-xs font-semibold text-[#0F2D2A] bg-white border border-[#E7EAE6] rounded-lg hover:bg-gray-50 transition-colors shadow-2xs flex items-center gap-1"
                          >
                            <Bell className="w-3 h-3 text-[#3F9468]" />
                            Send Reminder
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRenew(sub)}
                            className="px-2.5 py-1 text-xs font-semibold text-white bg-[#52B183] rounded-lg hover:opacity-95 transition-opacity"
                          >
                            Renew
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SEND REMINDER MODAL (HANDLES SINGLE & BULK) */}
      <SendReminderModal
        isOpen={reminderModalOpen}
        onClose={() => setReminderModalOpen(false)}
        companyId={singleTargetCompany?.id}
        companyName={singleTargetCompany?.name}
        companyIds={!singleTargetCompany ? selectedIds : undefined}
        onSuccess={() => fetchExpiring()}
      />
    </div>
  );
}
