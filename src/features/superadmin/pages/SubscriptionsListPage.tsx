import React, { useEffect, useState } from 'react';
import {
  CreditCard,
  Calendar,
  AlertCircle,
  Clock,
  CheckCircle2,
  XCircle,
  MoreVertical,
  RotateCw,
  Search,
  Bell,
  RefreshCw,
  Plus,
  DollarSign,
  TrendingUp,
  ShieldAlert,
} from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import StatCard from '../components/shared/StatCard';
import PlanBadge from '../components/shared/PlanBadge';
import StatusPill from '../components/shared/StatusPill';
import SendReminderModal from '../components/SendReminderModal';
import {
  subscriptionsService,
  type SubscriptionItem,
  type SubscriptionStats,
} from '../services/subscriptionsService';
import { useToast } from '../components/shared/Toast';

export default function SubscriptionsListPage() {
  const { addToast } = useToast();

  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [stats, setStats] = useState<SubscriptionStats>({
    mrr: 0,
    arr: 0,
    renewalsThisMonth: 0,
    expiringIn7Days: 0,
    expiredThisMonth: 0,
  });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filters & Tabs
  const [activeTab, setActiveTab] = useState<string>('all');
  const [planFilter, setPlanFilter] = useState<string>('');
  const [cycleFilter, setCycleFilter] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  // Modals state
  const [selectedSub, setSelectedSub] = useState<SubscriptionItem | null>(null);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [extendModalOpen, setExtendModalOpen] = useState(false);
  const [extendDays, setExtendDays] = useState(14);
  const [extendReason, setExtendReason] = useState('');
  const [changePlanModalOpen, setChangePlanModalOpen] = useState(false);
  const [newPlan, setNewPlan] = useState<'silver' | 'gold' | 'platinum'>('gold');
  const [changePlanReason, setChangePlanReason] = useState('');
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paymentRef, setPaymentRef] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchStats = async () => {
    try {
      const s = await subscriptionsService.getStats();
      setStats(s);
    } catch {
      // ignore
    }
  };

  const fetchSubscriptions = async () => {
    setLoading(true);
    try {
      const data = await subscriptionsService.list({
        status: activeTab === 'all' ? undefined : activeTab,
        planKey: planFilter || undefined,
        billingCycle: cycleFilter || undefined,
        search: search || undefined,
        page,
        limit: 15,
      });
      setSubscriptions(data?.items || (data as any)?.subscriptions || []);
      setTotal(data?.total ?? 0);
      setTotalPages(data?.totalPages ?? 1);
    } catch (err: any) {
      addToast('Failed to load subscriptions fleet', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    fetchSubscriptions();
  }, [activeTab, planFilter, cycleFilter, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchSubscriptions();
  };

  // Actions
  const handleRenew = async (sub: SubscriptionItem) => {
    if (!confirm(`Renew subscription for ${sub.companyName}? This adds a full billing cycle.`)) return;
    try {
      await subscriptionsService.renew(sub.id);
      addToast(`Subscription for ${sub.companyName} renewed!`, 'success');
      fetchSubscriptions();
      fetchStats();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to renew subscription', 'error');
    }
  };

  const handleExtendSubmit = async () => {
    if (!selectedSub) return;
    if (!extendReason.trim()) {
      addToast('A reason is mandatory for manual extensions', 'warning');
      return;
    }
    setActionLoading(true);
    try {
      await subscriptionsService.extend(selectedSub.id, extendDays, extendReason);
      addToast(`Extended subscription by ${extendDays} days for ${selectedSub.companyName}`, 'success');
      setExtendModalOpen(false);
      setExtendReason('');
      fetchSubscriptions();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to extend subscription', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleChangePlanSubmit = async () => {
    if (!selectedSub) return;
    setActionLoading(true);
    try {
      await subscriptionsService.changePlan(selectedSub.id, newPlan, changePlanReason);
      addToast(`Updated plan to ${newPlan.toUpperCase()} for ${selectedSub.companyName}`, 'success');
      setChangePlanModalOpen(false);
      setChangePlanReason('');
      fetchSubscriptions();
      fetchStats();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to change plan (downgrade check blocked)', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelSubmit = async () => {
    if (!selectedSub) return;
    if (!cancelReason.trim()) {
      addToast('Cancellation reason is required', 'warning');
      return;
    }
    setActionLoading(true);
    try {
      await subscriptionsService.cancel(selectedSub.id, cancelReason);
      addToast(`Subscription cancelled for ${selectedSub.companyName}`, 'info');
      setCancelModalOpen(false);
      setCancelReason('');
      fetchSubscriptions();
      fetchStats();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to cancel subscription', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleAutoRenew = async (sub: SubscriptionItem) => {
    try {
      await subscriptionsService.toggleAutoRenew(sub.id);
      addToast(`Toggled auto-renew for ${sub.companyName}`, 'info');
      fetchSubscriptions();
    } catch (err: any) {
      addToast('Failed to toggle auto-renew', 'error');
    }
  };

  const handleRecordPaymentSubmit = async () => {
    if (!selectedSub) return;
    if (paymentAmount <= 0) {
      addToast('Enter a valid payment amount', 'warning');
      return;
    }
    setActionLoading(true);
    try {
      await subscriptionsService.recordPayment(selectedSub.id, {
        amount: paymentAmount,
        method: paymentMethod,
        reference: paymentRef,
      });
      addToast(`Payment of ₹${paymentAmount.toLocaleString('en-IN')} recorded successfully!`, 'success');
      setPaymentModalOpen(false);
      setPaymentAmount(0);
      setPaymentRef('');
      fetchSubscriptions();
      fetchStats();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to record payment', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const formatLakh = (num?: number) => {
    return `₹${(num || 0).toLocaleString('en-IN')}`;
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      <PageHeader
        eyebrow="REVENUE & TIERS"
        title="Subscriptions Fleet"
        description="Monitor tenant billing cycles, enforce plan limits, record manual payments, and dispatch renewal reminders."
      />

      {/* TOP KPI CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          label="MONTHLY RECURRING (MRR)"
          value={formatLakh(stats.mrr)}
          icon={TrendingUp}
        />
        <StatCard
          label="ANNUAL RUN RATE (ARR)"
          value={formatLakh(stats.arr)}
          icon={DollarSign}
        />
        <StatCard
          label="RENEWALS THIS MONTH"
          value={stats.renewalsThisMonth}
          icon={Calendar}
        />
        <StatCard
          label="EXPIRING IN 7 DAYS"
          value={stats.expiringIn7Days}
          icon={AlertCircle}
        />
        <StatCard
          label="EXPIRED THIS MONTH"
          value={stats.expiredThisMonth}
          icon={Clock}
        />
      </div>

      {/* TABS & FILTERS */}
      <div className="bg-white rounded-2xl border border-[#E7EAE6] p-4 shadow-xs space-y-4">
        {/* Status Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[#E7EAE6]">
          {[
            { key: 'all', label: 'All Subscriptions' },
            { key: 'active', label: 'Active' },
            { key: 'trialing', label: 'Trialing' },
            { key: 'expiring', label: 'Expiring (≤15d)' },
            { key: 'grace', label: 'In Grace' },
            { key: 'expired', label: 'Expired' },
            { key: 'cancelled', label: 'Cancelled' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setPage(1);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                activeTab === tab.key
                  ? 'bg-[#0F2D2A] text-white shadow-xs'
                  : 'text-[#6B7770] hover:bg-gray-100 hover:text-[#14201C]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Filter controls */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <form onSubmit={handleSearchSubmit} className="flex-1 w-full relative">
            <Search className="w-4 h-4 text-[#6B7770] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by company name, slug, or admin email..."
              className="w-full text-xs rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] pl-10 pr-4 py-2.5 text-[#14201C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#52B183]/30 focus:border-[#3F9468]"
            />
          </form>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <select
              value={planFilter}
              onChange={(e) => {
                setPlanFilter(e.target.value);
                setPage(1);
              }}
              className="text-xs rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] px-3 py-2 text-[#14201C]"
            >
              <option value="">All Plans</option>
              <option value="silver">Silver</option>
              <option value="gold">Gold</option>
              <option value="platinum">Platinum</option>
            </select>

            <select
              value={cycleFilter}
              onChange={(e) => {
                setCycleFilter(e.target.value);
                setPage(1);
              }}
              className="text-xs rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] px-3 py-2 text-[#14201C]"
            >
              <option value="">All Cycles</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>

            <button
              type="button"
              onClick={fetchSubscriptions}
              className="p-2 text-[#6B7770] hover:text-[#14201C] hover:bg-gray-100 rounded-lg transition-colors"
              title="Refresh subscriptions"
            >
              <RotateCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* SUBSCRIPTIONS TABLE */}
      <div className="bg-white rounded-2xl border border-[#E7EAE6] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E7EAE6] text-[11px] font-semibold text-[#6B7770] uppercase tracking-wider bg-[#F8F9F7]/50">
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">Tier</th>
                <th className="py-3 px-4">Billing Cycle</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Valid Until</th>
                <th className="py-3 px-4">Auto-Renew</th>
                <th className="py-3 px-4">Seats / Usage</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAE6]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-sm text-[#6B7770]">
                    Loading subscription fleet...
                  </td>
                </tr>
              ) : !subscriptions || subscriptions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-sm text-[#6B7770]">
                    No subscriptions found for active criteria.
                  </td>
                </tr>
              ) : (
                (subscriptions || []).map((sub) => {
                  const days = sub.daysRemaining ?? (sub as any).daysLeft ?? 0;
                  const isExpiring = days <= 15 && days >= 0;
                  const isPast = days < 0;

                  return (
                    <tr key={sub.id} className="hover:bg-[#F8F9F7]/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#14201C]">{sub.companyName}</div>
                        <div className="text-[11px] text-[#6B7770] font-mono">{sub.adminEmail}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <PlanBadge plan={sub.planKey} />
                      </td>
                      <td className="py-3.5 px-4 capitalize text-[#14201C] font-medium">
                        {sub.billingCycle}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusPill status={sub.status} />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-[#14201C] font-medium">
                          {sub.endDate ? new Date(sub.endDate).toLocaleDateString('en-IN', {
                            timeZone: 'Asia/Kolkata',
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          }) : '—'}
                        </div>
                        <div className={`text-[10px] font-semibold ${isPast ? 'text-rose-600' : isExpiring ? 'text-amber-600' : 'text-[#6B7770]'}`}>
                          {isPast ? `${Math.abs(days)}d past` : `${days}d left`}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => handleToggleAutoRenew(sub)}
                          className={`text-xs font-semibold px-2 py-0.5 rounded-full border transition-colors ${
                            sub.autoRenew
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-gray-100 text-gray-600 border-gray-200'
                          }`}
                        >
                          {sub.autoRenew ? 'ON' : 'OFF'}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-[#6B7770]">
                        {sub.employeeCount || 0} / {sub.employeeLimit === -1 ? '∞' : sub.employeeLimit || 25}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* SEND REMINDER BUTTON */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSub(sub);
                              setReminderModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-[#0F2D2A] bg-[#52B183]/10 hover:bg-[#52B183]/20 transition-colors"
                            title="Send reminder notice now"
                          >
                            <Bell className="w-3.5 h-3.5 text-[#3F9468]" />
                          </button>

                          {/* RENEW */}
                          <button
                            type="button"
                            onClick={() => handleRenew(sub)}
                            className="px-2.5 py-1 text-xs font-medium text-[#3F9468] hover:bg-[#52B183]/10 rounded-lg transition-colors"
                            title="Renew 1 billing cycle"
                          >
                            Renew
                          </button>

                          {/* EXTEND */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSub(sub);
                              setExtendModalOpen(true);
                            }}
                            className="px-2.5 py-1 text-xs font-medium text-[#6B7770] hover:bg-gray-100 rounded-lg transition-colors"
                          >
                            Extend
                          </button>

                          {/* CHANGE PLAN */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSub(sub);
                              setNewPlan(sub.planKey);
                              setChangePlanModalOpen(true);
                            }}
                            className="px-2.5 py-1 text-xs font-medium text-[#6B7770] hover:bg-gray-100 rounded-lg transition-colors"
                          >
                            Plan
                          </button>

                          {/* RECORD PAYMENT */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSub(sub);
                              setPaymentAmount(sub.amount || 14990);
                              setPaymentModalOpen(true);
                            }}
                            className="px-2 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
                            title="Record manual invoice payment"
                          >
                            ₹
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

      {/* REMINDER MODAL */}
      {selectedSub && (
        <SendReminderModal
          isOpen={reminderModalOpen}
          onClose={() => setReminderModalOpen(false)}
          companyId={selectedSub.companyId}
          companyName={selectedSub.companyName}
          onSuccess={() => fetchSubscriptions()}
        />
      )}

      {/* EXTEND MODAL */}
      {extendModalOpen && selectedSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-[#E7EAE6] p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-serif font-bold text-[#14201C]">
              Extend Subscription: {selectedSub.companyName}
            </h3>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B7770] mb-1.5">
                Number of Days to Extend
              </label>
              <select
                value={extendDays}
                onChange={(e) => setExtendDays(parseInt(e.target.value, 10))}
                className="w-full text-sm rounded-xl border border-[#E7EAE6] px-3 py-2 text-[#14201C]"
              >
                <option value={7}>7 Days (1 Week)</option>
                <option value={14}>14 Days (2 Weeks)</option>
                <option value={30}>30 Days (1 Month)</option>
                <option value={60}>60 Days (2 Months)</option>
                <option value={90}>90 Days (3 Months)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B7770] mb-1.5">
                Mandatory Reason (Audit Logged)
              </label>
              <textarea
                rows={3}
                value={extendReason}
                onChange={(e) => setExtendReason(e.target.value)}
                placeholder="e.g. Granted courtesy extension pending bank transfer"
                className="w-full text-xs rounded-xl border border-[#E7EAE6] p-3 text-[#14201C]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setExtendModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-[#6B7770]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExtendSubmit}
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#52B183] rounded-xl hover:opacity-95"
              >
                {actionLoading ? 'Extending...' : 'Apply Extension'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHANGE PLAN MODAL */}
      {changePlanModalOpen && selectedSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-[#E7EAE6] p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-serif font-bold text-[#14201C]">
              Change Plan: {selectedSub.companyName}
            </h3>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B7770] mb-1.5">
                Select New Plan Tier
              </label>
              <select
                value={newPlan}
                onChange={(e) => setNewPlan(e.target.value as any)}
                className="w-full text-sm rounded-xl border border-[#E7EAE6] px-3 py-2 text-[#14201C]"
              >
                <option value="silver">Silver Tier (up to 25 employees)</option>
                <option value="gold">Gold Tier (up to 150 employees)</option>
                <option value="platinum">Platinum Tier (Unlimited)</option>
              </select>
            </div>

            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>Downgrade Safety Check:</strong> If downgrading, the system validates current employee count against the target tier limit and blocks if exceeded.
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B7770] mb-1.5">
                Reason / Note
              </label>
              <input
                type="text"
                value={changePlanReason}
                onChange={(e) => setChangePlanReason(e.target.value)}
                placeholder="e.g. Upgraded to Gold tier on request"
                className="w-full text-xs rounded-xl border border-[#E7EAE6] px-3 py-2 text-[#14201C]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setChangePlanModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-[#6B7770]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleChangePlanSubmit}
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#52B183] rounded-xl hover:opacity-95"
              >
                {actionLoading ? 'Updating...' : 'Update Plan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RECORD PAYMENT MODAL */}
      {paymentModalOpen && selectedSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-[#E7EAE6] p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-serif font-bold text-[#14201C]">
              Record Manual Payment: {selectedSub.companyName}
            </h3>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B7770] mb-1.5">
                Payment Amount (INR)
              </label>
              <input
                type="number"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(parseInt(e.target.value, 10) || 0)}
                className="w-full text-sm rounded-xl border border-[#E7EAE6] px-3 py-2 text-[#14201C]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B7770] mb-1.5">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full text-xs rounded-xl border border-[#E7EAE6] px-3 py-2 text-[#14201C]"
                >
                  <option value="UPI">UPI</option>
                  <option value="CARD">Debit / Credit Card</option>
                  <option value="NETBANKING">Net Banking / NEFT</option>
                  <option value="MANUAL">Cash / Cheque</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B7770] mb-1.5">
                  UTR / Reference No
                </label>
                <input
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="e.g. UTR12345678"
                  className="w-full text-xs rounded-xl border border-[#E7EAE6] px-3 py-2 text-[#14201C]"
                />
              </div>
            </div>

            <p className="text-[11px] text-[#6B7770]">
              Generates a GST compliant invoice record with 18% tax calculation, appends to subscription history, and reactivates account if currently in grace or expired.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPaymentModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-[#6B7770]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRecordPaymentSubmit}
                disabled={actionLoading}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#52B183] rounded-xl hover:opacity-95"
              >
                {actionLoading ? 'Recording...' : 'Record Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
