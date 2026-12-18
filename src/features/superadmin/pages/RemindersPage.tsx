import React, { useEffect, useState } from 'react';
import {
  Bell,
  Mail,
  MessageSquare,
  Check,
  Send,
  Eye,
  Edit2,
  Clock,
  Sparkles,
  Info,
  Save,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import {
  communicationService,
  type MessageTemplate,
  type ReminderRule,
} from '../services/communicationService';
import { useToast } from '../components/shared/Toast';

const EVENT_LABELS: Record<string, string> = {
  expiring_soon: 'Expiring Soon',
  expiry_day: 'Expiry Day',
  expired: 'Expired / Grace Notice',
  renewal_success: 'Renewal Confirmation',
  payment_failed: 'Payment Failed',
  welcome: 'Welcome & Onboarding',
  plan_changed: 'Plan Changed',
  account_suspended: 'Account Suspended',
};

const VARIABLE_CHIPS = [
  '{{company_name}}',
  '{{admin_name}}',
  '{{plan}}',
  '{{expiry_date}}',
  '{{days_left}}',
  '{{renew_link}}',
  '{{amount}}',
];

export default function RemindersPage() {
  const { addToast } = useToast();

  const [rules, setRules] = useState<ReminderRule[]>([]);
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  // Template editor state
  const [selectedEvent, setSelectedEvent] = useState<string>('expiring_soon');
  const [selectedChannel, setSelectedChannel] = useState<'email' | 'whatsapp'>('email');
  const [editSubject, setEditSubject] = useState<string>('');
  const [editBody, setEditBody] = useState<string>('');
  const [editWaName, setEditWaName] = useState<string>('');
  const [editLanguage, setEditLanguage] = useState<string>('en');
  const [editApprovalStatus, setEditApprovalStatus] = useState<string>('APPROVED');
  const [savingTemplate, setSavingTemplate] = useState(false);

  // Test send state
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [testRecipient, setTestRecipient] = useState('');
  const [sendingTest, setSendingTest] = useState(false);

  // Edit rule modal
  const [editingRule, setEditingRule] = useState<ReminderRule | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [fetchedRules, fetchedTemplates] = await Promise.all([
        communicationService.getRules(),
        communicationService.getTemplates(),
      ]);
      setRules(Array.isArray(fetchedRules) ? fetchedRules : []);
      setTemplates(Array.isArray(fetchedTemplates) ? fetchedTemplates : []);
    } catch (err: any) {
      addToast('Failed to load communication settings', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Sync editor fields when selected event or channel changes
  useEffect(() => {
    const list = Array.isArray(templates) ? templates : [];
    const current = list.find(
      (t) => t.name === selectedEvent && t.channel === selectedChannel,
    );
    if (current) {
      setEditSubject(current.subject || '');
      setEditBody(current.body || '');
      setEditWaName(current.whatsappTemplateName || '');
      setEditLanguage(current.language || 'en');
      setEditApprovalStatus(current.approvalStatus || 'APPROVED');
    } else {
      setEditSubject('');
      setEditBody('');
      setEditWaName('');
      setEditLanguage('en');
      setEditApprovalStatus('APPROVED');
    }
  }, [selectedEvent, selectedChannel, templates]);

  const safeTemplates = Array.isArray(templates) ? templates : [];
  const activeTemplate = safeTemplates.find(
    (t) => t.name === selectedEvent && t.channel === selectedChannel,
  );

  const handleSaveTemplate = async () => {
    if (!activeTemplate) return;
    setSavingTemplate(true);
    try {
      const updated = await communicationService.updateTemplate(activeTemplate.id, {
        subject: selectedChannel === 'email' ? editSubject : undefined,
        body: editBody,
        whatsappTemplateName:
          selectedChannel === 'whatsapp' ? editWaName : undefined,
        language: editLanguage,
        approvalStatus: editApprovalStatus,
      });
      setTemplates((prev) =>
        prev.map((t) => (t.id === updated.id ? updated : t)),
      );
      addToast('Message template saved successfully', 'success');
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to save template', 'error');
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleToggleRuleActive = async (rule: ReminderRule) => {
    try {
      const updated = await communicationService.updateRule(rule.id, {
        isActive: !rule.isActive,
      });
      setRules((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      addToast(`Rule ${updated.isActive ? 'activated' : 'deactivated'}`, 'info');
    } catch (err: any) {
      addToast('Failed to update rule status', 'error');
    }
  };

  const handleToggleRuleChannel = async (
    rule: ReminderRule,
    chan: 'email' | 'whatsapp',
  ) => {
    const currentChannels = rule.channels || ['email', 'whatsapp'];
    const newChannels = currentChannels.includes(chan)
      ? currentChannels.filter((c) => c !== chan)
      : [...currentChannels, chan];

    if (newChannels.length === 0) {
      addToast('At least one delivery channel must remain enabled', 'warning');
      return;
    }

    try {
      const updated = await communicationService.updateRule(rule.id, {
        channels: newChannels,
      });
      setRules((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      addToast(`Updated channels for ${rule.name}`, 'info');
    } catch (err: any) {
      addToast('Failed to update rule channels', 'error');
    }
  };

  const handleSaveRuleEdit = async () => {
    if (!editingRule) return;
    try {
      const updated = await communicationService.updateRule(editingRule.id, {
        daysBefore: editingRule.daysBefore,
        isActive: editingRule.isActive,
        channels: editingRule.channels,
      });
      setRules((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setEditingRule(null);
      addToast('Reminder rule updated successfully', 'success');
    } catch (err: any) {
      addToast('Failed to update rule', 'error');
    }
  };

  const handleSendTest = async () => {
    if (!testRecipient.trim()) {
      addToast(`Please enter a recipient ${selectedChannel === 'email' ? 'email' : 'phone number'}`, 'warning');
      return;
    }
    setSendingTest(true);
    try {
      await communicationService.sendTest({
        templateName: selectedEvent,
        channel: selectedChannel,
        to: testRecipient.trim(),
      });
      addToast(`Test ${selectedChannel} dispatched to ${testRecipient}!`, 'success');
      setTestModalOpen(false);
      setTestRecipient('');
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to dispatch test message', 'error');
    } finally {
      setSendingTest(false);
    }
  };

  // Sample rendered preview
  const sampleData: Record<string, string> = {
    company_name: 'Alderway Labs',
    admin_name: 'Dr. John Doe',
    plan: 'Gold',
    expiry_date: '08 Dec 2026',
    days_left: '15',
    renew_link: 'https://hrm-smoky.vercel.app/billing',
    amount: '₹34,990',
  };

  const renderSample = (text: string) => {
    if (!text) return '';
    return text.replace(/{{\s*([a-zA-Z0-9_]+)\s*}}/g, (_, k) => sampleData[k] || `{{${k}}}`);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      <PageHeader
        eyebrow="AUTOMATED NOTIFICATIONS"
        title="Reminders & Communication Templates"
        description="Configure automated subscription lifecycle dispatch rules and personalize multi-channel Email & WhatsApp message templates."
      />

      {/* SECTION 1: REMINDER RULES TABLE */}
      <div className="bg-white rounded-2xl border border-hairline p-6">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-hairline">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-pine/10 flex items-center justify-center text-pine">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-serif font-bold text-ink">
                Automated Lifecycle Rules
              </h2>
              <p className="text-xs text-muted">
                Daily cron triggers evaluated at 09:00 IST. Automatically de-duplicates multiple executions.
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-pine border border-emerald-200 rounded-full">
            {rules.filter((r) => r.isActive).length} / {rules.length} Active
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-hairline text-[11px] font-semibold text-muted uppercase tracking-wider">
                <th className="py-3 px-3">Rule Schedule</th>
                <th className="py-3 px-3">Timing Offset</th>
                <th className="py-3 px-3">Active Channels</th>
                <th className="py-3 px-3">Rule Status</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-muted">
                    Loading reminder rules...
                  </td>
                </tr>
              ) : rules.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-muted">
                    No reminder rules configured.
                  </td>
                </tr>
              ) : (
                rules.map((rule) => {
                  const days = rule.daysBefore;
                  const timingText =
                    days > 0
                      ? `${days} days before expiry`
                      : days === 0
                        ? 'On expiry day (0d)'
                        : `${Math.abs(days)} days after (grace)`;

                  const activeChannels = rule.channels || ['email', 'whatsapp'];

                  return (
                    <tr key={rule.id} className="hover:bg-paper/70 transition-colors">
                      <td className="py-3 px-3 font-medium text-ink">
                        {rule.name}
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-paper border border-hairline text-xs font-medium text-ink">
                          <Clock className="w-3 h-3 text-gold" />
                          {timingText}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={activeChannels.includes('email')}
                              onChange={() => handleToggleRuleChannel(rule, 'email')}
                              className="rounded text-pine focus:ring-pine"
                            />
                            <span className="text-xs text-ink">Email</span>
                          </label>
                          <label className="flex items-center gap-1.5 cursor-pointer ml-2">
                            <input
                              type="checkbox"
                              checked={activeChannels.includes('whatsapp')}
                              onChange={() => handleToggleRuleChannel(rule, 'whatsapp')}
                              className="rounded text-emerald-600 focus:ring-emerald-500"
                            />
                            <span className="text-xs text-ink">WhatsApp</span>
                          </label>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => handleToggleRuleActive(rule)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            rule.isActive ? 'bg-pine' : 'bg-gray-200'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white ring-0 transition duration-200 ease-in-out ${
                              rule.isActive ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setEditingRule({ ...rule })}
                          className="p-1 rounded text-muted hover:text-ink hover:bg-gray-100 transition-colors"
                          title="Edit Timing"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 2: TEMPLATE EDITOR WITH LIVE PREVIEW */}
      <div className="bg-white rounded-2xl border border-hairline p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-hairline">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gold/15 flex items-center justify-center text-gold">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-serif font-bold text-ink">
                Message Template Studio
              </h2>
              <p className="text-xs text-muted">
                Design and preview rich HTML emails and pre-approved WhatsApp templates.
              </p>
            </div>
          </div>

          {/* Channel Tabs */}
          <div className="flex items-center bg-paper p-1 rounded-xl border border-hairline">
            <button
              type="button"
              onClick={() => setSelectedChannel('email')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                selectedChannel === 'email'
                  ? 'bg-white text-pine-deep'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <Mail className="w-3.5 h-3.5 text-pine" />
              Email Template
            </button>
            <button
              type="button"
              onClick={() => setSelectedChannel('whatsapp')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                selectedChannel === 'whatsapp'
                  ? 'bg-white text-pine-deep'
                  : 'text-muted hover:text-ink'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
              WhatsApp Template
            </button>
          </div>
        </div>

        {/* Event Selection Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {Object.entries(EVENT_LABELS).map(([eventKey, label]) => (
            <button
              key={eventKey}
              type="button"
              onClick={() => setSelectedEvent(eventKey)}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                selectedEvent === eventKey
                  ? 'border-pine bg-pine/10 text-pine-deep font-semibold'
                  : 'border-hairline text-muted hover:border-gray-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Dynamic Variable Chips */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
            Available Variable Tags
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            {VARIABLE_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(chip);
                  addToast(`Copied ${chip} to clipboard`, 'info');
                }}
                className="px-2.5 py-1 rounded-md bg-paper hover:bg-pine/10 text-[11px] font-mono text-pine-deep border border-hairline transition-colors"
                title="Click to copy tag"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        {/* Editor & Preview Split View */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left: Editor Inputs */}
          <div className="space-y-4">
            {selectedChannel === 'email' ? (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                  Email Subject Line
                </label>
                <input
                  type="text"
                  value={editSubject}
                  onChange={(e) => setEditSubject(e.target.value)}
                  placeholder="e.g. Action Required: Your Keystone HRM {{plan}} plan expires in {{days_left}} days"
                  className="w-full text-sm rounded-xl border border-hairline bg-paper px-3.5 py-2.5 text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                    Meta Template Name
                  </label>
                  <input
                    type="text"
                    value={editWaName}
                    onChange={(e) => setEditWaName(e.target.value)}
                    placeholder="e.g. keystone_expiring_soon"
                    className="w-full text-sm rounded-xl border border-hairline bg-paper px-3 py-2 text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-pine/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                    Meta Approval Status
                  </label>
                  <select
                    value={editApprovalStatus}
                    onChange={(e) => setEditApprovalStatus(e.target.value)}
                    className="w-full text-sm rounded-xl border border-hairline bg-paper px-3 py-2 text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-pine/30"
                  >
                    <option value="APPROVED">APPROVED (Active)</option>
                    <option value="PENDING">PENDING REVIEW</option>
                    <option value="DRAFT">DRAFT</option>
                  </select>
                </div>
              </div>
            )}

            {/* Template Body */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
                  {selectedChannel === 'email' ? 'HTML / Message Body' : 'WhatsApp Message Body'}
                </label>
                {selectedChannel === 'whatsapp' && (
                  <span className="text-[11px] text-muted">
                    Only approved templates can initiate chats
                  </span>
                )}
              </div>
              <textarea
                rows={12}
                value={editBody}
                onChange={(e) => setEditBody(e.target.value)}
                placeholder="Compose template content with mustache {{tags}}..."
                className="w-full font-mono text-xs rounded-xl border border-hairline bg-paper p-3 text-ink focus:bg-white focus:outline-none focus:ring-2 focus:ring-pine/30 focus:border-pine"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setTestModalOpen(true)}
                className="px-4 py-2.5 text-xs font-semibold text-pine-deep bg-white border border-hairline rounded-xl hover:bg-gray-50 flex items-center gap-1.5 transition-colors"
              >
                <Send className="w-3.5 h-3.5 text-pine" />
                Send Test To Me
              </button>

              <button
                type="button"
                onClick={handleSaveTemplate}
                disabled={savingTemplate}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-gradient-to-r from-pine to-pine rounded-xl hover:opacity-95 transition-opacity disabled:opacity-50 flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                {savingTemplate ? 'Saving...' : 'Save Template'}
              </button>
            </div>
          </div>

          {/* Right: Live Preview Panel */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted">
                Live Rendered Preview
              </label>
              <span className="text-[11px] text-gold font-medium flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Sample Company Data
              </span>
            </div>

            {selectedChannel === 'email' ? (
              <div className="rounded-2xl border border-hairline bg-paper p-4 min-h-[380px] overflow-hidden">
                <div className="bg-white rounded-xl border border-hairline overflow-hidden">
                  <div className="bg-pine-deep px-4 py-3 flex items-center justify-between text-white">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-gold" />
                      <span className="font-serif font-bold text-sm tracking-tight">
                        Keystone <span className="font-normal text-pine">HRM</span>
                      </span>
                    </div>
                    <span className="text-[10px] uppercase font-semibold text-white/60 tracking-wider">
                      Platform Notice
                    </span>
                  </div>
                  <div className="p-4 space-y-3">
                    <div className="text-xs font-semibold text-ink pb-2 border-b border-gray-100">
                      Subject: {renderSample(editSubject) || '(No subject)'}
                    </div>
                    <div
                      className="text-xs text-ink leading-relaxed prose prose-sm max-w-none"
                      dangerouslySetInnerHTML={{ __html: renderSample(editBody) }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* WhatsApp Preview Bubble */
              <div className="rounded-2xl border border-hairline bg-[#E5DDD5] p-4 min-h-[380px] flex items-center justify-center">
                <div className="max-w-xs w-full bg-white rounded-2xl rounded-tl-none p-3 border border-black/5 relative space-y-2">
                  <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                    <span>Keystone HRM Official</span>
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 inline" />
                  </div>
                  <div className="text-xs text-gray-800 whitespace-pre-wrap leading-relaxed">
                    {renderSample(editBody) || 'Type your message body on the left...'}
                  </div>
                  <div className="text-[9px] text-gray-400 text-right">
                    09:00 AM • Delivered
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* EDIT RULE TIMING MODAL */}
      {editingRule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-hairline p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-serif font-bold text-ink">
              Edit Rule: {editingRule.name}
            </h3>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                Days Offset (Positive = before expiry, 0 = on expiry, Negative = grace)
              </label>
              <input
                type="number"
                value={editingRule.daysBefore}
                onChange={(e) =>
                  setEditingRule({
                    ...editingRule,
                    daysBefore: parseInt(e.target.value, 10) || 0,
                  })
                }
                className="w-full text-sm rounded-xl border border-hairline px-3 py-2 text-ink"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingRule(null)}
                className="px-4 py-2 text-xs font-medium text-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveRuleEdit}
                className="px-4 py-2 text-xs font-semibold text-white bg-pine rounded-xl hover:opacity-95"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SEND TEST MODAL */}
      {testModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-hairline p-6 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-serif font-bold text-ink">
              Send Test {selectedChannel === 'email' ? 'Email' : 'WhatsApp'}
            </h3>
            <p className="text-xs text-muted">
              Dispatches template <strong>{EVENT_LABELS[selectedEvent]}</strong> with sample company data.
            </p>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                {selectedChannel === 'email' ? 'Recipient Email Address' : 'Recipient Phone Number (E.164)'}
              </label>
              <input
                type={selectedChannel === 'email' ? 'email' : 'tel'}
                value={testRecipient}
                onChange={(e) => setTestRecipient(e.target.value)}
                placeholder={
                  selectedChannel === 'email'
                    ? 'your.email@example.com'
                    : '+919876543210'
                }
                className="w-full text-sm rounded-xl border border-hairline px-3.5 py-2.5 text-ink"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTestModalOpen(false)}
                className="px-4 py-2 text-xs font-medium text-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSendTest}
                disabled={sendingTest}
                className="px-4 py-2 text-xs font-semibold text-white bg-pine rounded-xl hover:opacity-95 disabled:opacity-50"
              >
                {sendingTest ? 'Sending...' : 'Send Test'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
