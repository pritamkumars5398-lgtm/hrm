import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  Calendar,
  CreditCard,
  Users,
  HardDrive,
  Activity,
  FileText,
  Clock,
  Shield,
  Edit2,
  LogIn,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Save,
  Copy,
  Check,
  Percent,
  Layers,
  HelpCircle,
  Megaphone,
  Mail,
  MessageSquare,
  Bell,
  RotateCw,
  Headphones,
  ChevronRight,
  Download,
} from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import StatusPill from '../components/shared/StatusPill';
import PlanBadge from '../components/shared/PlanBadge';
import EmptyState from '../components/shared/EmptyState';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import SendReminderModal from '../components/SendReminderModal';
import { useSuperAdminAuthStore } from '../auth/superAdminAuthStore';
import {
  superAdminCompaniesService,
  type CompanyDetailResponse,
} from '../services/companiesService';
import {
  communicationService,
  type MessageLogItem,
} from '../services/communicationService';
import { subscriptionsService } from '../services/subscriptionsService';
import { supportService, type SupportTicket } from '../services/supportService';
import { invoicesService, type PlatformInvoice } from '../services/invoicesService';
import { formatINR, formatDateIST, formatDateTimeIST, getDaysLeftBadge } from '../utils/formatters';

type TabKey =
  | 'overview'
  | 'subscription'
  | 'users'
  | 'usage'
  | 'activity'
  | 'notes'
  | 'billing'
  | 'support'
  | 'communication'
  | 'modules';

