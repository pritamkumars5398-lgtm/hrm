import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Search,
  Filter,
  Download,
  Calendar,
  Building2,
  Mail,
  Phone,
  Briefcase,
  Layers,
  ArrowRight,
  XCircle,
  Clock,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Kanban,
  Table as TableIcon,
  Sparkles,
  UserCheck,
  Save,
  X,
} from 'lucide-react';
import {
  enquiriesService,
  type PlatformEnquiry,
  type EnquiryStatsResponse,
} from '../services/enquiriesService';
import { useToast } from '../components/shared/Toast';
import StatCard from '../components/shared/StatCard';
import StatusPill from '../components/shared/StatusPill';
import EmptyState from '../components/shared/EmptyState';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import { formatDateIST, formatDateTimeIST } from '../utils/formatters';

const KANBAN_COLUMNS: Array<{
  id: 'new' | 'contacted' | 'demo_scheduled' | 'converted' | 'lost';
  label: string;
  badgeBg: string;
  badgeText: string;
}> = [
  { id: 'new', label: 'New Inbound', badgeBg: 'bg-emerald-100', badgeText: 'text-emerald-800' },
  { id: 'contacted', label: 'Contacted', badgeBg: 'bg-blue-100', badgeText: 'text-blue-800' },
  { id: 'demo_scheduled', label: 'Demo Scheduled', badgeBg: 'bg-purple-100', badgeText: 'text-purple-800' },
  { id: 'converted', label: 'Converted', badgeBg: 'bg-teal-100', badgeText: 'text-teal-800' },
  { id: 'lost', label: 'Lost', badgeBg: 'bg-gray-100', badgeText: 'text-gray-700' },
];

