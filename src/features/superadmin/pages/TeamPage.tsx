import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  UserPlus,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  KeyRound,
  Trash2,
  Edit2,
  Mail,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Lock,
  RefreshCw,
  QrCode,
} from 'lucide-react';
import {
  teamService,
  type PlatformStaffMember,
  type InviteStaffPayload,
  type Setup2FAResponse,
} from '../services/teamService';
import { useSuperAdminAuthStore } from '../auth/superAdminAuthStore';
import ConfirmDialog from '../components/shared/ConfirmDialog';

function formatDate(iso?: string | null): string {
  if (!iso) return 'Never logged in';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function TeamPage() {
  const { user: currentUser } = useSuperAdminAuthStore();
  const [staff, setStaff] = useState<PlatformStaffMember[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteData, setInviteData] = useState<InviteStaffPayload>({
    email: '',
    name: '',
    role: 'support',
  });
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteResult, setInviteResult] = useState<{ inviteLink: string; email: string } | null>(
    null,
  );

  // Edit Staff Modal
  const [editingStaff, setEditingStaff] = useState<PlatformStaffMember | null>(null);
  const [editRole, setEditRole] = useState<'support' | 'billing' | 'platform_owner'>('support');
  const [editActive, setEditActive] = useState(true);
  const [editLoading, setEditLoading] = useState(false);

  // Delete Target
  const [deleteTarget, setDeleteTarget] = useState<PlatformStaffMember | null>(null);

  // 2FA Setup Modal for Current User
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [twoFactorData, setTwoFactorData] = useState<Setup2FAResponse | null>(null);
  const [totpVerifyCode, setTotpVerifyCode] = useState('');
  const [twoFactorLoading, setTwoFactorLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);

  // Disable 2FA confirmation
  const [showDisable2FA, setShowDisable2FA] = useState(false);
  const [disableCode, setDisableCode] = useState('');

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const data = await teamService.list();
      setStaff(data);
    } catch (err) {
      console.error('Failed to load team:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteData.email || !inviteData.name) return;

    setInviteLoading(true);
    try {
      const res = await teamService.invite(inviteData);
      setInviteResult({
        email: inviteData.email,
        inviteLink: res.inviteLink,
      });
      fetchStaff();
    } catch (err: any) {
      alert(err.message || 'Invitation failed.');
    } finally {
      setInviteLoading(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;

    setEditLoading(true);
    try {
      await teamService.update(editingStaff.id, {
        role: editRole,
        isActive: editActive,
      });
      setEditingStaff(null);
      fetchStaff();
    } catch (err: any) {
      alert(err.message || 'Update failed.');
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteStaff = async () => {
    if (!deleteTarget) return;
    try {
      await teamService.remove(deleteTarget.id);
      setDeleteTarget(null);
      fetchStaff();
    } catch (err: any) {
      alert(err.message || 'Failed to remove staff member.');
    }
  };

  // 2FA Flow
  const handleInitiate2FA = async () => {
    setTwoFactorLoading(true);
    try {
      const res = await teamService.setup2FA();
      setTwoFactorData(res);
      setShow2FAModal(true);
    } catch (err: any) {
      alert(err.message || 'Failed to initiate 2FA setup.');
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const handleVerifyAndEnable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!totpVerifyCode.trim()) return;

    setTwoFactorLoading(true);
    try {
      await teamService.verify2FA(totpVerifyCode.trim());
      alert('Two-factor authentication has been successfully enabled on your account!');
      setShow2FAModal(false);
      setTwoFactorData(null);
      setTotpVerifyCode('');
      fetchStaff();
    } catch (err: any) {
      alert(err.message || 'Verification failed. Code may be invalid or expired.');
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const handleDisable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disableCode.trim()) return;

    try {
      await teamService.disable2FA(disableCode.trim());
      alert('Two-factor authentication has been disabled.');
      setShowDisable2FA(false);
      setDisableCode('');
      fetchStaff();
    } catch (err: any) {
      alert(err.message || 'Failed to disable 2FA. Incorrect code.');
    }
  };

  const currentMember = staff.find((s) => s.id === currentUser?.id);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-[#3A8A55] mb-1">
            ACCESS CONTROL & SECURITY
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14201C] flex items-center gap-2.5">
            <Users className="w-6 h-6 text-[#16403A]" />
            Platform Team & Staff Roles
          </h1>
          <p className="text-sm text-[#6B7770] mt-1">
            Manage console administrators, enforce support or billing role boundaries, and configure 2FA.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {currentMember?.twoFactorEnabled ? (
            <button
              onClick={() => setShowDisable2FA(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E7EAE6] text-xs font-semibold text-rose-700 hover:bg-rose-50 shadow-sm transition-all cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>2FA Enabled (Manage)</span>
            </button>
          ) : (
            <button
              onClick={handleInitiate2FA}
              disabled={twoFactorLoading}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E7EAE6] text-xs font-semibold text-amber-800 hover:bg-amber-50 shadow-sm transition-all cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4 text-[#C9A24B]" />
              <span>{twoFactorLoading ? 'Loading...' : 'Set Up My 2FA'}</span>
            </button>
          )}

          <button
            onClick={() => {
              setInviteData({ email: '', name: '', role: 'support' });
              setInviteResult(null);
              setShowInviteModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#52B183] to-[#3A8A55] text-white text-xs font-semibold shadow-sm hover:opacity-95 transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Invite Staff Member</span>
          </button>
        </div>
      </div>

      {/* Security Best Practice Notice */}
      <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 flex items-start gap-3.5">
        <Shield className="w-5 h-5 text-[#C9A24B] shrink-0 mt-0.5" />
        <div className="text-xs text-amber-950 space-y-1">
          <div className="font-bold uppercase tracking-wider text-[#14201C]">
            Platform Role Access Boundaries
          </div>
          <div className="text-[#4A5550] leading-relaxed">
            • <strong>Platform Owner</strong>: Universal access across companies, plans, revenue, team roles, and settings.<br />
            • <strong>Support Specialist</strong>: Limited to customer helpdesk tickets, announcements, and company diagnostics.<br />
            • <strong>Billing Manager</strong>: Restricted to plans, subscriptions, payment settlement, and tax invoices.
          </div>
        </div>
      </div>

      {/* Staff Table */}
      <div className="rounded-2xl bg-white border border-[#E7EAE6] shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 text-center">
            <div className="w-6 h-6 border-2 border-[#3A8A55] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <span className="text-xs text-[#6B7770]">Loading platform staff directory...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E7EAE6] text-[10px] font-bold uppercase tracking-wider text-[#6B7770] bg-[#F8F9F7]">
                  <th className="py-3 px-4">Staff Member</th>
                  <th className="py-3 px-4">Console Role</th>
                  <th className="py-3 px-4">2FA Security</th>
                  <th className="py-3 px-4">Account Status</th>
                  <th className="py-3 px-4">Last Activity</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7EAE6] text-xs">
                {staff.map((member) => {
                  const isCurrent = member.id === currentUser?.id;
                  const isOwner = member.role === 'platform_owner' || member.role === 'owner';

                  return (
                    <tr key={member.id} className="hover:bg-[#F8F9F7]/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#16403A] text-white flex items-center justify-center font-bold text-xs uppercase">
                            {member.name.slice(0, 2)}
                          </div>
                          <div>
                            <div className="font-semibold text-[#14201C] flex items-center gap-2">
                              {member.name}
                              {isCurrent && (
                                <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-mono">
                                  YOU
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#6B7770]">{member.email}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider ${
                            isOwner
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : member.role === 'support'
                              ? 'bg-blue-50 text-blue-800 border border-blue-200'
                              : 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                          }`}
                        >
                          {member.roleDisplay}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        {member.twoFactorEnabled ? (
                          <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                            <ShieldCheck className="w-3.5 h-3.5" /> Enabled (TOTP)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[#6B7770]">
                            <ShieldOff className="w-3.5 h-3.5 text-gray-400" /> Not Set Up
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {member.isActive ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                            Active
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-600 border border-gray-200 uppercase">
                            Suspended
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-[#6B7770] font-mono text-[11px]">
                        {formatDate(member.lastLoginAt)}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setEditingStaff(member);
                              setEditRole(
                                member.role === 'owner' ? 'platform_owner' : (member.role as any),
                              );
                              setEditActive(member.isActive);
                            }}
                            className="p-1.5 rounded-lg text-[#6B7770] hover:text-[#14201C] hover:bg-[#F8F9F7] transition-colors cursor-pointer"
                            title="Edit Role & Permissions"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {!isCurrent && (
                            <button
                              onClick={() => setDeleteTarget(member)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Remove Staff User"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* INVITE STAFF MODAL */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E7EAE6] shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E7EAE6] flex items-center justify-between bg-[#F8F9F7]">
              <div>
                <h3 className="font-display text-base font-bold text-[#14201C]">
                  Invite Platform Staff
                </h3>
                <p className="text-xs text-[#6B7770]">
                  Send a password configuration invitation link.
                </p>
              </div>
              <button
                onClick={() => setShowInviteModal(false)}
                className="text-[#6B7770] hover:text-[#14201C] p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {inviteResult ? (
              <div className="p-6 space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-sm text-[#14201C]">Invitation Dispatched</div>
                    <div className="text-[#4A5550] mt-1">
                      An onboarding email was sent to <strong>{inviteResult.email}</strong>.
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#14201C] uppercase tracking-wider mb-1">
                    Direct Activation Link (Expires in 48h)
                  </label>
                  <div className="p-2.5 rounded-lg bg-[#F8F9F7] border border-[#E7EAE6] font-mono text-xs text-[#14201C] break-all select-all">
                    {window.location.origin}
                    {inviteResult.inviteLink}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowInviteModal(false);
                    setInviteResult(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#16403A] text-white text-xs font-semibold hover:bg-[#123631]"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleInviteSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#14201C] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={inviteData.name}
                    onChange={(e) => setInviteData({ ...inviteData, name: e.target.value })}
                    placeholder="e.g. Elena Rostova"
                    required
                    className="w-full h-10 px-3 rounded-xl border border-[#E7EAE6] text-sm text-[#14201C] focus:outline-none focus:ring-1 focus:ring-[#3A8A55]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#14201C] mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    value={inviteData.email}
                    onChange={(e) => setInviteData({ ...inviteData, email: e.target.value })}
                    placeholder="elena@keystonehrm.com"
                    required
                    className="w-full h-10 px-3 rounded-xl border border-[#E7EAE6] text-sm text-[#14201C] focus:outline-none focus:ring-1 focus:ring-[#3A8A55]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#14201C] mb-1">
                    Assigned Role *
                  </label>
                  <select
                    value={inviteData.role}
                    onChange={(e) => setInviteData({ ...inviteData, role: e.target.value as any })}
                    className="w-full h-10 px-3 rounded-xl border border-[#E7EAE6] text-sm bg-white text-[#14201C]"
                  >
                    <option value="support">Support Specialist (Helpdesk & Notices)</option>
                    <option value="billing">Billing Manager (Plans, Invoices, Subscriptions)</option>
                    <option value="platform_owner">Platform Owner (Full Access)</option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E7EAE6]">
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(false)}
                    className="px-4 py-2 rounded-xl border border-[#E7EAE6] text-xs font-semibold text-[#6B7770]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={inviteLoading}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#52B183] to-[#3A8A55] text-white text-xs font-semibold shadow-sm hover:opacity-95"
                  >
                    {inviteLoading ? 'Sending Invite...' : 'Send Invitation'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* EDIT ROLE MODAL */}
      {editingStaff && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E7EAE6] shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E7EAE6] flex items-center justify-between bg-[#F8F9F7]">
              <div>
                <h3 className="font-display text-base font-bold text-[#14201C]">
                  Modify Staff Role
                </h3>
                <p className="text-xs text-[#6B7770]">
                  Update permissions for {editingStaff.name} ({editingStaff.email})
                </p>
              </div>
              <button
                onClick={() => setEditingStaff(null)}
                className="text-[#6B7770] hover:text-[#14201C] p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#14201C] mb-1">
                  Console Role
                </label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as any)}
                  className="w-full h-10 px-3 rounded-xl border border-[#E7EAE6] text-sm bg-white text-[#14201C]"
                >
                  <option value="support">Support Specialist</option>
                  <option value="billing">Billing Manager</option>
                  <option value="platform_owner">Platform Owner</option>
                </select>
              </div>

              <div>
                <label className="flex items-center gap-2 text-xs font-semibold text-[#14201C] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editActive}
                    onChange={(e) => setEditActive(e.target.checked)}
                    className="w-4 h-4 text-[#3A8A55] rounded"
                  />
                  <span>Active Administrator Status (Uncheck to suspend access)</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E7EAE6]">
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
                  className="px-4 py-2 rounded-xl border border-[#E7EAE6] text-xs font-semibold text-[#6B7770]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="px-5 py-2 rounded-xl bg-[#16403A] text-white text-xs font-semibold hover:bg-[#123631]"
                >
                  {editLoading ? 'Saving...' : 'Save Permissions'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2FA SETUP MODAL */}
      {show2FAModal && twoFactorData && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E7EAE6] shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-[#E7EAE6] flex items-center justify-between bg-[#F8F9F7]">
              <div>
                <h3 className="font-display text-base font-bold text-[#14201C] flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#3A8A55]" />
                  Two-Factor Authentication Setup
                </h3>
                <p className="text-xs text-[#6B7770]">
                  Protect your platform administrator login with an authenticator app.
                </p>
              </div>
              <button
                onClick={() => setShow2FAModal(false)}
                className="text-[#6B7770] hover:text-[#14201C] p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleVerifyAndEnable2FA} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="p-3.5 rounded-xl bg-[#F8F9F7] border border-[#E7EAE6] text-xs space-y-2">
                <div className="font-bold uppercase tracking-wider text-[#14201C]">
                  Step 1: Scan QR Code or Copy Secret Key
                </div>
                <p className="text-[#6B7770]">
                  Open Google Authenticator, 1Password, or Authy on your mobile device and add account:
                </p>

                <div className="p-3 bg-white rounded-lg border border-[#E7EAE6] font-mono text-xs flex items-center justify-between text-[#14201C]">
                  <span className="font-bold tracking-wider">{twoFactorData.secret}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(twoFactorData.secret);
                      setCopiedKey(true);
                      setTimeout(() => setCopiedKey(false), 2000);
                    }}
                    className="text-[#3A8A55] hover:underline flex items-center gap-1 font-sans text-xs cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedKey ? 'Copied!' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              {/* Emergency Backup Codes */}
              <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80 text-xs space-y-2">
                <div className="font-bold uppercase tracking-wider text-amber-950 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-[#C9A24B]" />
                  Emergency Backup Codes
                </div>
                <p className="text-[#6B7770]">
                  Save these single-use codes in a safe vault in case you lose access to your device:
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-[11px] bg-white p-2.5 rounded-lg border border-[#E7EAE6]">
                  {twoFactorData.backupCodes.map((code) => (
                    <span key={code} className="text-center font-bold text-[#14201C]">
                      {code}
                    </span>
                  ))}
                </div>
              </div>

              {/* Verification Code */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#14201C]">
                  Step 2: Enter 6-Digit Code from Authenticator App *
                </label>
                <input
                  type="text"
                  value={totpVerifyCode}
                  onChange={(e) => setTotpVerifyCode(e.target.value)}
                  placeholder="123456"
                  required
                  autoFocus
                  maxLength={6}
                  className="w-full h-11 px-3 text-center tracking-widest font-mono text-lg rounded-xl border border-[#E7EAE6] bg-white text-[#14201C] focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30 focus:border-[#3A8A55]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E7EAE6]">
                <button
                  type="button"
                  onClick={() => setShow2FAModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#E7EAE6] text-xs font-semibold text-[#6B7770]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={twoFactorLoading}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#52B183] to-[#3A8A55] text-white text-xs font-semibold shadow-sm hover:opacity-95"
                >
                  {twoFactorLoading ? 'Verifying...' : 'Verify & Enable 2FA'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DISABLE 2FA MODAL */}
      {showDisable2FA && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E7EAE6] shadow-xl w-full max-w-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E7EAE6] flex items-center justify-between bg-[#F8F9F7]">
              <h3 className="font-display text-base font-bold text-[#14201C]">
                Disable Two-Factor Authentication
              </h3>
              <button onClick={() => setShowDisable2FA(false)} className="text-[#6B7770] p-1">
                ✕
              </button>
            </div>

            <form onSubmit={handleDisable2FA} className="p-6 space-y-4">
              <p className="text-xs text-[#6B7770]">
                Enter your current 6-digit authenticator code or emergency backup code to confirm removal of 2FA:
              </p>

              <input
                type="text"
                value={disableCode}
                onChange={(e) => setDisableCode(e.target.value)}
                placeholder="123456"
                required
                className="w-full h-10 px-3 text-center tracking-widest font-mono text-base rounded-xl border border-[#E7EAE6]"
              />

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDisable2FA(false)}
                  className="px-3.5 py-1.5 rounded-xl border border-[#E7EAE6] text-xs font-semibold text-[#6B7770]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                >
                  Disable 2FA
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE DIALOG */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Remove Staff Account?"
        description={`Are you sure you want to remove ${deleteTarget?.name} (${deleteTarget?.email}) from the platform team? They will immediately lose console access.`}
        confirmLabel="Remove Staff"
        variant="danger"
        onConfirm={handleDeleteStaff}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
