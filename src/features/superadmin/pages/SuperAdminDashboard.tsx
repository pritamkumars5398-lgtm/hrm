import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  Users,
  CreditCard,
  AlertTriangle,
  RotateCw,
  PlusCircle,
  Megaphone,
  FileSpreadsheet,
  Headphones,
  CheckCircle2,
  Clock,
  Shield,
  ArrowRight,
  TrendingUp,
  Activity,
  Layers,
} from 'lucide-react';
import { useSuperAdminAuthStore } from '../auth/superAdminAuthStore';
import {
  superAdminDashboardService,
  type DashboardStatsResponse,
} from '../services/dashboardService';
import StatCard from '../components/shared/StatCard';
import ChartCard from '../components/shared/ChartCard';
import PlanBadge from '../components/shared/PlanBadge';
import StatusPill from '../components/shared/StatusPill';
import { formatINR, formatDateIST, formatDateTimeIST, getDaysLeftBadge } from '../utils/formatters';

export default function SuperAdminDashboard() {
  const navigate = useNavigate();
  const { user } = useSuperAdminAuthStore();
  const [data, setData] = useState<DashboardStatsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);

    try {
      const stats = await superAdminDashboardService.getStats();
      setData(stats);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load dashboard metrics');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Greeting by time of day
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const kpi = data?.kpi;

  return (
    <div className="space-y-6 pb-12">
      {/* 1. HERO CARD */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F2D2A] via-[#16403A] to-[#1F544D] text-white p-6 sm:p-8 shadow-xl border border-emerald-900/40">
        {/* Subtle decorative circles */}
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="absolute right-32 -bottom-20 w-80 h-80 rounded-full bg-[#C9A24B]/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                WELCOME BACK
              </span>
              <span className="text-xs text-emerald-200/60 font-mono">
                {formatDateIST(new Date())}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
              {getGreeting()}, {user?.name?.split(' ')[0] || 'Platform Owner'}.
            </h1>

            <p className="text-sm sm:text-base text-emerald-100/80 mt-2 leading-relaxed">
              All fleet systems and customer company workspaces are operational. Here is your platform health and revenue summary.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => fetchStats(true)}
              disabled={isRefreshing}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 active:bg-white/20 text-white text-xs font-semibold backdrop-blur-sm border border-white/15 transition-all shadow-sm cursor-pointer disabled:opacity-50"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>

            <Link
              to="/superadmin/companies/new"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#52B183] to-[#3A8A55] hover:from-[#439c71] hover:to-[#327749] text-white text-xs font-semibold shadow-md transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Add Company</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. QUICK ACTIONS LAUNCHPAD */}
      <div className="bg-white rounded-2xl border border-[#E7EAE6] p-4 shadow-sm">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B7770] mb-3 px-1">
          Quick Launchpad
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link
            to="/superadmin/companies/new"
            className="flex items-center gap-3 p-3 rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] hover:bg-emerald-50/50 hover:border-[#3A8A55]/30 hover:shadow-xs transition-all group"
          >
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-[#3A8A55] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#14201C] group-hover:text-[#3A8A55] transition-colors truncate">
                Add Company
              </div>
              <div className="text-[11px] text-[#6B7770] truncate">Provision workspace</div>
            </div>
          </Link>

          <Link
            to="/superadmin/communication/announcements"
            className="flex items-center gap-3 p-3 rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] hover:bg-amber-50/50 hover:border-amber-500/30 hover:shadow-xs transition-all group"
          >
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Megaphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#14201C] group-hover:text-amber-700 transition-colors truncate">
                Send Announcement
              </div>
              <div className="text-[11px] text-[#6B7770] truncate">Broadcast alert</div>
            </div>
          </Link>

          <Link
            to="/superadmin/invoices"
            className="flex items-center gap-3 p-3 rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] hover:bg-indigo-50/50 hover:border-indigo-500/30 hover:shadow-xs transition-all group"
          >
            <div className="w-9 h-9 rounded-lg bg-indigo-500/10 text-indigo-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#14201C] group-hover:text-indigo-700 transition-colors truncate">
                Create Invoice
              </div>
              <div className="text-[11px] text-[#6B7770] truncate">Billing & payments</div>
            </div>
          </Link>

          <Link
            to="/superadmin/support"
            className="flex items-center gap-3 p-3 rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] hover:bg-rose-50/50 hover:border-rose-500/30 hover:shadow-xs transition-all group"
          >
            <div className="w-9 h-9 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Headphones className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#14201C] group-hover:text-rose-700 transition-colors truncate">
                View Tickets
              </div>
              <div className="text-[11px] text-[#6B7770] truncate">Support desk</div>
            </div>
          </Link>
        </div>
      </div>

      {/* ERROR BANNER */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* 3. LIVE KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard
          label="Total Companies"
          value={isLoading ? '—' : kpi?.totalCompanies ?? 0}
          icon={Building2}
          iconBg="bg-emerald-50 border-emerald-100"
          iconColor="text-[#3A8A55]"
          subtitle="All onboarded organizations"
          onClick={() => navigate('/superadmin/companies')}
        />

        <StatCard
          label="Active Fleet"
          value={isLoading ? '—' : kpi?.activeCompanies ?? 0}
          icon={CheckCircle2}
          iconBg="bg-emerald-50 border-emerald-100"
          iconColor="text-emerald-600"
          subtitle={`${kpi?.trialCompanies ?? 0} on trial`}
          pill={
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              {kpi?.totalCompanies ? Math.round(((kpi.activeCompanies || 0) / kpi.totalCompanies) * 100) : 0}% active
            </span>
          }
          onClick={() => navigate('/superadmin/companies?status=active')}
        />

        <StatCard
          label="Monthly Recurring Rev"
          value={isLoading ? '—' : formatINR(kpi?.mrr)}
          icon={CreditCard}
          iconBg="bg-amber-50 border-amber-100"
          iconColor="text-[#C9A24B]"
          subtitle="Fleet MRR run-rate"
          trend={{ value: 'Fleet live', isPositive: true }}
          onClick={() => navigate('/superadmin/subscriptions')}
        />

        <StatCard
          label="Employees Managed"
          value={isLoading ? '—' : (kpi?.totalEmployees ?? 0).toLocaleString('en-IN')}
          icon={Users}
          iconBg="bg-blue-50 border-blue-100"
          iconColor="text-blue-600"
          subtitle="Across all workspaces"
        />

        <StatCard
          label="Expiring in 7 Days"
          value={isLoading ? '—' : kpi?.expiringIn7Days ?? 0}
          icon={Clock}
          iconBg="bg-rose-50 border-rose-100"
          iconColor="text-rose-600"
          subtitle="Renewal attention needed"
          pill={
            (kpi?.expiringIn7Days ?? 0) > 0 ? (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                Action required
              </span>
            ) : undefined
          }
          onClick={() => navigate('/superadmin/subscriptions/expiring')}
        />
      </div>

      {/* SECONDARY ROW OF MINI STATS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#E7EAE6] p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B7770]">Trial Companies</div>
            <div className="font-display text-2xl font-extrabold text-[#14201C] mt-1">
              {isLoading ? '—' : kpi?.trialCompanies ?? 0}
            </div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs border border-indigo-100">
            TR
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7EAE6] p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B7770]">Suspended / Inactive</div>
            <div className="font-display text-2xl font-extrabold text-[#14201C] mt-1">
              {isLoading ? '—' : kpi?.suspendedCompanies ?? 0}
            </div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center font-bold text-xs border border-rose-100">
            SU
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7EAE6] p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B7770]">Open Tickets</div>
            <div className="font-display text-2xl font-extrabold text-[#14201C] mt-1">
              {isLoading ? '—' : kpi?.openTickets ?? 0}
            </div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-[#3A8A55] flex items-center justify-center font-bold text-xs border border-emerald-100">
            TK
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7EAE6] p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B7770]">New Enquiries</div>
            <div className="font-display text-2xl font-extrabold text-[#14201C] mt-1">
              {isLoading ? '—' : kpi?.newEnquiries ?? 0}
            </div>
          </div>
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center font-bold text-xs border border-amber-100">
            EQ
          </div>
        </div>
      </div>

      {/* 4. CHARTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart 1: Companies Per Month (Bar Chart) */}
        <ChartCard
          title="New Companies Per Month"
          subtitle="Workspace additions over the past 6 months"
          height="h-64"
        >
          {data?.charts.companiesPerMonth && data.charts.companiesPerMonth.length > 0 ? (
            <div className="w-full h-full flex flex-col justify-end pt-4 pb-2 px-2">
              <div className="flex items-end justify-between gap-3 h-44">
                {(() => {
                  const items = data.charts.companiesPerMonth;
                  const maxVal = Math.max(...items.map((i) => i.count), 1);
                  return items.map((item, idx) => {
                    const heightPercent = Math.max(12, Math.round((item.count / maxVal) * 100));
                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                        <span className="text-[10px] font-bold text-[#6B7770] opacity-0 group-hover:opacity-100 transition-opacity">
                          {item.count}
                        </span>
                        <div className="w-full max-w-[40px] bg-emerald-50 rounded-t-lg relative flex items-end h-full">
                          <div
                            style={{ height: `${heightPercent}%` }}
                            className="w-full bg-gradient-to-t from-[#3A8A55] to-[#52B183] rounded-t-lg transition-all duration-500 group-hover:brightness-110 shadow-xs"
                          />
                        </div>
                        <span className="text-[11px] font-medium text-[#6B7770] truncate max-w-full">
                          {item.month}
                        </span>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          ) : (
            <div className="text-xs text-[#6B7770]">No trend data available</div>
          )}
        </ChartCard>

        {/* Chart 2: Plan Distribution (Donut Chart) */}
        <ChartCard
          title="Plan Distribution"
          subtitle="Silver, Gold, and Platinum active breakdown"
          height="h-64"
        >
          {data?.charts.planDistribution ? (
            <div className="w-full h-full flex items-center justify-around gap-4 px-2">
              {/* Donut SVG */}
              <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  {(() => {
                    const dist = data.charts.planDistribution;
                    const total = dist.reduce((acc, curr) => acc + curr.count, 0) || 1;
                    let accumulated = 0;
                    return dist.map((slice, i) => {
                      const strokeDash = (slice.count / total) * 282.74; // 2 * pi * 45
                      const dashOffset = -accumulated;
                      accumulated += strokeDash;
                      return (
                        <circle
                          key={i}
                          cx="50"
                          cy="50"
                          r="45"
                          fill="transparent"
                          stroke={slice.color}
                          strokeWidth="10"
                          strokeDasharray={`${strokeDash} 282.74`}
                          strokeDashoffset={dashOffset}
                          strokeLinecap="round"
                          className="transition-all duration-700"
                        />
                      );
                    });
                  })()}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="font-display text-xl font-bold text-[#14201C]">
                    {data.charts.planDistribution.reduce((acc, curr) => acc + curr.count, 0)}
                  </span>
                  <span className="text-[10px] text-[#6B7770] uppercase font-bold tracking-wider">Plans</span>
                </div>
              </div>

              {/* Legend */}
              <div className="space-y-2.5">
                {data.charts.planDistribution.map((slice, idx) => (
                  <div key={idx} className="flex items-center gap-2.5 text-xs">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="font-medium text-[#14201C]">{slice.name}</span>
                    <span className="text-[#6B7770] font-semibold ml-auto">{slice.count}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-xs text-[#6B7770]">No plan data available</div>
          )}
        </ChartCard>

        {/* Chart 3: Revenue Last 12 Months (Area / Sparkline) */}
        <ChartCard
          title="Revenue (Last 12 Months)"
          subtitle="Monthly subscription billings in ₹ INR"
          height="h-64"
        >
          {data?.charts.revenue12Months && data.charts.revenue12Months.length > 0 ? (
            <div className="w-full h-full flex flex-col justify-end pt-4 pb-2 px-2">
              <div className="flex items-end justify-between gap-1.5 h-44">
                {(() => {
                  const items = data.charts.revenue12Months;
                  const maxRev = Math.max(...items.map((i) => i.revenue), 1000);
                  return items.map((item, idx) => {
                    const heightPercent = Math.max(8, Math.round((item.revenue / maxRev) * 100));
                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                        <div
                          title={`${item.month}: ${formatINR(item.revenue)}`}
                          style={{ height: `${heightPercent}%` }}
                          className="w-full max-w-[20px] bg-gradient-to-t from-[#C9A24B] to-[#E3C379] rounded-t-sm transition-all duration-500 group-hover:brightness-110 shadow-xs cursor-pointer"
                        />
                        <span className="text-[10px] text-[#6B7770] truncate max-w-full">
                          {item.month}
                        </span>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          ) : (
            <div className="text-xs text-[#6B7770]">No revenue records yet</div>
          )}
        </ChartCard>
      </div>

      {/* 5. BOTTOM SECTION: EXPIRING SOON & RECENT ACTIVITY */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expiring Soon List (Next 15 days) */}
        <div className="bg-white rounded-2xl border border-[#E7EAE6] p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[#14201C] tracking-tight flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                <span>Expiring Soon</span>
              </h3>
              <p className="text-xs text-[#6B7770] mt-0.5">
                Subscriptions due for renewal or trial ending within 15 days
              </p>
            </div>
            <Link
              to="/superadmin/subscriptions/expiring"
              className="text-xs font-semibold text-[#3A8A55] hover:text-[#327749] flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[#E7EAE6]">
            {data?.expiringSoonList && data.expiringSoonList.length > 0 ? (
              data.expiringSoonList.map((sub) => {
                const badge = getDaysLeftBadge(sub.daysLeft);
                return (
                  <div
                    key={sub.id}
                    className="py-3 flex items-center justify-between gap-3 hover:bg-[#F8F9F7] px-2 rounded-xl transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/superadmin/companies/${sub.companyId}`}
                          className="font-semibold text-sm text-[#14201C] hover:text-[#3A8A55] truncate"
                        >
                          {sub.companyName}
                        </Link>
                        <PlanBadge plan={sub.planKey} size="sm" />
                      </div>
                      <div className="text-xs text-[#6B7770] mt-0.5 flex items-center gap-2">
                        <span>Ends {formatDateIST(sub.endDate)}</span>
                        <span>•</span>
                        <span className="font-mono text-[11px]">/{sub.slug}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                          badge.variant === 'rose'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : badge.variant === 'amber'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {badge.text}
                      </span>
                      <Link
                        to={`/superadmin/companies/${sub.companyId}`}
                        className="px-2.5 py-1 rounded-lg border border-[#E7EAE6] text-xs font-semibold text-[#14201C] hover:bg-white hover:border-[#3A8A55]/40 transition-colors"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-8 text-center text-xs text-[#6B7770]">
                No subscriptions expiring in the next 15 days. All fleet accounts healthy!
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity Feed */}
        <div className="bg-white rounded-2xl border border-[#E7EAE6] p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[#14201C] tracking-tight flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#3A8A55]" />
                <span>Recent Platform Activity</span>
              </h3>
              <p className="text-xs text-[#6B7770] mt-0.5">
                Audit logs and events recorded across platform operations
              </p>
            </div>
            <Link
              to="/superadmin/audit-logs"
              className="text-xs font-semibold text-[#3A8A55] hover:text-[#327749] flex items-center gap-1"
            >
              <span>Full audit</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[#E7EAE6]">
            {data?.recentActivity && data.recentActivity.length > 0 ? (
              data.recentActivity.map((log) => (
                <div
                  key={log.id}
                  className="py-3 flex items-start gap-3 hover:bg-[#F8F9F7] px-2 rounded-xl transition-colors"
                >
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 text-[#3A8A55] border border-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                    <Shield className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#14201C] flex items-center gap-2">
                      <span className="font-mono text-[#3A8A55]">{log.action}</span>
                      <span className="text-[11px] text-[#6B7770] font-normal">
                        by {log.actor?.name || log.actor?.email || 'System'}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#6B7770] mt-0.5 flex items-center gap-2">
                      <span>{formatDateTimeIST(log.createdAt)}</span>
                      {log.ip && (
                        <>
                          <span>•</span>
                          <span className="font-mono">IP: {log.ip}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-[#6B7770]">
                No recent platform audit events logged yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