export default function EnquiriesPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [enquiries, setEnquiries] = useState<PlatformEnquiry[]>([]);
  const [stats, setStats] = useState<EnquiryStatsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // View Mode: 'kanban' | 'table'
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Lead for Drawer
  const [selectedEnquiry, setSelectedEnquiry] = useState<PlatformEnquiry | null>(null);
  const [drawerNotes, setDrawerNotes] = useState('');
  const [drawerFollowUp, setDrawerFollowUp] = useState('');
  const [isSavingDrawer, setIsSavingDrawer] = useState(false);

  // Mark Lost Modal
  const [lostModalEnquiry, setLostModalEnquiry] = useState<PlatformEnquiry | null>(null);
  const [lostReason, setLostReason] = useState('');
  const [isMarkingLost, setIsMarkingLost] = useState(false);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [statsRes, listRes] = await Promise.all([
        enquiriesService.getStats(),
        enquiriesService.getEnquiries({ search: searchQuery, limit: 150 }),
      ]);
      setStats(statsRes);
      setEnquiries(listRes.items);
    } catch (err: any) {
      addToast(err?.response?.data?.message || err.message || 'Failed to load enquiries', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openDrawer = (enquiry: PlatformEnquiry) => {
    setSelectedEnquiry(enquiry);
    setDrawerNotes(enquiry.notes || '');
    setDrawerFollowUp(
      enquiry.followUpDate ? new Date(enquiry.followUpDate).toISOString().split('T')[0] : '',
    );
  };

  const handleUpdateStatus = async (enquiry: PlatformEnquiry, newStatus: string) => {
    if (newStatus === 'lost') {
      setLostModalEnquiry(enquiry);
      setLostReason('');
      return;
    }

    try {
      const updated = await enquiriesService.updateEnquiry(enquiry.id, {
        status: newStatus,
      });
      setEnquiries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      if (selectedEnquiry?.id === updated.id) {
        setSelectedEnquiry(updated);
      }
      addToast(`Lead stage updated to ${newStatus}`, 'success');
    } catch (err: any) {
      addToast(err?.response?.data?.message || err.message || 'Failed to update stage', 'error');
    }
  };

  const handleConfirmMarkLost = async () => {
    if (!lostModalEnquiry || !lostReason.trim()) {
      addToast('A reason is mandatory when marking a lead as Lost.', 'warning');
      return;
    }
    setIsMarkingLost(true);
    try {
      const updated = await enquiriesService.updateEnquiry(lostModalEnquiry.id, {
        status: 'lost',
        lostReason: lostReason.trim(),
      });
      setEnquiries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      if (selectedEnquiry?.id === updated.id) {
        setSelectedEnquiry(updated);
      }
      addToast('Lead marked as Lost with specified reason', 'success');
      setLostModalEnquiry(null);
    } catch (err: any) {
      addToast(err?.response?.data?.message || err.message || 'Failed to mark lost', 'error');
    } finally {
      setIsMarkingLost(false);
    }
  };

  const handleSaveDrawer = async () => {
    if (!selectedEnquiry) return;
    setIsSavingDrawer(true);
    try {
      const updated = await enquiriesService.updateEnquiry(selectedEnquiry.id, {
        notes: drawerNotes,
        followUpDate: drawerFollowUp || undefined,
      });
      setEnquiries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      setSelectedEnquiry(updated);
      addToast('Lead details and follow-up saved', 'success');
    } catch (err: any) {
      addToast(err?.response?.data?.message || err.message || 'Failed to save notes', 'error');
    } finally {
      setIsSavingDrawer(false);
    }
  };

  const handleConvertToCompany = (enquiry: PlatformEnquiry) => {
    // Navigate to /superadmin/companies/new with prefilled query parameters
    const params = new URLSearchParams({
      name: enquiry.company || enquiry.name,
      adminName: enquiry.name,
      adminEmail: enquiry.email,
      adminPhone: enquiry.phone || '',
      plan: enquiry.planInterest || 'silver',
      leadId: enquiry.id,
    });
    navigate(`/superadmin/companies/new?${params.toString()}`);
  };

  const handleExportCsv = () => {
    window.open(enquiriesService.getExportCsvUrl(), '_blank');
  };

  const filteredEnquiries = enquiries.filter((e) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      e.name.toLowerCase().includes(q) ||
      e.email.toLowerCase().includes(q) ||
      (e.company && e.company.toLowerCase().includes(q)) ||
      (e.phone && e.phone.includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B7770]">
            INBOUND SALES & WORKSPACE REQUESTS
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14201C] mt-1">
            Enquiries & Sales Leads
          </h1>
          <p className="text-xs text-[#6B7770] mt-1">
            Track prospective enterprise customers, schedule demos, and convert inbound leads to tenant workspaces.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-[#14201C] bg-white border border-[#E7EAE6] hover:bg-gray-50 transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
          <StatCard
            label="New Inbound"
            value={stats.new}
            icon={Sparkles}
            iconColor="text-emerald-700"
            iconBg="bg-emerald-50 border-emerald-100"
          />
          <StatCard
            label="Contacted"
            value={stats.contacted}
            icon={Phone}
            iconColor="text-blue-700"
            iconBg="bg-blue-50 border-blue-100"
          />
          <StatCard
            label="Demo Scheduled"
            value={stats.demoScheduled}
            icon={Calendar}
            iconColor="text-purple-700"
            iconBg="bg-purple-50 border-purple-100"
          />
          <StatCard
            label="Converted"
            value={stats.converted}
            icon={UserCheck}
            iconColor="text-[#3A8A55]"
            iconBg="bg-emerald-50 border-emerald-100"
          />
          <StatCard
            label="Lost"
            value={stats.lost}
            icon={XCircle}
            iconColor="text-gray-600"
            iconBg="bg-gray-50 border-gray-200"
          />
        </div>
      )}

      {/* Controls: Search & View Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-[#E7EAE6] shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7770]" />
          <input
            type="text"
            placeholder="Search leads by name, email, company, phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30 focus:border-[#3A8A55]"
          />
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-[#F8F9F7] rounded-xl border border-[#E7EAE6]">
          <button
            type="button"
            onClick={() => setViewMode('kanban')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'kanban'
                ? 'bg-white text-[#0F2D2A] shadow-xs'
                : 'text-[#6B7770] hover:text-[#14201C]'
            }`}
          >
            <Kanban className="w-3.5 h-3.5" />
            Kanban Board
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'table'
                ? 'bg-white text-[#0F2D2A] shadow-xs'
                : 'text-[#6B7770] hover:text-[#14201C]'
            }`}
          >
            <TableIcon className="w-3.5 h-3.5" />
            Table View
          </button>
        </div>
      </div>

      {/* ── KANBAN BOARD VIEW ── */}
      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-start">
          {KANBAN_COLUMNS.map((col) => {
            const colEnquiries = filteredEnquiries.filter((e) => e.status === col.id);
            return (
              <div
                key={col.id}
                className="bg-[#F8F9F7] rounded-2xl border border-[#E7EAE6] p-3 flex flex-col min-h-[500px]"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between pb-3 mb-2 border-b border-[#E7EAE6]">
                  <span className="font-bold text-xs text-[#14201C]">{col.label}</span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${col.badgeBg} ${col.badgeText}`}
                  >
                    {colEnquiries.length}
                  </span>
                </div>

                {/* Cards Container */}
                <div className="flex-1 space-y-2.5 overflow-y-auto">
                  {colEnquiries.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[#6B7770]">No leads in this stage</div>
                  ) : (
                    colEnquiries.map((enquiry) => (
                      <div
                        key={enquiry.id}
                        onClick={() => openDrawer(enquiry)}
                        className="bg-white rounded-xl border border-[#E7EAE6] p-3.5 shadow-xs hover:border-[#3A8A55]/50 transition-all cursor-pointer space-y-2.5 group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs font-bold text-[#14201C] group-hover:text-[#3A8A55] transition-colors">
                            {enquiry.name}
                          </h4>
                          {enquiry.planInterest && (
                            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-50 text-[#3A8A55] border border-emerald-100">
                              {enquiry.planInterest}
                            </span>
                          )}
                        </div>

                        {enquiry.company && (
                          <div className="text-[11px] text-[#6B7770] flex items-center gap-1.5">
                            <Building2 className="w-3 h-3 text-[#3A8A55]" />
                            <span className="truncate">{enquiry.company}</span>
                          </div>
                        )}

                        <div className="text-[11px] text-[#6B7770] flex items-center gap-1.5">
                          <Mail className="w-3 h-3" />
                          <span className="truncate">{enquiry.email}</span>
                        </div>

                        {enquiry.employeeCount && (
                          <div className="text-[10px] text-[#6B7770] font-semibold">
                            Team: {enquiry.employeeCount}
                          </div>
                        )}

                        {enquiry.followUpDate && (
                          <div className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-1 rounded-md flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-amber-700" />
                            <span>Follow-up: {formatDateIST(enquiry.followUpDate)}</span>
                          </div>
                        )}

                        {enquiry.lostReason && (
                          <div className="text-[10px] text-rose-700 bg-rose-50 p-1.5 rounded font-medium">
                            Lost: {enquiry.lostReason}
                          </div>
                        )}

                        <div className="pt-2 border-t border-[#E7EAE6] flex items-center justify-between text-[10px] text-[#6B7770]">
                          <span>{formatDateIST(enquiry.createdAt)}</span>
                          <span className="text-[#3A8A55] font-bold group-hover:underline flex items-center gap-0.5">
                            Details <ChevronRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ── TABLE VIEW ── */
        <div className="bg-white rounded-3xl border border-[#E7EAE6] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E7EAE6] bg-[#F8F9F7] text-[10px] font-bold uppercase tracking-wider text-[#6B7770]">
                  <th className="py-3 px-4">Lead Name</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Headcount</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAE6] text-xs">
                {filteredEnquiries.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-[#6B7770]">
                      No enquiries match query.
                    </td>
                  </tr>
                ) : (
                  filteredEnquiries.map((e) => (
                    <tr
                      key={e.id}
                      onClick={() => openDrawer(e)}
                      className="hover:bg-gray-50 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 font-bold text-[#14201C]">{e.name}</td>
                      <td className="py-3.5 px-4 text-[#6B7770]">{e.company || '—'}</td>
                      <td className="py-3.5 px-4">
                        <div className="text-[#14201C]">{e.email}</div>
                        <div className="text-[11px] text-[#6B7770]">{e.phone || '—'}</div>
                      </td>
                      <td className="py-3.5 px-4 text-[#6B7770]">{e.employeeCount || e.teamSize || '—'}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-emerald-800 capitalize">
                          {e.planInterest || 'Standard'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusPill status={e.status} />
                      </td>
                      <td className="py-3.5 px-4 text-[#6B7770]">{formatDateIST(e.createdAt)}</td>
                      <td className="py-3.5 px-4 text-right" onClick={(ev) => ev.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => handleConvertToCompany(e)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white bg-[#52B183] hover:bg-[#3A8A55] transition-colors cursor-pointer"
                        >
                          Convert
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

      {/* ── LEAD DETAIL DRAWER ── */}
      {selectedEnquiry && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex justify-end">
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto p-6 shadow-2xl flex flex-col justify-between">
            <div className="space-y-6">
              {/* Drawer Header */}
              <div className="flex items-start justify-between border-b border-[#E7EAE6] pb-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B7770]">
                    LEAD PROFILE & TIMELINE
                  </div>
                  <h3 className="text-xl font-bold text-[#14201C] mt-1">
                    {selectedEnquiry.name}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-[#6B7770]">Stage:</span>
                    <select
                      value={selectedEnquiry.status}
                      onChange={(e) => handleUpdateStatus(selectedEnquiry, e.target.value)}
                      className="text-xs font-bold rounded-lg border border-[#E7EAE6] px-2 py-1 outline-none bg-[#F8F9F7] cursor-pointer"
                    >
                      <option value="new">New Inbound</option>
                      <option value="contacted">Contacted</option>
                      <option value="demo_scheduled">Demo Scheduled</option>
                      <option value="converted">Converted</option>
                      <option value="lost">Lost</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedEnquiry(null)}
                  className="p-1 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Lead Attributes */}
              <div className="grid grid-cols-2 gap-4 text-xs p-4 rounded-2xl bg-[#F8F9F7] border border-[#E7EAE6]">
                <div>
                  <span className="text-[#6B7770]">Work Email:</span>
                  <div className="font-semibold text-[#14201C] truncate">{selectedEnquiry.email}</div>
                </div>
                <div>
                  <span className="text-[#6B7770]">Phone Number:</span>
                  <div className="font-semibold text-[#14201C]">{selectedEnquiry.phone || '—'}</div>
                </div>
                <div>
                  <span className="text-[#6B7770]">Company:</span>
                  <div className="font-semibold text-[#14201C]">{selectedEnquiry.company || '—'}</div>
                </div>
                <div>
                  <span className="text-[#6B7770]">Headcount:</span>
                  <div className="font-semibold text-[#14201C]">{selectedEnquiry.employeeCount || '—'}</div>
                </div>
                <div>
                  <span className="text-[#6B7770]">Plan Interest:</span>
                  <div className="font-semibold text-emerald-700 capitalize">
                    {selectedEnquiry.planInterest || 'Standard'}
                  </div>
                </div>
                <div>
                  <span className="text-[#6B7770]">Source:</span>
                  <div className="font-semibold text-[#14201C]">{selectedEnquiry.source}</div>
                </div>
              </div>

              {/* Message from lead */}
              {selectedEnquiry.message && (
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[#14201C]">Inquiry Message</div>
                  <div className="p-3.5 rounded-xl border border-[#E7EAE6] text-xs bg-white text-[#4B5563] leading-relaxed">
                    {selectedEnquiry.message}
                  </div>
                </div>
              )}

              {/* Scheduled Follow-up Date */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#14201C]">
                  Schedule Follow-up Date
                </label>
                <input
                  type="date"
                  value={drawerFollowUp}
                  onChange={(e) => setDrawerFollowUp(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[#E7EAE6] text-xs focus:ring-2 focus:ring-[#3A8A55]/30 focus:border-[#3A8A55] outline-none"
                />
              </div>

              {/* Internal Notes */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#14201C]">
                  Internal Notes & Sales Next Steps
                </label>
                <textarea
                  rows={4}
                  value={drawerNotes}
                  onChange={(e) => setDrawerNotes(e.target.value)}
                  placeholder="Record meeting notes, stakeholder names, expected close date..."
                  className="w-full p-3 rounded-xl border border-[#E7EAE6] text-xs focus:ring-2 focus:ring-[#3A8A55]/30 focus:border-[#3A8A55] outline-none leading-relaxed"
                />
              </div>

              {/* Activity Timeline */}
              <div className="space-y-2 pt-2 border-t border-[#E7EAE6]">
                <div className="text-xs font-bold text-[#14201C]">Activity Timeline</div>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {selectedEnquiry.timeline && selectedEnquiry.timeline.length > 0 ? (
                    selectedEnquiry.timeline.map((item, idx) => (
                      <div key={idx} className="text-[11px] p-2 rounded-lg bg-[#F8F9F7] border border-[#E7EAE6]">
                        <div className="flex items-center justify-between text-[#6B7770]">
                          <span className="font-semibold text-[#14201C]">{item.actor}</span>
                          <span>{formatDateTimeIST(item.timestamp)}</span>
                        </div>
                        <div className="text-gray-700 mt-0.5">{item.note || item.action}</div>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-[#6B7770]">No recent activity recorded.</div>
                  )}
                </div>
              </div>
            </div>

            {/* Drawer Bottom Actions */}
            <div className="pt-6 border-t border-[#E7EAE6] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleConvertToCompany(selectedEnquiry)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#52B183] to-[#3A8A55] hover:opacity-95 shadow-sm flex items-center gap-2 cursor-pointer"
              >
                <UserCheck className="w-4 h-4" />
                Convert to Company
              </button>

              <button
                type="button"
                disabled={isSavingDrawer}
                onClick={handleSaveDrawer}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#0F2D2A] hover:bg-[#16403A] shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                {isSavingDrawer ? 'Saving...' : 'Save Notes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MARK LOST REASON MODAL ── */}
      {lostModalEnquiry && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#E7EAE6] space-y-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[#14201C]">
                Mark Lead as Lost
              </h3>
              <p className="text-xs text-[#6B7770] mt-1">
                Please specify the reason why <strong>{lostModalEnquiry.name}</strong> was marked as lost. This information helps refine our pricing and sales pipeline.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#14201C] mb-1.5">
                Lost Reason *
              </label>
              <textarea
                rows={3}
                required
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
                placeholder="e.g. Budget constraints, selected alternative vendor, lack of feature X, unresponsive..."
                className="w-full p-3 rounded-xl border border-[#E7EAE6] text-xs focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 outline-none leading-relaxed"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLostModalEnquiry(null)}
                className="px-4 py-2 rounded-xl border border-[#E7EAE6] text-xs font-semibold text-[#14201C] hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isMarkingLost || !lostReason.trim()}
                onClick={handleConfirmMarkLost}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50"
              >
                {isMarkingLost ? 'Updating...' : 'Confirm Mark Lost'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

