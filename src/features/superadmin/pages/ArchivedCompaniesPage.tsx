import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  RotateCcw,
  Trash2,
  AlertTriangle,
  Building2,
  Clock,
  ShieldAlert,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import EmptyState from '../components/shared/EmptyState';
import { useSuperAdminAuthStore } from '../auth/superAdminAuthStore';
import { superAdminCompaniesService } from '../services/companiesService';
import { formatDateIST } from '../utils/formatters';

interface ArchivedCompany {
  id: string;
  name: string;
  slug: string;
  adminEmail: string;
  deletedAt: string;
  daysUntilPurge: number;
}

export default function ArchivedCompaniesPage() {
  const { user } = useSuperAdminAuthStore();
  const isOwner = user?.role === 'owner';

  const [archivedList, setArchivedList] = useState<ArchivedCompany[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Dialog states
  const [selectedCompany, setSelectedCompany] = useState<ArchivedCompany | null>(null);
  const [showRestoreDialog, setShowRestoreDialog] = useState(false);
  const [showPermanentDeleteDialog, setShowPermanentDeleteDialog] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadArchived = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await superAdminCompaniesService.listArchived();
      setArchivedList(data);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load archived companies.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadArchived();
  }, [loadArchived]);

  const handleRestore = async () => {
    if (!selectedCompany) return;
    setIsSubmitting(true);
    try {
      await superAdminCompaniesService.restore(selectedCompany.id);
      setShowRestoreDialog(false);
      setSelectedCompany(null);
      await loadArchived();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to restore company.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePermanentDelete = async () => {
    if (!selectedCompany) return;
    setIsSubmitting(true);
    try {
      await superAdminCompaniesService.permanentDelete(selectedCompany.id);
      setShowPermanentDeleteDialog(false);
      setSelectedCompany(null);
      await loadArchived();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Permanent deletion failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* 1. PAGE HEADER */}
      <PageHeader
        eyebrow="DATA RETENTION & RECOVERY"
        title="Archived Companies"
        count={archivedList.length}
        breadcrumbs={[
          { label: 'Platform', href: '/superadmin' },
          { label: 'Companies', href: '/superadmin/companies' },
          { label: 'Archived' },
        ]}
        description="Review soft-deleted organizations within the 30-day retention grace period. Restore accounts or execute permanent purge."
      />

      {/* ERROR NOTICE */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* 2. ARCHIVED LIST */}
      <div className="bg-white rounded-3xl border border-[#E7EAE6] shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-16 text-center text-sm text-[#6B7770] flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-[#3A8A55]" />
            <span>Scanning archived company retention records...</span>
          </div>
        ) : archivedList.length === 0 ? (
          <div className="p-12">
            <EmptyState
              icon={Archive}
              title="Archive is Empty"
              description="There are currently no soft-deleted companies within the 30-day retention window."
              action={{
                label: 'Return to Companies',
                onClick: () => window.location.assign('/superadmin/companies'),
              }}
            />
          </div>
        ) : (
          <div className="divide-y divide-[#E7EAE6]">
            {archivedList.map((company) => (
              <div
                key={company.id}
                className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-[#F8F9F7]/60 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center font-bold text-sm shrink-0">
                    <Archive className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="font-display text-base font-bold text-[#14201C]">
                        {company.name}
                      </h3>
                      <span className="font-mono text-xs text-[#6B7770]">
                        /{company.slug}
                      </span>
                    </div>

                    <div className="text-xs text-[#6B7770] flex items-center gap-3 mt-1 flex-wrap">
                      <span>Admin: {company.adminEmail}</span>
                      <span>•</span>
                      <span>Deleted on {formatDateIST(company.deletedAt)}</span>
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{company.daysUntilPurge} days left until permanent purge</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center">
                  {/* Restore */}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCompany(company);
                      setShowRestoreDialog(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#3A8A55] border border-emerald-200 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore Workspace</span>
                  </button>

                  {/* Permanent Delete (Owner only) */}
                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCompany(company);
                        setShowPermanentDeleteDialog(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Permanent Purge</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. RESTORE CONFIRMATION DIALOG */}
      <ConfirmDialog
        isOpen={showRestoreDialog}
        onClose={() => {
          setShowRestoreDialog(false);
          setSelectedCompany(null);
        }}
        onConfirm={handleRestore}
        title={`Restore "${selectedCompany?.name}"?`}
        description={`This will reactivate "${selectedCompany?.name}" and restore all associated admin memberships, employee profiles, and workspace settings back into the active fleet.`}
        confirmLabel="Restore Workspace"
        variant="primary"
        isLoading={isSubmitting}
      />

      {/* 4. PERMANENT DELETE DIALOG (Owner only, requires typing company name) */}
      <ConfirmDialog
        isOpen={showPermanentDeleteDialog}
        onClose={() => {
          setShowPermanentDeleteDialog(false);
          setSelectedCompany(null);
        }}
        onConfirm={handlePermanentDelete}
        title={`PERMANENTLY PURGE "${selectedCompany?.name}"?`}
        description={`WARNING: This is an irreversible destructive operation. All company records, employee profiles, memberships, and subscription history will be permanently wiped from the database. To confirm, type the company name "${selectedCompany?.name}" below.`}
        confirmLabel="Permanently Purge Records"
        variant="danger"
        confirmKeyword={selectedCompany?.name || ''}
        isLoading={isSubmitting}
      />
    </div>
  );
}
