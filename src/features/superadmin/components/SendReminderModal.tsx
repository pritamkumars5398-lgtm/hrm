import React, { useState } from 'react';
import { Mail, MessageSquare, Send, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { communicationService } from '../services/communicationService';
import { useToast } from './shared/Toast';

interface SendReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
  companyId?: string;
  companyName?: string;
  companyIds?: string[];
  onSuccess?: () => void;
}

const TEMPLATE_OPTIONS = [
  { value: 'expiring_soon', label: 'Expiring Soon Notice' },
  { value: 'expiry_day', label: 'Expiry Day Final Warning' },
  { value: 'expired', label: 'Grace Period / Expired Notice' },
  { value: 'renewal_success', label: 'Renewal Confirmation' },
  { value: 'payment_failed', label: 'Payment Failed Notice' },
  { value: 'welcome', label: 'Welcome & Onboarding' },
  { value: 'plan_changed', label: 'Plan Upgrade / Update Notice' },
  { value: 'account_suspended', label: 'Account Suspension Notice' },
];

export default function SendReminderModal({
  isOpen,
  onClose,
  companyId,
  companyName,
  companyIds,
  onSuccess,
}: SendReminderModalProps) {
  const { addToast } = useToast();
  const [channel, setChannel] = useState<'both' | 'email' | 'whatsapp'>('both');
  const [templateName, setTemplateName] = useState<string>('expiring_soon');
  const [reason, setReason] = useState<string>('Manual administrative reminder dispatch');
  const [sending, setSending] = useState(false);

  if (!isOpen) return null;

  const isBulk = Boolean(companyIds && companyIds.length > 0);
  const targetLabel = isBulk
    ? `${companyIds!.length} selected companies`
    : companyName || 'Company';

  const handleSend = async () => {
    setSending(true);
    try {
      if (isBulk && companyIds) {
        const res = await communicationService.bulkSendReminders({
          companyIds,
          channel,
          templateName,
          reason,
        });
        addToast(
          `Dispatched reminders: ${res.sent} sent, ${res.skipped} skipped, ${res.failed} failed.`,
          res.failed > 0 ? 'warning' : 'success',
        );
      } else if (companyId) {
        const res = await communicationService.sendManualReminder({
          companyId,
          channel,
          templateName,
          reason,
        });
        const failedResult = res.results?.find((r: any) => r.status === 'failed');
        if (failedResult) {
          addToast(
            `Failed sending to ${failedResult.channel}: ${failedResult.error || failedResult.reason}`,
            'error',
          );
        } else {
          addToast(`Reminder dispatched successfully to ${companyName}!`, 'success');
        }
      }
      onSuccess?.();
      onClose();
    } catch (err: any) {
      addToast(err.response?.data?.message || err.message || 'Failed to dispatch reminder', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl border border-[#E7EAE6] shadow-2xl max-w-lg w-full overflow-hidden">
        {/* Header */}
        <div className="p-6 bg-[#0F2D2A] text-white flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-[#C9A24B] tracking-wider uppercase">
              COMMUNICATION DISPATCH
            </div>
            <h2 className="text-lg font-serif font-bold text-white mt-0.5">
              Send Reminder Notice
            </h2>
            <p className="text-xs text-white/70 mt-0.5">Target: {targetLabel}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-5">
          {/* Channel Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B7770] mb-2">
              Delivery Channels
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setChannel('both')}
                className={`py-2.5 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition-all ${
                  channel === 'both'
                    ? 'border-[#3F9468] bg-[#52B183]/10 text-[#0F2D2A] font-semibold shadow-xs'
                    : 'border-[#E7EAE6] text-[#6B7770] hover:border-gray-300'
                }`}
              >
                <div className="flex items-center -space-x-1">
                  <Mail className="w-3.5 h-3.5 text-[#3F9468]" />
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                Email & WhatsApp
              </button>
              <button
                type="button"
                onClick={() => setChannel('email')}
                className={`py-2.5 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition-all ${
                  channel === 'email'
                    ? 'border-[#3F9468] bg-[#52B183]/10 text-[#0F2D2A] font-semibold shadow-xs'
                    : 'border-[#E7EAE6] text-[#6B7770] hover:border-gray-300'
                }`}
              >
                <Mail className="w-3.5 h-3.5 text-[#3F9468]" />
                Email Only
              </button>
              <button
                type="button"
                onClick={() => setChannel('whatsapp')}
                className={`py-2.5 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition-all ${
                  channel === 'whatsapp'
                    ? 'border-[#3F9468] bg-[#52B183]/10 text-[#0F2D2A] font-semibold shadow-xs'
                    : 'border-[#E7EAE6] text-[#6B7770] hover:border-gray-300'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                WhatsApp Only
              </button>
            </div>
          </div>

          {/* Template Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B7770] mb-2">
              Select Message Template
            </label>
            <select
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              className="w-full text-sm rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] px-3.5 py-2.5 text-[#14201C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#52B183]/30 focus:border-[#3F9468]"
            >
              {TEMPLATE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Reason input */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B7770] mb-2">
              Audit Reason / Internal Note
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Follow-up after phone conversation regarding renewal"
              className="w-full text-sm rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] px-3.5 py-2.5 text-[#14201C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#52B183]/30 focus:border-[#3F9468]"
            />
          </div>

          {/* Preview Callout */}
          <div className="rounded-xl bg-[#F8F9F7] border border-[#E7EAE6] p-3.5 text-xs text-[#6B7770] flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#3F9468] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-[#14201C]">Branded Keystone Template</p>
              <p className="mt-0.5">
                Variables like company name, expiration date, plan limits, and secure renewal links will be dynamically populated. Companies with opt-out flags will be safely respected.
              </p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-gray-50 border-t border-[#E7EAE6] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-[#6B7770] hover:text-[#14201C] rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSend}
            disabled={sending}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-gradient-to-r from-[#52B183] to-[#3A8A55] rounded-xl shadow-sm hover:opacity-95 transition-opacity disabled:opacity-50 flex items-center gap-2"
          >
            <Send className="w-3.5 h-3.5" />
            {sending ? 'Dispatching...' : 'Dispatch Now'}
          </button>
        </div>
      </div>
    </div>
  );
}

