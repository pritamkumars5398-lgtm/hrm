import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  Download,
  Calendar,
  DollarSign,
  Users,
  UserX,
  FileCheck2,
  Award,
  Layers,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  PieChart,
  Activity,
  CheckCircle2,
} from 'lucide-react';
import { analyticsService, type AnalyticsResponse } from '../services/analyticsService';

function formatINR(val: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(val);
}

export default function AnalyticsPage() {
  const [range, setRange] = useState<'7d' | '30d' | '90d' | '12m' | 'custom'>('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<'csv' | 'pdf' | null>(null);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await analyticsService.getAnalytics({
        range,
        from: range === 'custom' ? customFrom : undefined,
        to: range === 'custom' ? customTo : undefined,
      });
      setData(res);
    } catch (err) {
      console.error('Analytics fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [range]);

  const handleDownloadCsv = async () => {
    setDownloading('csv');
    try {
      await analyticsService.downloadCsv({
        range,
        from: customFrom || undefined,
        to: customTo || undefined,
      });
    } catch (err) {
      alert('Failed to download CSV.');
    } finally {
      setDownloading(null);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloading('pdf');
    try {
      await analyticsService.downloadPdf({
        range,
        from: customFrom || undefined,
        to: customTo || undefined,
      });
    } catch (err) {
      alert('Failed to download PDF summary report.');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-pine mb-1">
            EXECUTIVE INTELLIGENCE
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Platform Analytics & Growth
          </h1>
          <p className="text-sm text-muted mt-1">
            Cohort retention, subscription churn, MRR velocity, and fleet utilization metrics.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleDownloadCsv}
            disabled={downloading === 'csv'}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-hairline text-xs font-semibold text-ink hover:bg-paper transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-pine" />
            <span>{downloading === 'csv' ? 'Exporting...' : 'Export CSV'}</span>
          </button>

          <button
            onClick={handleDownloadPdf}
            disabled={downloading === 'pdf'}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-pine to-pine text-white text-xs font-semibold hover:opacity-95 transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{downloading === 'pdf' ? 'Generating PDF...' : 'Executive PDF'}</span>
          </button>
        </div>
      </div>

      {/* Date Range Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-hairline">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {[
            { id: '7d', label: 'Last 7 Days' },
            { id: '30d', label: 'Last 30 Days' },
            { id: '90d', label: 'Last 90 Days' },
            { id: '12m', label: 'Past Year' },
            { id: 'custom', label: 'Custom Range' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setRange(item.id as any)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer whitespace-nowrap ${
                range === item.id
                  ? 'bg-pine-deep text-white'
                  : 'bg-paper text-muted hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {range === 'custom' && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-hairline bg-paper text-xs text-ink"
            />
            <span className="text-xs text-muted">to</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-hairline bg-paper text-xs text-ink"
            />
            <button
              onClick={fetchAnalytics}
              className="h-8 px-3 rounded-lg bg-pine text-white text-xs font-semibold hover:bg-pine-deep"
            >
              Apply
            </button>
          </div>
        )}

        <div className="text-xs font-medium text-muted">
          Active Period:{' '}
          <strong className="text-ink font-semibold">
            {data?.periodLabel || 'Last 30 Days'}
          </strong>
        </div>
      </div>

      {loading ? (
        <div className="p-16 text-center bg-white rounded-2xl border border-hairline">
          <div className="w-8 h-8 border-2 border-pine border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <span className="text-xs text-muted">Calculating platform aggregate metrics...</span>
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Top KPI Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white border border-hairline flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted">
                  MONTHLY RECURRING (MRR)
                </span>
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-pine flex items-center justify-center">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="font-display text-2xl font-bold text-ink">
                  {formatINR(data.summary.mrr)}
                </div>
                <div className="text-xs text-muted mt-0.5">
                  Annualized ARR: {formatINR(data.summary.arr)}
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-hairline flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted">
                  ACTIVE WORKSPACES
                </span>
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="font-display text-2xl font-bold text-ink">
                  {data.summary.activeCompanies} Companies
                </div>
                <div className="text-xs text-emerald-600 font-medium mt-0.5">
                  +{data.summary.newCompanies} new registrations in period
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-hairline flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted">
                  CHURN RATE
                </span>
                <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                  <UserX className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="font-display text-2xl font-bold text-ink">
                  {data.summary.churnRate.toFixed(1)}%
                </div>
                <div className="text-xs text-muted mt-0.5">
                  {data.summary.churnedCompanies} cancellations recorded
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-hairline flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted">
                  LEAD CONVERSION RATE
                </span>
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-gold flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="font-display text-2xl font-bold text-ink">
                  {data.summary.leadConversionRate.toFixed(1)}%
                </div>
                <div className="text-xs text-muted mt-0.5">
                  {data.summary.convertedLeads} won from {data.summary.totalLeads} enquiries
                </div>
              </div>
            </div>
          </div>

          {/* Plan Mix and Module Utilization */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Plan Distribution */}
            <div className="p-6 rounded-2xl bg-white border border-hairline space-y-5">
              <div className="flex items-center justify-between border-b border-hairline pb-3">
                <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-pine" />
                  Subscription Plan Revenue Mix
                </h3>
                <span className="text-xs text-muted">Active Tiers</span>
              </div>

              <div className="space-y-4">
                {data.planMix.map((p) => (
                  <div key={p.planKey} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold uppercase tracking-wider text-ink">
                        {p.planKey} Plan
                      </span>
                      <span className="font-semibold text-ink">
                        {p.count} companies ({p.share.toFixed(1)}%) • {formatINR(p.mrr)}/mo
                      </span>
                    </div>

                    <div className="w-full h-2.5 rounded-full bg-paper overflow-hidden border border-hairline">
                      <div
                        className={`h-full rounded-full ${
                          p.planKey === 'platinum'
                            ? 'bg-gold'
                            : p.planKey === 'gold'
                            ? 'bg-pine'
                            : 'bg-indigo-500'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(8, p.share))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-hairline flex items-center justify-between text-xs text-muted">
                <span>Renewals vs Cancellations:</span>
                <span className="font-semibold text-ink">
                  {data.renewalsVsCancellations.renewals} Renewed /{' '}
                  {data.renewalsVsCancellations.cancellations} Cancelled
                </span>
              </div>
            </div>

            {/* Platform Module Activity */}
            <div className="p-6 rounded-2xl bg-white border border-hairline space-y-5">
              <div className="flex items-center justify-between border-b border-hairline pb-3">
                <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
                  <Activity className="w-4 h-4 text-pine" />
                  Tenant Module Utilization
                </h3>
                <span className="text-xs text-muted">Live Telemetry</span>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="p-4 rounded-xl bg-paper border border-hairline">
                  <div className="text-[11px] font-bold uppercase text-muted">
                    Biometric Punches
                  </div>
                  <div className="text-xl font-bold text-ink mt-1">
                    {data.moduleUsage.punches.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] text-muted mt-0.5">Clock-in/out records</div>
                </div>

                <div className="p-4 rounded-xl bg-paper border border-hairline">
                  <div className="text-[11px] font-bold uppercase text-muted">
                    Leave Requests
                  </div>
                  <div className="text-xl font-bold text-ink mt-1">
                    {data.moduleUsage.leaves.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] text-muted mt-0.5">Vacation & sick filings</div>
                </div>

                <div className="p-4 rounded-xl bg-paper border border-hairline">
                  <div className="text-[11px] font-bold uppercase text-muted">
                    Payslips Dispatched
                  </div>
                  <div className="text-xl font-bold text-ink mt-1">
                    {data.moduleUsage.payslips.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] text-muted mt-0.5">Processed payroll records</div>
                </div>

                <div className="p-4 rounded-xl bg-paper border border-hairline">
                  <div className="text-[11px] font-bold uppercase text-muted">
                    Support Desk SLA
                  </div>
                  <div className="text-xl font-bold text-ink mt-1">
                    {data.supportSla.avgResolutionHours} hrs
                  </div>
                  <div className="text-[11px] text-muted mt-0.5">
                    {data.supportSla.resolvedRate.toFixed(0)}% resolved on time
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Top Companies Leaderboard */}
          <div className="p-6 rounded-2xl bg-white border border-hairline space-y-4">
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <div>
                <h3 className="font-display text-base font-bold text-ink">
                  Top Companies by Workforce Size
                </h3>
                <p className="text-xs text-muted">
                  Largest active organizations hosted on your Keystone HRM fleet.
                </p>
              </div>
              <span className="text-xs font-semibold text-pine bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                Top 10 Workspaces
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-hairline text-[10px] font-bold uppercase tracking-wider text-muted bg-paper">
                    <th className="py-2.5 px-4">Rank</th>
                    <th className="py-2.5 px-4">Company Name</th>
                    <th className="py-2.5 px-4">Active Plan</th>
                    <th className="py-2.5 px-4">Account Status</th>
                    <th className="py-2.5 px-4 text-right">Workforce Count</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline text-xs">
                  {data.topCompanies.map((comp, idx) => (
                    <tr key={comp.id} className="hover:bg-paper/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-muted">#{idx + 1}</td>
                      <td className="py-3 px-4 font-semibold text-ink">{comp.name}</td>
                      <td className="py-3 px-4">
                        <span className="uppercase text-[11px] font-bold text-pine">
                          {comp.plan}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                          {comp.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-ink">
                        {comp.employees} employees
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