export default function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useSuperAdminAuthStore();
  const isOwner = user?.role === 'owner';

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [data, setData] = useState<CompanyDetailResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Notes state
  const [notes, setNotes] = useState('');
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);

  // Suspend Dialog
  const [showSuspendDialog, setShowSuspendDialog] = useState(false);
  const [isSuspending, setIsSuspending] = useState(false);

  // Impersonate Modal
  const [showImpersonateModal, setShowImpersonateModal] = useState(false);
  const [impersonateReason, setImpersonateReason] = useState('');
  const [isImpersonating, setIsImpersonating] = useState(false);

  // Reset link copied notification
  const [copiedUserId, setCopiedUserId] = useState<string | null>(null);

  // Subscriptions & Reminders Modals
  const [sendReminderOpen, setSendReminderOpen] = useState(false);
  const [extendModalOpen, setExtendModalOpen] = useState(false);
  const [extendDays, setExtendDays] = useState(14);
  const [extendReason, setExtendReason] = useState('');
  const [isExtending, setIsExtending] = useState(false);

  // Communication Tab
  const [companyLogs, setCompanyLogs] = useState<MessageLogItem[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [optOutEmail, setOptOutEmail] = useState(false);
  const [optOutWhatsApp, setOptOutWhatsApp] = useState(false);
  const [isSavingOptOut, setIsSavingOptOut] = useState(false);

  // Modules Tab
  const [companyModules, setCompanyModules] = useState<any[]>([]);
  const [loadingModules, setLoadingModules] = useState(false);
  const [overrideModalTarget, setOverrideModalTarget] = useState<any | null>(null);
  const [overrideReason, setOverrideReason] = useState('');
  const [isSavingOverride, setIsSavingOverride] = useState(false);

  // Support Tab
  const [companyTickets, setCompanyTickets] = useState<SupportTicket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  // Billing Tab (Invoices)
  const [companyInvoices, setCompanyInvoices] = useState<PlatformInvoice[]>([]);
  const [loadingInvoices, setLoadingInvoices] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await superAdminCompaniesService.getDetail(id);
      setData(res);
      setNotes(res.organization.notes || '');
      setOptOutEmail(Boolean(res.organization.optOutEmail));
      setOptOutWhatsApp(Boolean(res.organization.optOutWhatsApp));
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load company detail.');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  const loadCompanyLogs = useCallback(async () => {
    if (!id) return;
    setLoadingLogs(true);
    try {
      const res = await communicationService.getLogs({ companyId: id, limit: 50 });
      setCompanyLogs(res.items);
    } catch {
      // ignore
    } finally {
      setLoadingLogs(false);
    }
  }, [id]);

  const loadCompanyModules = useCallback(async () => {
    if (!id) return;
    setLoadingModules(true);
    try {
      const res = await superAdminCompaniesService.getModules(id);
      setCompanyModules(res);
    } catch {
      // ignore
    } finally {
      setLoadingModules(false);
    }
  }, [id]);

  const loadCompanyTickets = useCallback(async () => {
    if (!id) return;
    setLoadingTickets(true);
    try {
      const res = await supportService.getTickets({ companyId: id, limit: 50 });
      setCompanyTickets(res.items);
    } catch {
      // ignore
    } finally {
      setLoadingTickets(false);
    }
  }, [id]);

  const loadCompanyInvoices = useCallback(async () => {
    if (!id) return;
    setLoadingInvoices(true);
    try {
      const res = await invoicesService.getInvoices({ companyId: id, limit: 50 });
      setCompanyInvoices(res.items);
    } catch {
      // ignore
    } finally {
      setLoadingInvoices(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    if (activeTab === 'communication') {
      loadCompanyLogs();
    } else if (activeTab === 'modules') {
      loadCompanyModules();
    } else if (activeTab === 'support') {
      loadCompanyTickets();
    } else if (activeTab === 'billing') {
      loadCompanyInvoices();
    }
  }, [activeTab, loadCompanyLogs, loadCompanyModules, loadCompanyTickets, loadCompanyInvoices]);

  const handleToggleSuspend = async () => {
    if (!id) return;
    setIsSuspending(true);
    try {
      await superAdminCompaniesService.toggleSuspend(id);
      setShowSuspendDialog(false);
      await loadDetail();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to update company suspension state.');
    } finally {
      setIsSuspending(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!id) return;
    setIsSavingNotes(true);
    try {
      await superAdminCompaniesService.update(id, { notes });
      setNotesSaved(true);
      setTimeout(() => setNotesSaved(false), 2500);
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to save notes.');
    } finally {
      setIsSavingNotes(false);
    }
  };

  const handleImpersonate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !data || !impersonateReason.trim()) return;
    setIsImpersonating(true);
    try {
      const res = await superAdminCompaniesService.impersonate(id, impersonateReason.trim());

      sessionStorage.setItem('keystone_impersonation_token', res.token);
      sessionStorage.setItem(
        'keystone_impersonation_info',
        JSON.stringify({
          companyId: id,
          companyName: data.organization.name,
          slug: data.organization.slug,
          impersonatedBy: user?.email || 'Platform Owner',
          reason: impersonateReason.trim(),
        }),
      );

      setShowImpersonateModal(false);
      setImpersonateReason('');

      const url = `${window.location.origin}/dashboard?impersonate=true&orgId=${id}&token=${encodeURIComponent(res.token)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to start impersonation session.');
    } finally {
      setIsImpersonating(false);
    }
  };

  const copyPasswordResetLink = (userEmail: string, userId: string) => {
    const link = `${window.location.origin}/reset-password?email=${encodeURIComponent(userEmail)}`;
    navigator.clipboard.writeText(link);
    setCopiedUserId(userId);
    setTimeout(() => setCopiedUserId(null), 2500);
  };

  if (isLoading) {
    return (
      <div className="p-16 text-center text-sm text-muted">
        Loading company workspace dossier...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 max-w-lg mx-auto bg-white rounded-3xl border border-rose-200 text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="font-display text-lg font-bold text-ink">Company Not Found</h2>
        <p className="text-xs text-muted">{error || 'Could not locate organization.'}</p>
        <Link
          to="/superadmin/companies"
          className="inline-flex px-4 py-2 rounded-xl bg-pine text-white text-xs font-semibold"
        >
          Back to Companies
        </Link>
      </div>
    );
  }

  const org = data.organization;
  const sub = data.subscription;
  const usage = data.usage;
  const daysBadge = sub ? getDaysLeftBadge(sub.daysLeft) : null;

  const tabs: { key: TabKey; label: string; count?: number }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'subscription', label: 'Subscription' },
    { key: 'users', label: 'Users', count: data.users.length },
    { key: 'usage', label: 'Usage & Limits' },
    { key: 'activity', label: 'Activity Audit', count: data.auditLogs.length },
    { key: 'notes', label: 'Internal Notes' },
    { key: 'billing', label: 'Billing' },
    { key: 'support', label: 'Support' },
    { key: 'communication', label: 'Communication' },
    { key: 'modules', label: 'Modules' },
  ];

  return (
    <div className="space-y-6 pb-16">
      {/* 1. COMPANY HEADER & ACTIONS */}
      <div className="bg-white rounded-3xl border border-hairline p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-pine border border-emerald-100 flex items-center justify-center font-display font-extrabold text-2xl shrink-0">
              {org.logo ? (
                <img src={org.logo} alt={org.name} className="w-full h-full object-cover rounded-2xl" />
              ) : (
                org.name.substring(0, 2).toUpperCase()
              )}
            </div>

            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
                  {org.name}
                </h1>
                <StatusPill status={org.status} />
                <PlanBadge plan={sub?.planKey || org.plan} />
              </div>

              <div className="text-xs text-muted flex items-center gap-3 mt-1.5 flex-wrap">
                <span className="font-mono text-emerald-800 font-semibold">
                  /{org.slug}
                </span>
                <span>•</span>
                <span>Admin: <strong>{org.adminName}</strong> ({org.adminEmail})</span>
                <span>•</span>
                <span>Onboarded {formatDateIST(org.createdAt)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <Link
              to={`/superadmin/companies/${id}/edit`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-hairline bg-white hover:bg-paper text-xs font-semibold text-ink transition-colors"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </Link>

            {isOwner && (
              <button
                type="button"
                onClick={() => setShowImpersonateModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-pine border border-emerald-200/80 text-xs font-semibold transition-colors cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Login as Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSuspendDialog(true)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                org.status === 'suspended'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{org.status === 'suspended' ? 'Reactivate' : 'Suspend'}</span>
            </button>
          </div>
        </div>

        {/* 2. TABS NAV */}
        <div className="flex items-center gap-1 mt-6 border-b border-hairline overflow-x-auto pb-px">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-all cursor-pointer ${
                  isActive
                    ? 'border-pine text-pine font-bold'
                    : 'border-transparent text-muted hover:text-ink hover:border-hairline'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-paper text-muted'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. TAB CONTENT */}
      {/* ── TAB: OVERVIEW ── */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Key Information */}
            <div className="bg-white rounded-3xl border border-hairline p-6">
              <h3 className="font-display text-base font-bold text-ink mb-4">
                Organization Profile
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <div className="text-[11px] font-bold uppercase text-muted">Industry</div>
                  <div className="font-semibold text-ink mt-1">{org.industry || 'Technology'}</div>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase text-muted">Company Size</div>
                  <div className="font-semibold text-ink mt-1">{org.size || '11-50'} employees</div>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase text-muted">Location</div>
                  <div className="font-semibold text-ink mt-1">
                    {[org.city, org.state, org.country].filter(Boolean).join(', ') || 'India'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase text-muted">GSTIN</div>
                  <div className="font-mono font-semibold text-ink mt-1">{org.gstNumber || 'Not registered'}</div>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase text-muted">Website</div>
                  <div className="font-semibold text-pine mt-1 truncate">
                    {org.website ? (
                      <a href={org.website} target="_blank" rel="noreferrer" className="hover:underline flex items-center gap-1">
                        <span>{org.website}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      '—'
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase text-muted">Status</div>
                  <div className="mt-1"><StatusPill status={org.status} size="sm" /></div>
                </div>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-hairline p-4">
                <div className="text-[11px] font-bold uppercase text-muted">Employees</div>
                <div className="font-display text-2xl font-extrabold text-ink mt-1">
                  {usage.employeesUsed}
                  <span className="text-xs font-normal text-muted"> / {usage.employeeLimit}</span>
                </div>
                <div className="text-[11px] text-muted mt-1">
                  {usage.employeeUsagePercent}% capacity
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-hairline p-4">
                <div className="text-[11px] font-bold uppercase text-muted">Attendance Rate</div>
                <div className="font-display text-2xl font-extrabold text-emerald-700 mt-1">
                  {data.attendanceRate}%
                </div>
                <div className="text-[11px] text-muted mt-1">Fleet 30-day average</div>
              </div>

              <div className="bg-white rounded-2xl border border-hairline p-4">
                <div className="text-[11px] font-bold uppercase text-muted">Storage Used</div>
                <div className="font-display text-2xl font-extrabold text-ink mt-1">
                  {usage.storageUsedGB}
                  <span className="text-xs font-normal text-muted"> / {usage.storageLimitGB} GB</span>
                </div>
                <div className="text-[11px] text-muted mt-1">
                  {usage.storageUsagePercent}% storage limit
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Admin & Quick Subscription */}
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-hairline p-6">
              <h3 className="font-display text-base font-bold text-ink mb-3">
                Workspace Administrator
              </h3>
              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-muted">Name:</span>{' '}
                  <span className="font-bold text-ink">{org.adminName}</span>
                </div>
                <div>
                  <span className="text-muted">Email:</span>{' '}
                  <span className="font-medium text-ink">{org.adminEmail}</span>
                </div>
                {org.adminPhone && (
                  <div>
                    <span className="text-muted">Phone:</span>{' '}
                    <span className="font-mono text-ink">{org.adminPhone}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-hairline p-6">
              <h3 className="font-display text-base font-bold text-ink mb-3">
                Current Subscription
              </h3>
              {sub ? (
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted">Plan:</span>
                    <PlanBadge plan={sub.planKey} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted">Cycle:</span>
                    <span className="font-semibold text-ink capitalize">{sub.billingCycle}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted">Renewal Date:</span>
                    <span className="font-semibold text-ink">{formatDateIST(sub.endDate)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted">Remaining:</span>
                    {daysBadge && (
                      <span className="font-bold text-emerald-700">{daysBadge.text}</span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-muted">No subscription record active.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── TAB: SUBSCRIPTION ── */}
      {activeTab === 'subscription' && (
        <div className="bg-white rounded-3xl border border-hairline p-6 sm:p-8 space-y-6">
          <div>
            <h3 className="font-display text-lg font-bold text-ink">
              Subscription Plan & Licensing Terms
            </h3>
            <p className="text-xs text-muted mt-0.5">
              Review current billing schedule, included modules, and historical renewals.
            </p>
          </div>

          {sub ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-hairline">
                <div className="p-5 rounded-2xl bg-paper border border-hairline space-y-2">
                  <div className="text-[11px] font-bold uppercase text-muted">Plan Tier</div>
                  <div className="flex items-center gap-2">
                    <PlanBadge plan={sub.planKey} />
                    <span className="font-bold text-sm text-ink">{sub.planName}</span>
                  </div>
                  <div className="text-xs text-muted mt-1">
                    {formatINR(sub.amount)} / {sub.billingCycle}
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-paper border border-hairline space-y-2">
                  <div className="text-[11px] font-bold uppercase text-muted">Validity Timeline</div>
                  <div className="text-xs font-semibold text-ink">
                    {formatDateIST(sub.startDate)} → {formatDateIST(sub.endDate)}
                  </div>
                  {daysBadge && (
                    <div className="text-xs font-bold text-emerald-700">
                      Status: {daysBadge.text}
                    </div>
                  )}
                </div>

                <div className="p-5 rounded-2xl bg-paper border border-hairline space-y-2">
                  <div className="text-[11px] font-bold uppercase text-muted">Fleet Limits</div>
                  <div className="text-xs font-semibold text-ink">
                    Max {sub.employeeLimit} Employees
                  </div>
                  <div className="text-xs text-muted">
                    {sub.storageGBLimit} GB Cloud Storage
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-hairline">
                <button
                  type="button"
                  onClick={() => setSendReminderOpen(true)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-pine-deep bg-pine/15 hover:bg-pine/25 transition-colors flex items-center gap-2"
                >
                  <Bell className="w-3.5 h-3.5 text-pine" />
                  Send Reminder Notice
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm(`Renew subscription for ${data?.organization.name}? This adds 1 full billing cycle.`)) return;
                    try {
                      await subscriptionsService.renew(sub.id);
                      loadDetail();
                    } catch (e: any) {
                      alert(e?.response?.data?.message || e.message || 'Renewal failed');
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-pine hover:bg-pine transition-colors"
                >
                  Renew 1 Cycle
                </button>
                <button
                  type="button"
                  onClick={() => setExtendModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-ink bg-white border border-hairline hover:bg-gray-50 transition-colors"
                >
                  Extend Validity
                </button>
              </div>
            </>
          ) : (
            <EmptyState
              icon={CreditCard}
              title="No Subscription Assigned"
              description="This organization does not currently hold an active subscription record."
            />
          )}
        </div>
      )}

      {/* ── TAB: USERS ── */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-3xl border border-hairline p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-bold text-ink">
                Workspace Administrators & Members
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Staff authorized with administrative or elevated privileges for this tenant.
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
              {data.users.length} authorized users
            </span>
          </div>

          <div className="divide-y divide-hairline">
            {data.users.map((u) => (
              <div key={u.id} className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-pine border border-emerald-100 flex items-center justify-center font-bold text-xs shrink-0">
                    {u.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-ink">{u.name}</div>
                    <div className="text-[11px] text-muted flex items-center gap-2">
                      <span>{u.email}</span>
                      <span>•</span>
                      <span>{u.jobTitle || 'Administrator'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyPasswordResetLink(u.email, u.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-hairline text-xs font-semibold text-ink hover:bg-paper transition-colors cursor-pointer"
                  >
                    {copiedUserId === u.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Link Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-muted" />
                        <span>Reset Password Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── TAB: USAGE & LIMITS ── */}
      {activeTab === 'usage' && (
        <div className="bg-white rounded-3xl border border-hairline p-6 sm:p-8 space-y-6">
          <div>
            <h3 className="font-display text-lg font-bold text-ink">
              Resource Consumption & Limits
            </h3>
            <p className="text-xs text-muted mt-0.5">
              Live capacity utilization against subscription quotas.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-hairline">
            {/* Employee Usage Bar */}
            <div className="p-6 rounded-2xl bg-paper border border-hairline space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-ink">Active Employees</span>
                <span className="font-bold text-pine">
                  {usage.employeesUsed} / {usage.employeeLimit} ({usage.employeeUsagePercent}%)
                </span>
              </div>
              <div className="w-full h-3 bg-white rounded-full overflow-hidden border border-hairline">
                <div
                  style={{ width: `${Math.min(usage.employeeUsagePercent, 100)}%` }}
                  className={`h-full rounded-full transition-all duration-500 ${
                    usage.employeeUsagePercent >= 80 ? 'bg-amber-500' : 'bg-pine'
                  }`}
                />
              </div>
              {usage.employeeUsagePercent >= 80 && (
                <div className="text-[11px] text-amber-700 flex items-center gap-1 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Warning: Capacity exceeds 80%. Upgrade recommended.</span>
                </div>
              )}
            </div>

            {/* Storage Usage Bar */}
            <div className="p-6 rounded-2xl bg-paper border border-hairline space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-ink">Cloud Storage</span>
                <span className="font-bold text-blue-600">
                  {usage.storageUsedGB} GB / {usage.storageLimitGB} GB ({usage.storageUsagePercent}%)
                </span>
              </div>
              <div className="w-full h-3 bg-white rounded-full overflow-hidden border border-hairline">
                <div
                  style={{ width: `${Math.min(usage.storageUsagePercent, 100)}%` }}
                  className="h-full bg-blue-600 rounded-full transition-all duration-500"
                />
              </div>
              <div className="text-[11px] text-muted">
                Covers payslips, leave documents, and employee attachments.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB: ACTIVITY AUDIT ── */}
      {activeTab === 'activity' && (
        <div className="bg-white rounded-3xl border border-hairline p-6 sm:p-8 space-y-6">
          <div>
            <h3 className="font-display text-lg font-bold text-ink">
              Company Event & Audit Trail
            </h3>
            <p className="text-xs text-muted mt-0.5">
              Historical record of administrative changes, status updates, and impersonation sessions.
            </p>
          </div>

          <div className="divide-y divide-hairline">
            {data.auditLogs.length > 0 ? (
              data.auditLogs.map((log) => (
                <div key={log.id} className="py-3 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 text-pine border border-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                    <Shield className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-ink">
                      <span className="font-mono text-pine">{log.action}</span> by{' '}
                      {log.actor?.name || log.actor?.email || 'Platform Owner'}
                    </div>
                    <div className="text-[11px] text-muted mt-0.5">
                      {formatDateTimeIST(log.createdAt)}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-muted">
                No specific audit logs recorded for this company yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB: INTERNAL NOTES ── */}
      {activeTab === 'notes' && (
        <div className="bg-white rounded-3xl border border-hairline p-6 sm:p-8 space-y-4">
          <div>
            <h3 className="font-display text-lg font-bold text-ink">
              Internal Platform Notes
            </h3>
            <p className="text-xs text-muted mt-0.5">
              Confidential internal notes only visible to platform super administrators.
            </p>
          </div>

          <textarea
            rows={6}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add internal observations, account manager notes, SLA details, payment follow-ups..."
            className="w-full p-4 rounded-2xl border border-hairline text-xs text-ink focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine leading-relaxed"
          />

          <div className="flex items-center justify-between">
            {notesSaved ? (
              <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>Notes successfully saved!</span>
              </span>
            ) : (
              <span />
            )}

            <button
              type="button"
              disabled={isSavingNotes}
              onClick={handleSaveNotes}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-pine hover:bg-pine-deep text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSavingNotes ? 'Saving...' : 'Save Notes'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ── TAB: COMMUNICATION ── */}
      {activeTab === 'communication' && (
        <div className="bg-white rounded-3xl border border-hairline p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-hairline">
            <div>
              <h3 className="font-display text-lg font-bold text-ink">
                Tenant Communication & Dispatch Logs
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Audit outbound operational emails and WhatsApp notices sent to {org.name}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSendReminderOpen(true)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-pine to-pine hover:opacity-95 flex items-center gap-2 self-start sm:self-auto"
            >
              <Mail className="w-3.5 h-3.5" />
              Compose Message / Reminder
            </button>
          </div>

          {/* Opt-out settings card */}
          <div className="p-4 rounded-2xl bg-paper border border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold text-ink">Tenant Channel Opt-Out Flags</div>
              <p className="text-[11px] text-muted">
                If enabled, automated reminder jobs and manual broadcasts will automatically skip the disabled channel.
              </p>
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={optOutEmail}
                  onChange={(e) => setOptOutEmail(e.target.checked)}
                  className="rounded text-pine focus:ring-pine"
                />
                Opt-out Email
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={optOutWhatsApp}
                  onChange={(e) => setOptOutWhatsApp(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                Opt-out WhatsApp
              </label>
              <button
                type="button"
                disabled={isSavingOptOut}
                onClick={async () => {
                  if (!id) return;
                  setIsSavingOptOut(true);
                  try {
                    await superAdminCompaniesService.update(id, {
                      optOutEmail,
                      optOutWhatsApp,
                    } as any);
                    alert('Opt-out preferences saved.');
                  } catch {
                    alert('Failed to save opt-out preferences.');
                  } finally {
                    setIsSavingOptOut(false);
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-white border border-hairline text-xs font-semibold text-ink hover:bg-gray-50 transition-colors"
              >
                {isSavingOptOut ? 'Saving...' : 'Save Flags'}
              </button>
            </div>
          </div>

          {/* Messages table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-hairline text-[11px] font-semibold text-muted uppercase tracking-wider">
                  <th className="py-2.5 px-3">Channel</th>
                  <th className="py-2.5 px-3">Template</th>
                  <th className="py-2.5 px-3">Recipient</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Timestamp (IST)</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {loadingLogs ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-muted">
                      Loading message logs...
                    </td>
                  </tr>
                ) : companyLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-muted">
                      No communication records logged for this company yet.
                    </td>
                  </tr>
                ) : (
                  companyLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-paper/60">
                      <td className="py-3 px-3 font-medium">
                        {log.channel === 'email' ? (
                          <span className="inline-flex items-center gap-1.5 text-ink">
                            <Mail className="w-3.5 h-3.5 text-pine" /> Email
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-ink">
                            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" /> WhatsApp
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px]">{log.template}</td>
                      <td className="py-3 px-3 font-mono text-[11px]">{log.maskedRecipient || log.recipient}</td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                          log.status === 'delivered' ? 'bg-emerald-50 text-emerald-700' :
                          log.status === 'sent' ? 'bg-green-50 text-green-700' :
                          log.status === 'failed' ? 'bg-rose-50 text-rose-700' :
                          log.status === 'skipped' ? 'bg-slate-50 text-slate-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {log.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-muted">
                        {new Date(log.createdAt).toLocaleString('en-IN', {
                          timeZone: 'Asia/Kolkata',
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {log.status === 'failed' && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await communicationService.retryLog(log.id);
                                loadCompanyLogs();
                              } catch {
                                alert('Retry failed');
                              }
                            }}
                            className="px-2 py-1 text-[11px] font-semibold text-pine-deep bg-white border border-hairline rounded-md hover:bg-gray-50"
                          >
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
        </div>
      )}

      {/* ── TAB: MODULES ── */}
      {activeTab === 'modules' && (
        <div className="bg-white rounded-3xl border border-hairline p-6 sm:p-8 space-y-6">
          <div className="pb-4 border-b border-hairline">
            <h3 className="font-display text-lg font-bold text-ink">
              Module Entitlements & Granular Overrides
            </h3>
            <p className="text-xs text-muted mt-0.5">
              Platform owner overrides take precedence over the company's plan defaults.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-hairline text-[11px] font-semibold text-muted uppercase tracking-wider">
                  <th className="py-2.5 px-3">Module</th>
                  <th className="py-2.5 px-3">Plan Default</th>
                  <th className="py-2.5 px-3">Effective Status</th>
                  <th className="py-2.5 px-3">Source</th>
                  <th className="py-2.5 px-3 text-right">Override Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {loadingModules ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs text-muted">
                      Loading module permissions...
                    </td>
                  </tr>
                ) : companyModules.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs text-muted">
                      No module configurations available.
                    </td>
                  </tr>
                ) : (
                  companyModules.map((m: any) => (
                    <tr key={m.moduleKey} className="hover:bg-paper/60">
                      <td className="py-3 px-3 font-semibold text-ink">
                        {m.name}
                        <div className="text-[10px] text-muted font-mono">{m.moduleKey}</div>
                      </td>
                      <td className="py-3 px-3 capitalize text-muted">
                        {typeof m.planDefault === 'boolean' ? (m.planDefault ? 'Included' : 'Locked') : String(m.planDefault)}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          m.effectiveEnabled ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-gray-100 text-gray-500'
                        }`}>
                          {m.effectiveEnabled ? 'ACTIVE' : 'LOCKED'}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        {m.isOverridden ? (
                          <span className="text-amber-700 font-semibold text-[11px] bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            Custom Override
                          </span>
                        ) : (
                          <span className="text-muted text-[11px]">Plan Default</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setOverrideModalTarget(m)}
                          className="px-2.5 py-1 text-xs font-semibold text-pine-deep bg-white border border-hairline rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          {m.effectiveEnabled ? 'Disable Override' : 'Enable Override'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB: SUPPORT TICKETS ── */}
      {activeTab === 'support' && (
        <div className="bg-white rounded-3xl border border-hairline p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-hairline">
            <div>
              <h3 className="font-display text-lg font-bold text-ink">
                Support Tickets & Assistance Requests
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Technical and account tickets submitted by workspace staff for {org.name}.
              </p>
            </div>
            <Link
              to="/superadmin/support"
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-pine-deep hover:bg-pine-deep transition-colors flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Headphones className="w-3.5 h-3.5 text-pine" />
              Open Support Queue
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-hairline bg-paper text-[10px] font-bold uppercase tracking-wider text-muted">
                  <th className="py-3 px-4">Ticket #</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created Date</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {loadingTickets ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-muted">
                      Loading tickets...
                    </td>
                  </tr>
                ) : companyTickets.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-muted">
                      No support tickets raised by this company yet.
                    </td>
                  </tr>
                ) : (
                  companyTickets.map((t) => (
                    <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-pine-deep">
                        {t.ticketNo}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-ink">
                        {t.subject}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold">
                          {t.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 uppercase text-[10px] font-bold">
                        {t.priority}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusPill status={t.status} />
                      </td>
                      <td className="py-3.5 px-4 text-muted">{formatDateIST(t.createdAt)}</td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          to="/superadmin/support"
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-pine-deep bg-paper border border-hairline hover:bg-gray-100 transition-colors inline-flex items-center gap-1"
                        >
                          View <ChevronRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB: BILLING & INVOICES ── */}
      {activeTab === 'billing' && (
        <div className="bg-white rounded-3xl border border-hairline p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-hairline">
            <div>
              <h3 className="font-display text-lg font-bold text-ink">
                GST Tax Invoices & Payment Ledger
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Financial records and official billing invoices issued to {org.name}.
              </p>
            </div>
            <Link
              to="/superadmin/invoices"
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-pine to-pine hover:opacity-95 transition-all flex items-center gap-1.5 self-start sm:self-auto"
            >
              <FileText className="w-3.5 h-3.5" />
              Manage All Invoices
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-hairline bg-paper text-[10px] font-bold uppercase tracking-wider text-muted">
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Subtotal</th>
                  <th className="py-3 px-4">GST (18%)</th>
                  <th className="py-3 px-4">Total Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4 text-right">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {loadingInvoices ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-muted">
                      Loading invoices...
                    </td>
                  </tr>
                ) : companyInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-muted">
                      No invoices generated for this company yet.
                    </td>
                  </tr>
                ) : (
                  companyInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-gray-50 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-pine-deep">
                        {inv.invoiceNo}
                      </td>
                      <td className="py-3.5 px-4 text-muted">{formatDateIST(inv.createdAt)}</td>
                      <td className="py-3.5 px-4 text-muted">{formatINR(inv.subtotal)}</td>
                      <td className="py-3.5 px-4 text-muted">{formatINR(inv.tax)}</td>
                      <td className="py-3.5 px-4 font-bold text-pine">
                        {formatINR(inv.amount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusPill status={inv.status} />
                      </td>
                      <td className="py-3.5 px-4 uppercase font-mono text-[11px] text-muted">
                        {inv.method || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await invoicesService.downloadPdf(inv.id, inv.invoiceNo);
                            } catch (e: any) {
                              alert('Failed to download invoice PDF');
                            }
                          }}
                          className="p-1.5 rounded-lg border border-hairline text-gray-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. SUSPEND CONFIRMATION DIALOG */}
      <ConfirmDialog
        isOpen={showSuspendDialog}
        onClose={() => setShowSuspendDialog(false)}
        onConfirm={handleToggleSuspend}
        title={org.status === 'suspended' ? 'Reactivate Workspace?' : 'Suspend Workspace?'}
        description={
          org.status === 'suspended'
            ? `Reactivating "${org.name}" will restore login capabilities for all ${usage.employeesUsed} employees and admins.`
            : `Suspending "${org.name}" will immediately prevent all admins and employees from logging in with a clear support notice.`
        }
        confirmLabel={org.status === 'suspended' ? 'Reactivate' : 'Suspend Account'}
        variant={org.status === 'suspended' ? 'primary' : 'warning'}
        isLoading={isSuspending}
      />

      {/* 5. IMPERSONATION MODAL (Owner only with reason) */}
      {showImpersonateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white rounded-3xl border border-hairline shadow-2xl p-6 overflow-hidden">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-pine border border-emerald-100 flex items-center justify-center shrink-0">
                <LogIn className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-ink">
                  Login as Admin ({org.name})
                </h3>
                <p className="text-xs text-muted">
                  Audit-logged temporary impersonation session
                </p>
              </div>
            </div>

            <form onSubmit={handleImpersonate} className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200/80 text-xs text-amber-900 leading-relaxed">
                <strong>Platform Security Notice:</strong> You are accessing this customer workspace in read-only audit mode. A permanent log entry will be saved with your identity, IP, and reason.
              </div>

              <div>
                <label className="block text-xs font-bold text-ink uppercase tracking-wider mb-1.5">
                  Reason for Access <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={impersonateReason}
                  onChange={(e) => setImpersonateReason(e.target.value)}
                  placeholder="e.g. Diagnosing reports payroll calculation issue..."
                  className="w-full p-3 rounded-xl border border-hairline text-xs text-ink focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowImpersonateModal(false);
                    setImpersonateReason('');
                  }}
                  className="px-4 py-2 rounded-xl border border-hairline text-xs font-semibold text-muted hover:text-ink transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!impersonateReason.trim() || isImpersonating}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-pine hover:bg-pine-deep text-white text-xs font-semibold transition-all disabled:opacity-50 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{isImpersonating ? 'Connecting...' : 'Launch Workspace'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. SEND REMINDER MODAL */}
      <SendReminderModal
        isOpen={sendReminderOpen}
        onClose={() => setSendReminderOpen(false)}
        companyId={org.id}
        companyName={org.name}
        onSuccess={() => loadCompanyLogs()}
      />

      {/* 7. EXTEND VALIDITY MODAL */}
      {extendModalOpen && sub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-hairline p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-serif font-bold text-ink">
              Extend Validity: {org.name}
            </h3>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                Number of Days
              </label>
              <select
                value={extendDays}
                onChange={(e) => setExtendDays(parseInt(e.target.value, 10))}
                className="w-full text-sm rounded-xl border border-hairline px-3 py-2 text-ink"
              >
                <option value={7}>7 Days (1 Week)</option>
                <option value={14}>14 Days (2 Weeks)</option>
                <option value={30}>30 Days (1 Month)</option>
                <option value={60}>60 Days (2 Months)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                Mandatory Reason (Audit Logged)
              </label>
              <textarea
                rows={3}
                value={extendReason}
                onChange={(e) => setExtendReason(e.target.value)}
                placeholder="e.g. Courtesy grace extension requested by client"
                className="w-full text-xs rounded-xl border border-hairline p-3 text-ink"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setExtendModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!extendReason.trim() || isExtending}
                onClick={async () => {
                  setIsExtending(true);
                  try {
                    await subscriptionsService.extend(sub.id, extendDays, extendReason);
                    alert(`Subscription extended by ${extendDays} days.`);
                    setExtendModalOpen(false);
                    setExtendReason('');
                    loadDetail();
                  } catch (err: any) {
                    alert(err?.response?.data?.message || 'Failed to extend subscription.');
                  } finally {
                    setIsExtending(false);
                  }
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-pine rounded-xl hover:opacity-95"
              >
                {isExtending ? 'Extending...' : 'Apply Extension'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. MODULE OVERRIDE MODAL */}
      {overrideModalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-hairline p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-serif font-bold text-ink">
              Override Module: {overrideModalTarget.name}
            </h3>

            <p className="text-xs text-muted">
              You are about to{' '}
              <strong>
                {overrideModalTarget.effectiveEnabled ? 'DISABLE' : 'ENABLE'}
              </strong>{' '}
              this feature for {org.name}, overriding the standard {org.plan?.toUpperCase()} plan rules.
            </p>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                Mandatory Reason (Audit Logged)
              </label>
              <input
                type="text"
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="e.g. Granted pilot access to feature"
                className="w-full text-xs rounded-xl border border-hairline px-3.5 py-2.5 text-ink"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setOverrideModalTarget(null);
                  setOverrideReason('');
                }}
                className="px-4 py-2 text-xs font-medium text-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!overrideReason.trim() || isSavingOverride}
                onClick={async () => {
                  if (!id) return;
                  setIsSavingOverride(true);
                  try {
                    await superAdminCompaniesService.overrideModule(id, {
                      moduleKey: overrideModalTarget.moduleKey,
                      enabled: !overrideModalTarget.effectiveEnabled,
                      reason: overrideReason,
                    });
                    setOverrideModalTarget(null);
                    setOverrideReason('');
                    loadCompanyModules();
                  } catch (err: any) {
                    alert(err?.response?.data?.message || 'Failed to update module override');
                  } finally {
                    setIsSavingOverride(false);
                  }
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-pine rounded-xl hover:opacity-95"
              >
                {isSavingOverride ? 'Saving...' : 'Confirm Override'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
