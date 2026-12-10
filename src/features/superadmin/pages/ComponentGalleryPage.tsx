import React, { useState } from 'react';
import {
  Building2,
  CreditCard,
  Users,
  ShieldCheck,
  TrendingUp,
  AlertTriangle,
  Plus,
  Trash2,
  Sparkles,
  Layers,
  Inbox,
  Filter,
} from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import StatCard from '../components/shared/StatCard';
import StatusPill from '../components/shared/StatusPill';
import PlanBadge from '../components/shared/PlanBadge';
import DataTable, { type Column } from '../components/shared/DataTable';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import EmptyState from '../components/shared/EmptyState';
import ChartCard from '../components/shared/ChartCard';
import FilterBar from '../components/shared/FilterBar';
import { useToast } from '../components/shared/Toast';

interface DemoCompany {
  id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  mrr: string;
  employees: number;
}

const DEMO_COMPANIES: DemoCompany[] = [
  { id: '1', name: 'Alderway Labs', slug: 'alderway-labs', plan: 'platinum', status: 'active', mrr: '₹29,999', employees: 42 },
  { id: '2', name: 'Divine Labs', slug: 'divine-labs', plan: 'gold', status: 'active', mrr: '₹12,999', employees: 18 },
  { id: '3', name: 'Max Lab Tech', slug: 'max-lab', plan: 'silver', status: 'trial', mrr: '₹4,999', employees: 9 },
  { id: '4', name: 'Diya Enterprise', slug: 'diya-ent', plan: 'silver', status: 'expiring', mrr: '₹4,999', employees: 14 },
  { id: '5', name: 'Zenith Soft', slug: 'zenith-soft', plan: 'gold', status: 'suspended', mrr: '₹12,999', employees: 27 },
  { id: '6', name: 'Krypton Labs', slug: 'krypton-labs', plan: 'silver', status: 'expired', mrr: '₹0', employees: 5 },
];

