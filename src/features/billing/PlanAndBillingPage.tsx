import { useEffect, useState } from 'react';
import {
  CreditCard,
  ShieldCheck,
  Download,
  Clock,
  Sparkles,
  TrendingUp,
  RefreshCw,
  Users,
  HardDrive,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  FileText,
} from 'lucide-react';
import {
  tenantBillingService,
  type BillingSummary,
} from '@/services/tenantBillingService';
import Button from '@/shared/components/Button';

export default function PlanAndBillingPage() {
  const [data, setData] = useState<BillingSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // Upgrade Modal State
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [targetPlan, setTargetPlan] = useState<'gold' | 'platinum'>('gold');
  const [upgradeNotes, setUpgradeNotes] = useState('');
  const [upgradeSubmitting, setUpgradeSubmitting] = useState(false);

  // Renewal Modal State
  const [renewalModalOpen, setRenewalModalOpen] = useState(false);
  const [renewalNotes, setRenewalNotes] = useState('');
  const [renewalSubmitting, setRenewalSubmitting] = useState(false);

  // Toast / feedback message
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchBilling = async () => {
    try {
      setLoading(true);
      const res = await tenantBillingService.getBillingSummary();
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBilling();
  }, []);

  const handleDownloadPdf = async (invId: string, invNo: string) => {
    try {
      setDownloadingId(invId);
      await tenantBillingService.downloadInvoicePdf(invId, invNo);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to download invoice.' });
    } finally {
      setDownloadingId(null);
    }
  };

  const handleUpgradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setUpgradeSubmitting(true);
      const res = await tenantBillingService.requestUpgrade(targetPlan, upgradeNotes);
      setUpgradeModalOpen(false);
      setUpgradeNotes('');
      setFeedback({ type: 'success', message: res.message });
      fetchBilling();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to request upgrade.' });
    } finally {
      setUpgradeSubmitting(false);
    }
  };

  const handleRenewalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setRenewalSubmitting(true);
      const res = await tenantBillingService.requestRenewal(renewalNotes);
      setRenewalModalOpen(false);
      setRenewalNotes('');
      setFeedback({ type: 'success', message: res.message });
      fetchBilling();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Failed to request renewal.' });
    } finally {
      setRenewalSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 w-64 bg-slate-200 rounded-lg" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-64 bg-slate-200 rounded-2xl lg:col-span-1" />
          <div className="h-64 bg-slate-200 rounded-2xl lg:col-span-2" />
        </div>
        <div className="h-72 bg-slate-200 rounded-2xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center text-rose-900">
        <AlertCircle className="mx-auto size-10 text-rose-600 mb-3" />
        <h3 className="font-display text-lg font-semibold">Unable to load billing data</h3>
        <p className="mt-1 text-sm text-rose-700">Please try refreshing or contact your workspace administrator.</p>
        <button
          onClick={fetchBilling}
          className="mt-4 px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const { company, subscription, plan, usage, invoices } = data;
  const planKey = company.plan.toLowerCase();

  const PLAN_STYLES: Record<string, { gradient: string; badgeBg: string; border: string }> = {
    platinum: {
      gradient: 'from-purple-900 via-indigo-900 to-slate-900 text-white',
      badgeBg: 'bg-purple-400/20 text-purple-200 border-purple-400/30',
      border: 'border-purple-800/40',
    },
    gold: {
      gradient: 'from-[#0F2D2A] via-[#16403A] to-[#1F4E46] text-white',
      badgeBg: 'bg-[#C9A24B]/20 text-[#E5C16C] border-[#C9A24B]/30',
      border: 'border-emerald-800/40',
    },
    silver: {
      gradient: 'from-slate-800 via-slate-900 to-zinc-900 text-white',
      badgeBg: 'bg-slate-300/20 text-slate-200 border-slate-300/30',
      border: 'border-slate-700/40',
    },
  };

  const style = PLAN_STYLES[planKey] || PLAN_STYLES.silver;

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
            {feedback.type === 'success' ? <CheckCircle2 size={18} className="text-emerald-600" /> : <AlertCircle size={18} className="text-rose-600" />}
            <span>{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-xs opacity-60 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold tracking-widest uppercase text-muted-deep mb-1">
            WORKSPACE MANAGEMENT
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
            Plan & Billing
          </h1>
          <p className="text-sm text-muted mt-1">
            Manage your subscription tier, monitor headcount quotas, and download GST tax invoices.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            onClick={() => setRenewalModalOpen(true)}
            className="text-xs font-bold"
          >
            <RefreshCw size={14} className="mr-1.5" /> Request Renewal
          </Button>
          <Button
            variant="primary"
            onClick={() => setUpgradeModalOpen(true)}
            className="text-xs font-bold"
          >
            <Sparkles size={14} className="mr-1.5 text-amber-300" /> Request Upgrade
          </Button>
        </div>
      </div>

      {/* Top Section: Plan Card + Quota Meters */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Current Plan Card */}
        <div
          className={`rounded-2xl p-6 shadow-md border flex flex-col justify-between relative overflow-hidden bg-gradient-to-br ${style.gradient} ${style.border}`}
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase border ${style.badgeBg}`}>
                {plan.name} Tier
              </span>
              <span className="text-xs text-white/70 flex items-center gap-1">
                <Clock size={13} /> {subscription.billingCycle === 'yearly' ? 'Annual Billing' : 'Monthly Cycle'}
              </span>
            </div>

            <div className="mt-5">
              <div className="flex items-baseline gap-1">
                <span className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                  ₹{plan.priceMonthly.toLocaleString('en-IN')}
                </span>
                <span className="text-xs text-white/70 font-medium">/ month</span>
              </div>
              <p className="text-xs text-white/80 mt-1">
                Standard rate + 18% GST applicable.
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-white/10 space-y-2 text-xs">
              <div className="flex justify-between text-white/80">
                <span>Current Cycle Ends:</span>
                <span className="font-semibold text-white">
                  {new Date(subscription.endDate).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
              <div className="flex justify-between items-center text-white/80">
                <span>Status:</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                    subscription.isExpired
                      ? 'bg-rose-500/30 text-rose-200 border border-rose-500/40'
                      : subscription.isGrace
                      ? 'bg-amber-500/30 text-amber-200 border border-amber-500/40'
                      : subscription.isExpiring
                      ? 'bg-yellow-500/30 text-yellow-200 border border-yellow-500/40'
                      : 'bg-emerald-500/30 text-emerald-200 border border-emerald-500/40'
                  }`}
                >
                  {subscription.isExpired
                    ? 'Expired (Read-Only)'
                    : subscription.isGrace
                    ? 'Grace Period'
                    : subscription.isExpiring
                    ? `${subscription.daysLeft} Days Remaining`
                    : 'Active Subscription'}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-white/70 relative z-10">
            <span>Auto-renew: {subscription.autoRenew ? 'Enabled' : 'Disabled'}</span>
            <span className="text-[#E5C16C] font-semibold">Keystone Verified</span>
          </div>

          {/* Background decorative glow */}
          <div className="absolute -right-8 -bottom-8 size-40 rounded-full bg-white/5 pointer-events-none blur-2xl" />
        </div>

        {/* Quota & Resource Usage Meters */}
        <div className="lg:col-span-2 rounded-2xl border border-hairline bg-surface p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-semibold text-ink flex items-center gap-2">
                <TrendingUp size={18} className="text-pine" /> Resource & Seat Quotas
              </h3>
              <span className="text-xs text-muted">Plan Limits Enforced Server-Side</span>
            </div>

            <div className="space-y-5">
              {/* Employee Headcount Meter */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-ink mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <Users size={14} className="text-teal-600" /> Active Employee Headcount
                  </span>
                  <span>
                    <strong className="text-ink">{usage.employees.current}</strong> / {usage.employees.limit} seats ({usage.employees.percent}%)
                  </span>
                </div>
                <div className="h-2.5 w-full bg-wash rounded-full overflow-hidden border border-hairline/60">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      usage.employees.percent >= 90
                        ? 'bg-rose-500'
                        : usage.employees.percent >= 75
                        ? 'bg-amber-500'
                        : 'bg-emerald-600'
                    }`}
                    style={{ width: `${usage.employees.percent}%` }}
                  />
                </div>
              </div>

              {/* Admin Seats Meter */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-ink mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <UserCheck size={14} className="text-indigo-600" /> HR & Owner Admin Seats
                  </span>
                  <span>
                    <strong className="text-ink">{usage.adminSeats.current}</strong> / {usage.adminSeats.limit} admins ({usage.adminSeats.percent}%)
                  </span>
                </div>
                <div className="h-2.5 w-full bg-wash rounded-full overflow-hidden border border-hairline/60">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                    style={{ width: `${usage.adminSeats.percent}%` }}
                  />
                </div>
              </div>

              {/* Document Storage Meter */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-ink mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <HardDrive size={14} className="text-amber-600" /> Cloud Document Storage
                  </span>
                  <span>
                    <strong className="text-ink">{usage.storage.currentGb} GB</strong> / {usage.storage.limitGb} GB ({usage.storage.percent}%)
                  </span>
                </div>
                <div className="h-2.5 w-full bg-wash rounded-full overflow-hidden border border-hairline/60">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all duration-500"
                    style={{ width: `${usage.storage.percent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-hairline flex items-center justify-between text-xs text-muted">
            <span className="flex items-center gap-1 text-emerald-700 font-medium">
              <ShieldCheck size={14} /> Tier modules active: Attendance, Payroll, Leave, Profile
            </span>
            <button
              onClick={() => setUpgradeModalOpen(true)}
              className="text-pine font-bold hover:underline cursor-pointer"
            >
              Need more seats? Upgrade →
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Section: Invoices History Table */}
      <div className="rounded-2xl border border-hairline bg-surface p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="font-display text-base font-semibold text-ink flex items-center gap-2">
              <CreditCard size={18} className="text-pine" /> Invoicing & Tax Receipts
            </h3>
            <p className="text-xs text-muted mt-0.5">
              Historical GST tax receipts and payment reconciliation.
            </p>
          </div>
          <span className="text-xs text-muted font-medium bg-wash px-2.5 py-1 rounded-lg border border-hairline">
            GSTIN Registered
          </span>
        </div>

        {invoices.length === 0 ? (
          <div className="py-12 text-center text-muted">
            <FileText className="mx-auto size-10 text-muted/40 mb-2" />
            <p className="text-sm font-medium">No invoices generated yet</p>
            <p className="text-xs text-muted mt-0.5">Invoices appear automatically after each renewal cycle.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-hairline text-muted uppercase tracking-wider font-semibold">
                  <th className="pb-3 px-3">Invoice Number</th>
                  <th className="pb-3 px-3">Issue Date</th>
                  <th className="pb-3 px-3">Subtotal</th>
                  <th className="pb-3 px-3">GST (18%)</th>
                  <th className="pb-3 px-3">Total Amount</th>
                  <th className="pb-3 px-3">Status</th>
                  <th className="pb-3 px-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-wash/60 transition-colors">
                    <td className="py-3.5 px-3 font-semibold text-ink font-mono">
                      {inv.invoiceNo}
                    </td>
                    <td className="py-3.5 px-3 text-muted">
                      {new Date(inv.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3.5 px-3 text-muted">
                      ₹{inv.subtotal.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-3 text-muted">
                      ₹{inv.tax.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-3 font-bold text-ink">
                      ₹{inv.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          inv.status === 'paid'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <button
                        onClick={() => handleDownloadPdf(inv.id, inv.invoiceNo)}
                        disabled={downloadingId === inv.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-hairline bg-surface hover:bg-wash text-[11px] font-bold text-ink transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Download size={13} />
                        {downloadingId === inv.id ? 'Generating...' : 'PDF'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Upgrade Modal */}
      {upgradeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-surface border border-hairline p-6 shadow-xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  Request Plan Upgrade
                </h3>
                <p className="text-xs text-muted">
                  Your request is routed directly to your Keystone account manager.
                </p>
              </div>
              <button
                onClick={() => setUpgradeModalOpen(false)}
                className="text-muted hover:text-ink text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpgradeSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-ink mb-2">
                  Select Desired Tier
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label
                    className={`border rounded-xl p-3 flex flex-col cursor-pointer transition-all ${
                      targetPlan === 'gold'
                        ? 'border-emerald-600 bg-emerald-50/50 text-emerald-950 font-bold'
                        : 'border-hairline bg-wash/40 text-muted hover:border-hairline-strong'
                    }`}
                  >
                    <input
                      type="radio"
                      name="plan"
                      value="gold"
                      checked={targetPlan === 'gold'}
                      onChange={() => setTargetPlan('gold')}
                      className="sr-only"
                    />
                    <span className="text-sm">Gold Tier</span>
                    <span className="text-xs text-muted font-normal mt-0.5">
                      Up to 100 seats, Geofencing, Recruitment
                    </span>
                    <span className="text-xs font-bold mt-2 text-emerald-700">₹2,999 / mo</span>
                  </label>

                  <label
                    className={`border rounded-xl p-3 flex flex-col cursor-pointer transition-all ${
                      targetPlan === 'platinum'
                        ? 'border-purple-600 bg-purple-50/50 text-purple-950 font-bold'
                        : 'border-hairline bg-wash/40 text-muted hover:border-hairline-strong'
                    }`}
                  >
                    <input
                      type="radio"
                      name="plan"
                      value="platinum"
                      checked={targetPlan === 'platinum'}
                      onChange={() => setTargetPlan('platinum')}
                      className="sr-only"
                    />
                    <span className="text-sm">Platinum Tier</span>
                    <span className="text-xs text-muted font-normal mt-0.5">
                      Up to 500 seats, AI Copilot, Statutory Payroll
                    </span>
                    <span className="text-xs font-bold mt-2 text-purple-700">₹6,999 / mo</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink mb-1">
                  Additional Notes or Custom Requirements
                </label>
                <textarea
                  rows={3}
                  value={upgradeNotes}
                  onChange={(e) => setUpgradeNotes(e.target.value)}
                  placeholder="e.g. We are expanding to 120 employees next month and need customized biometric integration."
                  className="w-full text-xs rounded-xl border border-hairline p-3 focus:outline-none focus:ring-2 focus:ring-pine/30 bg-surface"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setUpgradeModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={upgradeSubmitting}>
                  {upgradeSubmitting ? 'Submitting...' : 'Submit Upgrade Request'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Renewal Modal */}
      {renewalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-surface border border-hairline p-6 shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <h3 className="font-display text-lg font-semibold text-ink">
                Request Subscription Renewal
              </h3>
              <button
                onClick={() => setRenewalModalOpen(false)}
                className="text-muted hover:text-ink text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-muted leading-relaxed">
              Submitting this request will automatically generate an invoice and prompt our finance team to issue payment details.
            </p>

            <form onSubmit={handleRenewalSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-ink mb-1">
                  Billing or PO Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={renewalNotes}
                  onChange={(e) => setRenewalNotes(e.target.value)}
                  placeholder="e.g. Please issue GST invoice addressed to our corporate entity."
                  className="w-full text-xs rounded-xl border border-hairline p-3 focus:outline-none focus:ring-2 focus:ring-pine/30 bg-surface"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setRenewalModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={renewalSubmitting}>
                  {renewalSubmitting ? 'Submitting...' : 'Confirm Renewal Request'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

