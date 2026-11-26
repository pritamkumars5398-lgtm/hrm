import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  Plus,
  Download,
  Eye,
  Edit2,
  LogIn,
  AlertTriangle,
  Trash2,
  CheckCircle2,
  ShieldAlert,
  Archive,
  RefreshCw,
  ExternalLink,
  ChevronDown,
  Bell,
} from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import StatCard from '../components/shared/StatCard';
import FilterBar from '../components/shared/FilterBar';
import DataTable, { type Column } from '../components/shared/DataTable';
import StatusPill from '../components/shared/StatusPill';
import PlanBadge from '../components/shared/PlanBadge';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import SendReminderModal from '../components/SendReminderModal';
import { useSuperAdminAuthStore } from '../auth/superAdminAuthStore';
import {
  superAdminCompaniesService,
  type CompanyItem,
  type CompanyStatsResponse,
} from '../services/companiesService';
import { formatINR, formatDateIST, getDaysLeftBadge } from '../utils/formatters';

export default function CompaniesListPage() {
  const navigate = useNavigate();
  const { user } = useSuperAdminAuthStore();
  const isOwner = user?.role === 'owner';

  // Data state
  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [stats, setStats] = useState<CompanyStatsResponse | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & search
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [planFilter, setPlanFilter] = useState('');
  const [industryFilter, setIndustryFilter] = useState('');

  // Selection & Actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [actionCompany, setActionCompany] = useState<CompanyItem | null>(null);

  // Modals state
  const [showSuspendDialog, setShowSuspendDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showImpersonateModal, setShowImpersonateModal] = useState(false);
  const [impersonateReason, setImpersonateReason] = useState('');
  const [reminderCompany, setReminderCompany] = useState<CompanyItem | null>(null);
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  // Fetch stats and list
  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [listRes, statsRes] = await Promise.all([
        superAdminCompaniesService.list({
          page,
          limit,
          search: search.trim() || undefined,
          status: statusFilter || undefined,
          plan: planFilter || undefined,
          industry: industryFilter || undefined,
        }),
        superAdminCompaniesService.getStats(),
      ]);

      setCompanies(listRes.companies);
      setTotal(listRes.total);
      setStats(statsRes);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load companies.');
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, search, statusFilter, planFilter, industryFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Export CSV
  const handleExportCSV = () => {
    if (companies.length === 0) return;
    const headers = ['Company Name', 'Slug', 'Admin Email', 'Plan', 'Status', 'Employees', 'Subscription End', 'Created At'];
    const rows = companies.map((c) => [
      `"${c.name.replace(/"/g, '""')}"`,
      c.slug,
      c.adminEmail,
      c.plan,
      c.status,
      `${c.employeeCount}/${c.employeeLimit}`,
      c.subscriptionEndDate ? formatDateIST(c.subscriptionEndDate) : 'N/A',
      formatDateIST(c.createdAt),
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `keystone_companies_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Suspend action
  const handleToggleSuspend = async () => {
    if (!actionCompany) return;
    setIsSubmittingAction(true);
    try {
      await superAdminCompaniesService.toggleSuspend(actionCompany.id);
      setShowSuspendDialog(false);
      setActionCompany(null);
      await loadData();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to update company suspension state.');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  // Delete action
  const handleDeleteCompany = async () => {
    if (!actionCompany) return;
    setIsSubmittingAction(true);
    try {
      await superAdminCompaniesService.softDelete(actionCompany.id);
      setShowDeleteDialog(false);
      setActionCompany(null);
      await loadData();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to delete company.');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  // Impersonate action
  const handleImpersonate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionCompany || !impersonateReason.trim()) return;
    setIsSubmittingAction(true);
    try {
      const res = await superAdminCompaniesService.impersonate(actionCompany.id, impersonateReason.trim());

      // Store impersonation credentials in sessionStorage
      sessionStorage.setItem('keystone_impersonation_token', res.token);
      sessionStorage.setItem(
        'keystone_impersonation_info',
        JSON.stringify({
          companyId: actionCompany.id,
          companyName: actionCompany.name,
          slug: actionCompany.slug,
          impersonatedBy: user?.email || 'Platform Owner',
          reason: impersonateReason.trim(),
        }),
      );

      setShowImpersonateModal(false);
      setImpersonateReason('');
      setActionCompany(null);

      // Open company workspace in a new tab with query param
      const url = `${window.location.origin}/dashboard?impersonate=true&orgId=${actionCompany.id}&token=${encodeURIComponent(res.token)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to start impersonation session.');
    } finally {
      setIsSubmittingAction(false);
    }
  };

  // Bulk actions
  const handleBulkSuspend = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Are you sure you want to toggle suspension for ${selectedIds.length} companies?`)) return;
    setIsLoading(true);
    try {
      for (const id of selectedIds) {
        await superAdminCompaniesService.toggleSuspend(id);
      }
      setSelectedIds([]);
      await loadData();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Bulk operation failed.');
    } finally {
      setIsLoading(false);
    }
  };

  // Table columns
  const columns: Column<CompanyItem>[] = useMemo(
    () => [
      {
        key: 'name',
        header: 'Company',
        sortable: true,
        render: (row) => (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#3A8A55] border border-emerald-100 flex items-center justify-center font-display font-extrabold text-sm shrink-0">
              {row.logo ? (
                <img src={row.logo} alt={row.name} className="w-full h-full object-cover rounded-xl" />
              ) : (
                row.name.substring(0, 2).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <Link
                to={`/superadmin/companies/${row.id}`}
                className="font-semibold text-sm text-[#14201C] hover:text-[#3A8A55] transition-colors truncate block"
              >
                {row.name}
              </Link>
              <div className="text-xs text-[#6B7770] flex items-center gap-1.5 mt-0.5 truncate">
                <span>{row.adminEmail}</span>
                <span>•</span>
                <span className="font-mono text-[11px]">/{row.slug}</span>
              </div>
            </div>
          </div>
        ),
      },
      {
        key: 'plan',
        header: 'Plan',
        sortable: true,
        render: (row) => <PlanBadge plan={row.plan} />,
      },
      {
        key: 'employeeCount',
        header: 'Employees',
        sortable: true,
        render: (row) => {
          const isNearLimit = row.employeeLimit > 0 && row.employeeCount >= row.employeeLimit * 0.8;
          return (
            <div className="text-xs font-semibold">
              <span className={isNearLimit ? 'text-amber-600' : 'text-[#14201C]'}>
                {row.employeeCount}
              </span>
              <span className="text-[#6B7770]"> / {row.employeeLimit || '∞'}</span>
            </div>
          );
        },
      },
      {
        key: 'status',
        header: 'Status',
        sortable: true,
        render: (row) => <StatusPill status={row.status} />,
      },
      {
        key: 'subscriptionEndDate',
        header: 'Subscription',
        sortable: true,
        render: (row) => {
          if (!row.subscriptionEndDate) return <span className="text-xs text-[#6B7770]">No sub</span>;
          const badge = getDaysLeftBadge(row.daysLeft);
          return (
            <div>
              <div className="text-xs font-medium text-[#14201C]">
                {formatDateIST(row.subscriptionEndDate)}
              </div>
              <div className="text-[11px] mt-0.5">
                <span
                  className={
                    badge.variant === 'rose'
                      ? 'text-rose-600 font-semibold'
                      : badge.variant === 'amber'
                      ? 'text-amber-600 font-semibold'
                      : 'text-emerald-700'
                  }
                >
                  {badge.text}
                </span>
              </div>
            </div>
          );
        },
      },
      {
        key: 'createdAt',
        header: 'Created',
        sortable: true,
        render: (row) => (
          <span className="text-xs text-[#6B7770]">{formatDateIST(row.createdAt)}</span>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-6 pb-12">
      {/* 1. PAGE HEADER */}
      <PageHeader
        eyebrow="PLATFORM"
        title="Companies"
        count={total}
        description="Directory of all customer tenant organizations, subscriptions, and workspaces."
        actions={
          <div className="flex items-center gap-2.5">
            <Link
              to="/superadmin/companies/archived"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E7EAE6] bg-white hover:bg-[#F8F9F7] text-xs font-semibold text-[#6B7770] hover:text-[#14201C] transition-colors"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Archived</span>
            </Link>

            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E7EAE6] bg-white hover:bg-[#F8F9F7] text-xs font-semibold text-[#14201C] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <Link
              to="/superadmin/companies/new"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#52B183] to-[#3A8A55] hover:from-[#439c71] hover:to-[#327749] text-white text-xs font-semibold shadow-md transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Company</span>
            </Link>
          </div>
        }
      />

      {/* 2. STAT CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Companies"
          value={isLoading ? '—' : stats?.total ?? 0}
          icon={Building2}
          subtitle="All organizations in fleet"
        />
        <StatCard
          label="Active Companies"
          value={isLoading ? '—' : stats?.active ?? 0}
          icon={CheckCircle2}
          iconBg="bg-emerald-50 border-emerald-100"
          iconColor="text-emerald-600"
          subtitle="Currently operating normally"
        />
        <StatCard
          label="Inactive / Suspended"
          value={isLoading ? '—' : (stats?.suspended ?? 0) + (stats?.deleted ?? 0)}
          icon={ShieldAlert}
          iconBg="bg-rose-50 border-rose-100"
          iconColor="text-rose-600"
          subtitle={`${stats?.suspended ?? 0} suspended, ${stats?.deleted ?? 0} archived`}
        />
      </div>

      {/* 3. FILTER BAR */}
      <FilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search by name, admin email, slug, GST..."
        filters={[
          {
            key: 'status',
            label: 'Status',
            value: statusFilter,
            onChange: (val) => {
              setStatusFilter(val);
              setPage(1);
            },
            options: [
              { label: 'All Statuses', value: '' },
              { label: 'Active', value: 'active' },
              { label: 'Trial', value: 'trial' },
              { label: 'Suspended', value: 'suspended' },
              { label: 'Inactive', value: 'inactive' },
            ],
          },
          {
            key: 'plan',
            label: 'Plan',
            value: planFilter,
            onChange: (val) => {
              setPlanFilter(val);
              setPage(1);
            },
            options: [
              { label: 'All Plans', value: '' },
              { label: 'Silver', value: 'silver' },
              { label: 'Gold', value: 'gold' },
              { label: 'Platinum', value: 'platinum' },
            ],
          },
          {
            key: 'industry',
            label: 'Industry',
            value: industryFilter,
            onChange: (val) => {
              setIndustryFilter(val);
              setPage(1);
            },
            options: [
              { label: 'All Industries', value: '' },
              { label: 'Technology', value: 'Technology' },
              { label: 'Healthcare', value: 'Healthcare' },
              { label: 'Finance', value: 'Finance' },
              { label: 'Manufacturing', value: 'Manufacturing' },
              { label: 'Retail', value: 'Retail' },
            ],
          },
        ]}
        hasActiveFilters={Boolean(search || statusFilter || planFilter || industryFilter)}
        onClearFilters={() => {
          setSearch('');
          setStatusFilter('');
          setPlanFilter('');
          setIndustryFilter('');
          setPage(1);
        }}
        extraControls={
          selectedIds.length > 0 ? (
            <div className="flex items-center gap-2 pl-2 border-l border-[#E7EAE6]">
              <span className="text-xs font-semibold text-[#14201C]">
                {selectedIds.length} selected
              </span>
              <button
                type="button"
                onClick={handleBulkSuspend}
                className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 transition-colors"
              >
                Toggle Suspend
              </button>
            </div>
          ) : undefined
        }
      />

      {/* ERROR NOTICE */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* 4. DATA TABLE */}
      <DataTable
        columns={columns}
        data={companies}
        isLoading={isLoading}
        selectable
        selectedIds={selectedIds}
        onSelectIds={setSelectedIds}
        pageSize={limit}
        emptyTitle="No companies found"
        emptyDescription="Try adjusting your search criteria or add your first company workspace."
        rowActions={(row) => (
          <div className="flex items-center justify-end gap-1.5">
            {/* Send Reminder */}
            <button
              type="button"
              title="Send Reminder / Notice"
              onClick={() => {
                setReminderCompany(row);
                setShowReminderModal(true);
              }}
              className="p-1.5 rounded-lg text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
            </button>

            {/* View */}
            <Link
              to={`/superadmin/companies/${row.id}`}
              title="View Company Details"
              className="p-1.5 rounded-lg text-[#6B7770] hover:text-[#14201C] hover:bg-[#F8F9F7] transition-colors"
            >
              <Eye className="w-4 h-4" />
            </Link>

            {/* Edit */}
            <Link
              to={`/superadmin/companies/${row.id}/edit`}
              title="Edit Company"
              className="p-1.5 rounded-lg text-[#6B7770] hover:text-[#14201C] hover:bg-[#F8F9F7] transition-colors"
            >
              <Edit2 className="w-4 h-4" />
            </Link>

            {/* Login as Admin (Impersonate) */}
            {isOwner && (
              <button
                type="button"
                title="Login as Company Admin (Impersonate)"
                onClick={() => {
                  setActionCompany(row);
                  setShowImpersonateModal(true);
                }}
                className="p-1.5 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
              </button>
            )}

            {/* Suspend / Activate */}
            <button
              type="button"
              title={row.status === 'suspended' ? 'Activate Company' : 'Suspend Company'}
              onClick={() => {
                setActionCompany(row);
                setShowSuspendDialog(true);
              }}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                row.status === 'suspended'
                  ? 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50'
                  : 'text-amber-600 hover:text-amber-700 hover:bg-amber-50'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </button>

            {/* Soft Delete */}
            <button
              type="button"
              title="Delete Company"
              onClick={() => {
                setActionCompany(row);
                setShowDeleteDialog(true);
              }}
              className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      />

      {/* 5. SUSPEND CONFIRMATION DIALOG */}
      <ConfirmDialog
        isOpen={showSuspendDialog}
        onClose={() => {
          setShowSuspendDialog(false);
          setActionCompany(null);
        }}
        onConfirm={handleToggleSuspend}
        title={actionCompany?.status === 'suspended' ? 'Reactivate Company Account?' : 'Suspend Company Account?'}
        description={
          actionCompany?.status === 'suspended'
            ? `Reactivating "${actionCompany?.name}" will restore full login and workspace access for all company HR admins and employees immediately.`
            : `Suspending "${actionCompany?.name}" will instantly block all company HR admins and employees from logging into the workspace. All data remains preserved in the database.`
        }
        confirmLabel={actionCompany?.status === 'suspended' ? 'Reactivate Workspace' : 'Suspend Account'}
        variant={actionCompany?.status === 'suspended' ? 'primary' : 'warning'}
        isLoading={isSubmittingAction}
      />

      {/* 6. SOFT DELETE CONFIRMATION DIALOG (Requires typing company name) */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => {
          setShowDeleteDialog(false);
          setActionCompany(null);
        }}
        onConfirm={handleDeleteCompany}
        title={`Soft Delete "${actionCompany?.name}"?`}
        description={`This will move the company workspace to the Archived view for 30 days. All active logins will be disabled. To confirm this action, please type the exact company name "${actionCompany?.name}" below.`}
        confirmLabel="Soft Delete Company"
        variant="danger"
        confirmKeyword={actionCompany?.name || ''}
        isLoading={isSubmittingAction}
      />

      {/* 7. IMPERSONATION MODAL (Owner only with reason) */}
      {showImpersonateModal && actionCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white rounded-3xl border border-[#E7EAE6] shadow-2xl p-6 overflow-hidden">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#3A8A55] border border-emerald-100 flex items-center justify-center shrink-0">
                <LogIn className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#14201C]">
                  Login as Admin ({actionCompany.name})
                </h3>
                <p className="text-xs text-[#6B7770]">
                  Audit-logged temporary impersonation session
                </p>
              </div>
            </div>

            <form onSubmit={handleImpersonate} className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200/80 text-xs text-amber-900 leading-relaxed">
                <strong>Platform Security Notice:</strong> You are accessing this customer workspace in read-only audit mode. A permanent log entry will be saved with your identity, IP, and reason.
              </div>

              <div>
                <label className="block text-xs font-bold text-[#14201C] uppercase tracking-wider mb-1.5">
                  Reason for Access <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={impersonateReason}
                  onChange={(e) => setImpersonateReason(e.target.value)}
                  placeholder="e.g. Investigating attendance payroll calculation discrepancy reported in ticket #102..."
                  className="w-full p-3 rounded-xl border border-[#E7EAE6] text-xs text-[#14201C] focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30 focus:border-[#3A8A55]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowImpersonateModal(false);
                    setImpersonateReason('');
                    setActionCompany(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-[#E7EAE6] text-xs font-semibold text-[#6B7770] hover:text-[#14201C] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!impersonateReason.trim() || isSubmittingAction}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#3A8A55] hover:bg-[#327749] text-white text-xs font-semibold shadow-md transition-all disabled:opacity-50 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{isSubmittingAction ? 'Connecting...' : 'Launch Workspace'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SEND REMINDER MODAL */}
      <SendReminderModal
        isOpen={showReminderModal}
        onClose={() => {
          setShowReminderModal(false);
          setReminderCompany(null);
        }}
        companyId={reminderCompany?.id}
        companyName={reminderCompany?.name}
      />
    </div>
  );
}