export default function ComponentGalleryPage() {
  const { success, error, info } = useToast();

  // State for ConfirmDialog demo
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [typedConfirmOpen, setTypedConfirmOpen] = useState(false);

  // State for FilterBar demo
  const [searchValue, setSearchValue] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // State for DataTable demo
  const [selectedIds, setSelectedIds] = useState<string[]>(['1']);

  const filteredData = DEMO_COMPANIES.filter((item) => {
    if (searchValue && !item.name.toLowerCase().includes(searchValue.toLowerCase())) return false;
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    return true;
  });

  const columns: Column<DemoCompany>[] = [
    {
      key: 'name',
      header: 'Company',
      sortable: true,
      render: (row) => (
        <div>
          <div className="font-semibold text-[#14201C]">{row.name}</div>
          <div className="text-xs text-[#6B7770] font-mono">{row.slug}</div>
        </div>
      ),
    },
    {
      key: 'plan',
      header: 'Plan Tier',
      render: (row) => <PlanBadge plan={row.plan} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusPill status={row.status} />,
    },
    {
      key: 'employees',
      header: 'Employees',
      sortable: true,
      align: 'right',
      render: (row) => <span className="font-mono text-xs">{row.employees}</span>,
    },
    {
      key: 'mrr',
      header: 'Monthly MRR',
      sortable: true,
      align: 'right',
      render: (row) => <span className="font-semibold font-mono text-xs text-[#14201C]">{row.mrr}</span>,
    },
  ];

  return (
    <div className="space-y-10 pb-16">
      {/* 1. Page Header Component */}
      <section>
        <div className="text-xs font-mono uppercase tracking-widest text-[#6B7770] mb-2">01 · Page Header</div>
        <div className="p-6 bg-white rounded-2xl border border-[#E7EAE6] shadow-sm">
          <PageHeader
            eyebrow="PLATFORM DESIGN SYSTEM"
            title="Shared UI Components Gallery"
            count="10 Components"
            description="Production-grade, reusable UI building blocks crafted for the Keystone Super Admin platform console."
            breadcrumbs={[
              { label: 'SuperAdmin', href: '/superadmin' },
              { label: 'Design System', href: '/superadmin/_components' },
              { label: 'Gallery' },
            ]}
            actions={
              <button
                type="button"
                onClick={() => success('Sample action clicked!')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#52B183] to-[#3A8A55] text-white text-xs font-semibold shadow-sm hover:opacity-95"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Primary Action</span>
              </button>
            }
          />
        </div>
      </section>

      {/* 2. Stat Cards */}
      <section>
        <div className="text-xs font-mono uppercase tracking-widest text-[#6B7770] mb-2">02 · Stat Cards (KPIs)</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Platform MRR"
            value="₹31,20,000"
            icon={CreditCard}
            trend={{ value: '+14.2%', isPositive: true, label: 'vs last month' }}
          />
          <StatCard
            label="Active Companies"
            value="48"
            icon={Building2}
            trend={{ value: '+6 new', isPositive: true, label: 'this billing cycle' }}
          />
          <StatCard
            label="Expiring Trials"
            value="7"
            icon={AlertTriangle}
            iconBg="bg-amber-50 border-amber-100"
            iconColor="text-amber-700"
            trend={{ value: '3 in 48h', isPositive: false, label: 'action required' }}
          />
          <StatCard
            label="Platform Uptime"
            value="99.98%"
            icon={ShieldCheck}
            iconBg="bg-indigo-50 border-indigo-100"
            iconColor="text-indigo-700"
            subtitle="All services operational"
          />
        </div>
      </section>

      {/* 3. Status Pills & Plan Badges */}
      <section>
        <div className="text-xs font-mono uppercase tracking-widest text-[#6B7770] mb-2">03 · Status Pills & Plan Badges</div>
        <div className="p-6 bg-white rounded-2xl border border-[#E7EAE6] shadow-sm space-y-6">
          <div>
            <h4 className="text-xs font-bold text-[#14201C] uppercase tracking-wider mb-3">Status Pills</h4>
            <div className="flex flex-wrap gap-2.5 items-center">
              <StatusPill status="active" />
              <StatusPill status="trial" />
              <StatusPill status="expiring" />
              <StatusPill status="suspended" />
              <StatusPill status="expired" />
              <StatusPill status="paid" />
              <StatusPill status="pending" />
              <StatusPill status="failed" />
            </div>
          </div>

          <div className="pt-4 border-t border-[#E7EAE6]">
            <h4 className="text-xs font-bold text-[#14201C] uppercase tracking-wider mb-3">Plan Badges</h4>
            <div className="flex flex-wrap gap-3 items-center">
              <PlanBadge plan="silver" showPrice />
              <PlanBadge plan="gold" showPrice />
              <PlanBadge plan="platinum" showPrice />
            </div>
          </div>
        </div>
      </section>

      {/* 4. Filter Bar & Data Table */}
      <section>
        <div className="text-xs font-mono uppercase tracking-widest text-[#6B7770] mb-2">04 · Filter Bar & Data Table</div>
        <FilterBar
          searchValue={searchValue}
          onSearchChange={setSearchValue}
          searchPlaceholder="Search companies by name..."
          filters={[
            {
              key: 'status',
              label: 'Status',
              value: statusFilter,
              onChange: setStatusFilter,
              options: [
                { label: 'All Statuses', value: 'all' },
                { label: 'Active', value: 'active' },
                { label: 'Trial', value: 'trial' },
                { label: 'Expiring', value: 'expiring' },
                { label: 'Suspended', value: 'suspended' },
                { label: 'Expired', value: 'expired' },
              ],
            },
          ]}
          hasActiveFilters={searchValue !== '' || statusFilter !== 'all'}
          onClearFilters={() => {
            setSearchValue('');
            setStatusFilter('all');
          }}
        />

        <DataTable
          columns={columns}
          data={filteredData}
          selectable
          selectedIds={selectedIds}
          onSelectIds={setSelectedIds}
          rowActions={(row) => (
            <button
              type="button"
              onClick={() => info(`Inspecting company: ${row.name}`)}
              className="text-xs font-medium text-[#3A8A55] hover:underline"
            >
              Manage
            </button>
          )}
        />
      </section>

      {/* 5. Chart Card */}
      <section>
        <div className="text-xs font-mono uppercase tracking-widest text-[#6B7770] mb-2">05 · Chart Card</div>
        <ChartCard
          title="Platform Monthly Recurring Revenue (MRR)"
          subtitle="Consolidated subscription billings across all customer workspaces (IST)"
          timeFilter={
            <div className="inline-flex rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] p-0.5 text-xs font-medium">
              <button className="px-2.5 py-1 rounded-lg bg-white shadow-xs font-semibold text-[#14201C]">Last 30 Days</button>
              <button className="px-2.5 py-1 text-[#6B7770] hover:text-[#14201C]">Quarter</button>
              <button className="px-2.5 py-1 text-[#6B7770] hover:text-[#14201C]">Year</button>
            </div>
          }
        >
          <div className="flex flex-col items-center justify-center text-[#6B7770] space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#3A8A55] flex items-center justify-center">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div className="text-sm font-semibold text-[#14201C]">₹31,20,000 Projected Annual Run Rate</div>
            <div className="text-xs text-[#6B7770]">Recharts / SVG charting canvas container</div>
          </div>
        </ChartCard>
      </section>

      {/* 6. Empty State */}
      <section>
        <div className="text-xs font-mono uppercase tracking-widest text-[#6B7770] mb-2">06 · Empty State</div>
        <EmptyState
          icon={Inbox}
          title="No unresolved support tickets"
          description="Every incoming customer ticket across all 5 company tenants has been answered."
          action={{
            label: 'View Ticket Archive',
            onClick: () => info('Opening ticket archive...'),
          }}
        />
      </section>

      {/* 7. Dialogs & Toasts */}
      <section>
        <div className="text-xs font-mono uppercase tracking-widest text-[#6B7770] mb-2">07 · Confirm Dialogs & Toasts</div>
        <div className="p-6 bg-white rounded-2xl border border-[#E7EAE6] shadow-sm flex flex-wrap gap-3 items-center">
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100"
          >
            Open Standard Confirm Dialog
          </button>

          <button
            type="button"
            onClick={() => setTypedConfirmOpen(true)}
            className="px-4 py-2.5 rounded-xl border border-rose-600 bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 shadow-sm"
          >
            Open Strict Keyword Confirm Dialog
          </button>

          <button
            type="button"
            onClick={() => success('Subscription plan updated successfully!')}
            className="px-4 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
          >
            Trigger Success Toast
          </button>

          <button
            type="button"
            onClick={() => error('Payment gateway webhook connection failed.')}
            className="px-4 py-2.5 rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] text-rose-700 text-xs font-semibold hover:bg-rose-50"
          >
            Trigger Error Toast
          </button>
        </div>
      </section>

      {/* Standard Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          success('Action confirmed successfully.');
        }}
        title="Suspend Company Workspace"
        description="Are you sure you want to suspend access for this company? All their employees will be blocked from logging in."
        confirmLabel="Suspend Workspace"
        variant="warning"
      />

      {/* Strict Typed Confirm Dialog */}
      <ConfirmDialog
        isOpen={typedConfirmOpen}
        onClose={() => setTypedConfirmOpen(false)}
        onConfirm={() => {
          setTypedConfirmOpen(false);
          error('Company Alderway Labs permanently removed.');
        }}
        title="Permanently Delete Company"
        description="This action is irreversible. All employee profiles, payroll data, and attendance records will be purged."
        confirmLabel="Delete Permanently"
        confirmKeyword="Alderway Labs"
        variant="danger"
      />
    </div>
  );
}
