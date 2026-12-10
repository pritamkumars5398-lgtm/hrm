import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Clock, ArrowRight, X, ShieldAlert } from 'lucide-react';
import { tenantBillingService, type BillingSummary } from '@/services/tenantBillingService';
import { useAuthStore } from '@/features/auth/store/authStore';

export default function SubscriptionBanner() {
  const user = useAuthStore((s) => s.user);
  const activeMembership = user?.memberships?.find(
    (m) => m.organizationId === user.activeOrganizationId,
  );
  const [billing, setBilling] = useState<BillingSummary | null>(null);
  const [dismissedExpiring, setDismissedExpiring] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check session storage for expiring banner dismissal
    const isDismissed = sessionStorage.getItem('dismissed_expiring_banner') === 'true';
    setDismissedExpiring(isDismissed);

    tenantBillingService
      .getBillingSummary()
      .then((data) => setBilling(data))
      .catch(() => setBilling(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !billing) return null;

  const { subscription } = billing;
  const { isExpiring, isGrace, isExpired, daysLeft, graceDays } = subscription;

  const handleDismissExpiring = () => {
    sessionStorage.setItem('dismissed_expiring_banner', 'true');
    setDismissedExpiring(true);
  };

  // 1. Expired past grace => Read-Only Mode (NON-DISMISSIBLE)
  if (isExpired) {
    return (
      <div className="mb-4 rounded-xl border border-red-300 bg-red-50 p-3.5 text-red-900 shadow-xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-700">
            <ShieldAlert size={18} />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-bold tracking-tight">
              Subscription Expired — Workspace in Read-Only Mode
            </p>
            <p className="text-[12px] text-red-700">
              Grace period has elapsed. Modifying employees, attendance punches, and leave approvals is disabled. Renew to restore full access.
            </p>
          </div>
        </div>
        <Link
          to="/dashboard/billing"
          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-red-700 text-white text-[12px] font-bold hover:bg-red-800 transition-colors shadow-xs"
        >
          Renew Subscription <ArrowRight size={13} />
        </Link>
      </div>
    );
  }

  // 2. In Grace Period => Urgent Warning (NON-DISMISSIBLE)
  if (isGrace) {
    const daysGraceLeft = graceDays + daysLeft; // daysLeft is <= 0
    return (
      <div className="mb-4 rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-rose-900 shadow-xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700 animate-pulse">
            <AlertTriangle size={18} />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-bold tracking-tight">
              Plan Expired — Grace Period Active ({Math.max(1, daysGraceLeft)} days remaining)
            </p>
            <p className="text-[12px] text-rose-700">
              Your subscription has ended. Please renew within {Math.max(1, daysGraceLeft)} days to prevent your workspace from switching to read-only mode.
            </p>
          </div>
        </div>
        <Link
          to="/dashboard/billing"
          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-700 text-white text-[12px] font-bold hover:bg-rose-800 transition-colors shadow-xs"
        >
          Renew Now <ArrowRight size={13} />
        </Link>
      </div>
    );
  }

  // 3. Active Free Trial Banner (only for trial workspaces, never active existing workspaces)
  if (subscription.status === 'trialing' && activeMembership?.organizationStatus !== 'active') {
    const trialDays = Math.max(0, daysLeft);
    return (
      <div className="mb-4 rounded-xl border border-pine/20 bg-pine-tint/70 p-3.5 text-pine-deep shadow-xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-pine text-white">
            <Clock size={16} />
          </span>
          <p className="text-[13px] font-semibold tracking-tight">
            Free trial: {trialDays} {trialDays === 1 ? 'day' : 'days'} left · Choose a plan
          </p>
        </div>
        <Link
          to="/dashboard/billing"
          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-pine text-white text-[12px] font-bold hover:bg-pine-deep transition-colors"
        >
          Choose a plan <ArrowRight size={13} />
        </Link>
      </div>
    );
  }

  // 4. Expiring Soon (<= 15 days) => Amber Banner (DISMISSIBLE per session)
  if (isExpiring && !dismissedExpiring) {
    return (
      <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50/90 p-3.5 text-amber-900 shadow-xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <Clock size={18} />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-bold tracking-tight">
              Your Keystone HRM subscription expires in {daysLeft} {daysLeft === 1 ? 'day' : 'days'}
            </p>
            <p className="text-[12px] text-amber-700">
              Renew today to maintain uninterrupted attendance tracking, automated payroll, and team services.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/dashboard/billing"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-600 text-white text-[12px] font-bold hover:bg-amber-700 transition-colors shadow-xs"
          >
            Renew Plan <ArrowRight size={13} />
          </Link>
          <button
            type="button"
            onClick={handleDismissExpiring}
            title="Dismiss for this session"
            className="p-1.5 text-amber-600 hover:text-amber-900 hover:bg-amber-100/60 rounded-md transition-colors cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      </div>
    );
  }

  return null;
}

