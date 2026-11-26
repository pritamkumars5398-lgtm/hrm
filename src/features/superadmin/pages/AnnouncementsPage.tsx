import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bell,
  Plus,
  Search,
  Filter,
  Calendar,
  Layers,
  Send,
  AlertTriangle,
  Info,
  Wrench,
  Sparkles,
  Copy,
  Trash2,
  XCircle,
  Edit2,
  Building2,
  Mail,
  Eye,
  CheckCircle2,
} from 'lucide-react';
import {
  announcementsService,
  type PlatformAnnouncement,
  type CreateAnnouncementPayload,
} from '../services/announcementsService';
import { superAdminCompaniesService } from '../services/companiesService';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import EmptyState from '../components/shared/EmptyState';

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<PlatformAnnouncement[]>([]);
  const [stats, setStats] = useState({ total: 0, live: 0, scheduled: 0, draft: 0, ended: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [companies, setCompanies] = useState<Array<{ id: string; name: string }>>([]);

  // Form State
  const [formData, setFormData] = useState<CreateAnnouncementPayload>({
    title: '',
    body: '',
    audience: 'all',
    targetPlans: ['silver', 'gold', 'platinum'],
    targetCompanyIds: [],
    delivery: 'banner',
    severity: 'info',
    status: 'live',
    startDate: '',
    endDate: '',
  });

  // Action Dialogs
  const [deleteTarget, setDeleteTarget] = useState<PlatformAnnouncement | null>(null);
  const [endTarget, setEndTarget] = useState<PlatformAnnouncement | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const res = await announcementsService.list({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        severity: severityFilter !== 'all' ? severityFilter : undefined,
        search: searchTerm || undefined,
      });
      setAnnouncements(res.announcements);
      setStats(res.stats);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to load platform announcements.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, [statusFilter, severityFilter, searchTerm]);

  useEffect(() => {
    superAdminCompaniesService
      .list({ limit: 100 })
      .then((res) => setCompanies(res.companies.map((c) => ({ id: c.id, name: c.name }))))
      .catch(() => {});
  }, []);

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData({
      title: '',
      body: '',
      audience: 'all',
      targetPlans: ['silver', 'gold', 'platinum'],
      targetCompanyIds: [],
      delivery: 'banner',
      severity: 'info',
      status: 'live',
      startDate: new Date().toISOString().slice(0, 16),
      endDate: '',
    });
    setShowModal(true);
  };

  const handleOpenEdit = (ann: PlatformAnnouncement) => {
    setEditingId(ann.id);
    setFormData({
      title: ann.title,
      body: ann.body,
      audience: ann.audience,
      targetPlans: ann.targetPlans || [],
      targetCompanyIds: ann.targetCompanyIds || [],
      delivery: ann.delivery,
      severity: ann.severity,
      status: ann.status === 'ended' ? 'draft' : ann.status,
      startDate: ann.startDate ? new Date(ann.startDate).toISOString().slice(0, 16) : '',
      endDate: ann.endDate ? new Date(ann.endDate).toISOString().slice(0, 16) : '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.body.trim()) return;

    setSubmitting(true);
    try {
      if (editingId) {
        await announcementsService.update(editingId, formData);
      } else {
        await announcementsService.create(formData);
      }
      setShowModal(false);
      fetchAnnouncements();
    } catch (err: any) {
      alert(err.message || 'Failed to save announcement.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      await announcementsService.duplicate(id);
      fetchAnnouncements();
    } catch (err: any) {
      alert(err.message || 'Duplicate failed.');
    }
  };

  const handleEndNow = async () => {
    if (!endTarget) return;
    try {
      await announcementsService.end(endTarget.id);
      setEndTarget(null);
      fetchAnnouncements();
    } catch (err: any) {
      alert(err.message || 'Failed to end announcement.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await announcementsService.delete(deleteTarget.id);
      setDeleteTarget(null);
      fetchAnnouncements();
    } catch (err: any) {
      alert(err.message || 'Failed to delete announcement.');
    }
  };

  const getSeverityBadge = (sev: string) => {
    switch (sev) {
      case 'warning':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertTriangle className="w-3.5 h-3.5" /> Warning
          </span>
        );
      case 'maintenance':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Wrench className="w-3.5 h-3.5" /> Maintenance
          </span>
        );
      case 'new_feature':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Sparkles className="w-3.5 h-3.5" /> New Feature
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <Info className="w-3.5 h-3.5" /> Information
          </span>
        );
    }
  };

  const getStatusPill = (st: string) => {
    switch (st) {
      case 'live':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100/70 text-emerald-800 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live
          </span>
        );
      case 'scheduled':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
            <Calendar className="w-3.5 h-3.5" /> Scheduled
          </span>
        );
      case 'draft':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
            Draft
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500 border border-gray-200">
            Ended
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#3A8A55] mb-1">
            COMMUNICATION & NOTICES
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14201C]">
            Platform Announcements
          </h1>
          <p className="text-sm text-[#6B7770] mt-1">
            Publish fleet-wide banners, scheduled maintenance notices, and product updates across customer companies.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#52B183] to-[#3A8A55] text-white font-semibold text-sm shadow-sm hover:opacity-95 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Announcement</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        {[
          { label: 'ALL NOTICES', val: stats.total, color: 'text-[#14201C]' },
          { label: 'LIVE NOW', val: stats.live, color: 'text-emerald-600' },
          { label: 'SCHEDULED', val: stats.scheduled, color: 'text-indigo-600' },
          { label: 'DRAFTS', val: stats.draft, color: 'text-gray-600' },
          { label: 'ENDED', val: stats.ended, color: 'text-gray-400' },
        ].map((kpi, idx) => (
          <div
            key={idx}
            className="p-3.5 rounded-xl bg-white border border-[#E7EAE6] shadow-sm flex flex-col justify-between"
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#6B7770]">
              {kpi.label}
            </span>
            <span className={`text-xl font-bold mt-1 ${kpi.color}`}>{kpi.val}</span>
          </div>
        ))}
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-white border border-[#E7EAE6] shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          {['all', 'live', 'scheduled', 'draft', 'ended'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#16403A] text-white'
                  : 'bg-[#F8F9F7] text-[#6B7770] hover:text-[#14201C]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-[#E7EAE6] bg-[#F8F9F7] text-xs font-medium text-[#14201C] focus:outline-none focus:ring-1 focus:ring-[#3A8A55]"
          >
            <option value="all">All Severities</option>
            <option value="info">Info</option>
            <option value="maintenance">Maintenance</option>
            <option value="new_feature">New Feature</option>
            <option value="warning">Warning</option>
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6B7770] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search notices..."
              className="h-9 pl-8 pr-3 rounded-lg border border-[#E7EAE6] bg-[#F8F9F7] text-xs text-[#14201C] placeholder:text-[#6B7770] focus:outline-none focus:ring-1 focus:ring-[#3A8A55] w-48 sm:w-64"
            />
          </div>
        </div>
      </div>

      {/* Announcements List */}
      {loading ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-[#E7EAE6]">
          <div className="w-6 h-6 border-2 border-[#3A8A55] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <span className="text-xs text-[#6B7770]">Loading platform announcements...</span>
        </div>
      ) : announcements.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No announcements found"
          description={
            searchTerm || statusFilter !== 'all'
              ? 'No announcements match the selected filter criteria.'
              : 'Create your first platform notice to broadcast updates to tenant organizations.'
          }
          action={{
            label: 'Create Announcement',
            onClick: handleOpenCreate,
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {announcements.map((ann) => (
            <motion.div
              key={ann.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-5 rounded-2xl bg-white border border-[#E7EAE6] shadow-sm hover:border-[#3A8A55]/30 transition-all flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {getSeverityBadge(ann.severity)}
                  {getStatusPill(ann.status)}

                  <span className="text-xs font-semibold text-[#6B7770] bg-[#F8F9F7] px-2.5 py-0.5 rounded-full border border-[#E7EAE6]">
                    Audience:{' '}
                    {ann.audience === 'all'
                      ? 'All Companies'
                      : ann.audience === 'plan'
                      ? `Plans (${ann.targetPlans.join(', ')})`
                      : `${ann.targetCompanyIds.length} Companies`}
                  </span>

                  <span className="text-xs text-[#6B7770] bg-[#F8F9F7] px-2.5 py-0.5 rounded-full border border-[#E7EAE6]">
                    Delivery: {ann.delivery === 'both' ? 'Banner + Email' : ann.delivery}
                  </span>
                </div>

                <h3 className="font-display text-lg font-bold text-[#14201C]">{ann.title}</h3>

                <p className="text-sm text-[#4A5550] line-clamp-2 max-w-3xl leading-relaxed">
                  {ann.body}
                </p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[#6B7770] pt-1">
                  {ann.startDate && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#3A8A55]" />
                      Starts: {new Date(ann.startDate).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                    </span>
                  )}
                  {ann.endDate && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-rose-500" />
                      Expires: {new Date(ann.endDate).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                    </span>
                  )}
                  <span>Created by {ann.createdBy || 'Platform Owner'}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-[#E7EAE6]">
                <button
                  onClick={() => handleOpenEdit(ann)}
                  className="p-2 rounded-lg text-[#6B7770] hover:text-[#14201C] hover:bg-[#F8F9F7] transition-colors cursor-pointer"
                  title="Edit announcement"
                >
                  <Edit2 className="w-4 h-4" />
                </button>

                <button
                  onClick={() => handleDuplicate(ann.id)}
                  className="p-2 rounded-lg text-[#6B7770] hover:text-[#14201C] hover:bg-[#F8F9F7] transition-colors cursor-pointer"
                  title="Duplicate announcement"
                >
                  <Copy className="w-4 h-4" />
                </button>

                {ann.status === 'live' && (
                  <button
                    onClick={() => setEndTarget(ann)}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-colors cursor-pointer"
                  >
                    End Now
                  </button>
                )}

                <button
                  onClick={() => setDeleteTarget(ann)}
                  className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  title="Delete announcement"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* CREATE / EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E7EAE6] shadow-xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-[#E7EAE6] flex items-center justify-between bg-[#F8F9F7]">
              <div>
                <h3 className="font-display text-lg font-bold text-[#14201C]">
                  {editingId ? 'Edit Announcement' : 'Compose Platform Notice'}
                </h3>
                <p className="text-xs text-[#6B7770]">
                  Configure audience targeting, severity, and delivery schedules.
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-[#6B7770] hover:text-[#14201C] p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#14201C] mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Scheduled Maintenance: Database Upgrade this Sunday"
                  required
                  className="w-full h-10 px-3 rounded-xl border border-[#E7EAE6] text-sm text-[#14201C] focus:outline-none focus:ring-1 focus:ring-[#3A8A55]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#14201C] mb-1">
                    Severity *
                  </label>
                  <select
                    value={formData.severity}
                    onChange={(e) => setFormData({ ...formData, severity: e.target.value as any })}
                    className="w-full h-10 px-3 rounded-xl border border-[#E7EAE6] text-sm bg-white text-[#14201C]"
                  >
                    <option value="info">Information (Blue)</option>
                    <option value="maintenance">Maintenance (Amber)</option>
                    <option value="new_feature">New Feature (Emerald)</option>
                    <option value="warning">Critical Warning (Rose)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#14201C] mb-1">
                    Delivery Channel *
                  </label>
                  <select
                    value={formData.delivery}
                    onChange={(e) => setFormData({ ...formData, delivery: e.target.value as any })}
                    className="w-full h-10 px-3 rounded-xl border border-[#E7EAE6] text-sm bg-white text-[#14201C]"
                  >
                    <option value="banner">In-App Banner Only</option>
                    <option value="email">Email Notification Only</option>
                    <option value="both">Both (Banner + Email)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#14201C] mb-1">
                  Notice Content / Rich Message *
                </label>
                <textarea
                  rows={4}
                  value={formData.body}
                  onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                  placeholder="Provide clear details, expected downtime window, or feature instructions..."
                  required
                  className="w-full p-3 rounded-xl border border-[#E7EAE6] text-sm text-[#14201C] focus:outline-none focus:ring-1 focus:ring-[#3A8A55]"
                />
              </div>

              {/* Target Audience */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#14201C] mb-1">
                  Audience Targeting
                </label>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  {['all', 'plan', 'selected'].map((aud) => (
                    <button
                      key={aud}
                      type="button"
                      onClick={() => setFormData({ ...formData, audience: aud as any })}
                      className={`py-2 text-xs font-semibold rounded-lg border uppercase tracking-wider cursor-pointer ${
                        formData.audience === aud
                          ? 'border-[#16403A] bg-[#16403A] text-white'
                          : 'border-[#E7EAE6] bg-[#F8F9F7] text-[#6B7770]'
                      }`}
                    >
                      {aud === 'all' ? 'All Companies' : aud === 'plan' ? 'By Plan' : 'Select Orgs'}
                    </button>
                  ))}
                </div>

                {formData.audience === 'plan' && (
                  <div className="flex gap-4 p-3 rounded-xl bg-[#F8F9F7] border border-[#E7EAE6]">
                    {['silver', 'gold', 'platinum'].map((p) => (
                      <label key={p} className="flex items-center gap-1.5 text-xs text-[#14201C] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.targetPlans?.includes(p)}
                          onChange={(e) => {
                            const cur = formData.targetPlans || [];
                            const next = e.target.checked
                              ? [...cur, p]
                              : cur.filter((x) => x !== p);
                            setFormData({ ...formData, targetPlans: next });
                          }}
                        />
                        <span className="capitalize">{p} Plan</span>
                      </label>
                    ))}
                  </div>
                )}

                {formData.audience === 'selected' && (
                  <div className="p-3 rounded-xl bg-[#F8F9F7] border border-[#E7EAE6] max-h-36 overflow-y-auto space-y-1">
                    {companies.map((c) => (
                      <label key={c.id} className="flex items-center gap-2 text-xs text-[#14201C] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.targetCompanyIds?.includes(c.id)}
                          onChange={(e) => {
                            const cur = formData.targetCompanyIds || [];
                            const next = e.target.checked
                              ? [...cur, c.id]
                              : cur.filter((x) => x !== c.id);
                            setFormData({ ...formData, targetCompanyIds: next });
                          }}
                        />
                        <span>{c.name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Timing */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#14201C] mb-1">
                    Start / Publish Time
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.startDate || ''}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#E7EAE6] text-xs bg-white text-[#14201C]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#14201C] mb-1">
                    End / Expiry Time (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.endDate || ''}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-[#E7EAE6] text-xs bg-white text-[#14201C]"
                  />
                </div>
              </div>

              {/* Status */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#14201C] mb-1">
                  Publication Status
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-1.5 text-xs text-[#14201C] cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      checked={formData.status === 'live'}
                      onChange={() => setFormData({ ...formData, status: 'live' })}
                    />
                    <span>Publish Immediately</span>
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-[#14201C] cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      checked={formData.status === 'scheduled'}
                      onChange={() => setFormData({ ...formData, status: 'scheduled' })}
                    />
                    <span>Schedule for Later</span>
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-[#14201C] cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      checked={formData.status === 'draft'}
                      onChange={() => setFormData({ ...formData, status: 'draft' })}
                    />
                    <span>Save as Draft</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E7EAE6]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#E7EAE6] text-xs font-semibold text-[#6B7770] hover:text-[#14201C] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#52B183] to-[#3A8A55] text-white text-xs font-semibold shadow-sm hover:opacity-95 transition-all cursor-pointer"
                >
                  {submitting ? 'Saving...' : editingId ? 'Update Notice' : 'Broadcast Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM END DIALOG */}
      <ConfirmDialog
        isOpen={Boolean(endTarget)}
        title="End Announcement Now?"
        description={`This will immediately expire "${endTarget?.title}" and remove it from active tenant dashboards.`}
        confirmLabel="End Notice"
        onConfirm={handleEndNow}
        onClose={() => setEndTarget(null)}
      />

      {/* CONFIRM DELETE DIALOG */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Announcement?"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete Permanently"
        variant="danger"
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
