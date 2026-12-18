import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Sliders,
  Building,
  CreditCard,
  Mail,
  MessageSquare,
  Shield,
  Database,
  CheckCircle2,
  Send,
  Download,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';
import { settingsService, type PlatformSettings } from '../services/settingsService';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<
    'platform' | 'billing' | 'email' | 'whatsapp' | 'security' | 'data'
  >('platform');

  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form states
  const [formData, setFormData] = useState<Partial<PlatformSettings>>({});

  // Test Modals
  const [testEmailTo, setTestEmailTo] = useState('');
  const [testEmailLoading, setTestEmailLoading] = useState(false);
  const [testEmailMsg, setTestEmailMsg] = useState<string | null>(null);

  const [testWhatsAppPhone, setTestWhatsAppPhone] = useState('');
  const [testWhatsAppLoading, setTestWhatsAppLoading] = useState(false);
  const [testWhatsAppMsg, setTestWhatsAppMsg] = useState<string | null>(null);

  const [exportingData, setExportingData] = useState(false);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const data = await settingsService.get();
      setSettings(data);
      setFormData(data);
    } catch (err) {
      console.error('Failed to load settings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await settingsService.update(formData);
      setSettings(updated);
      setFormData(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to update settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendTestEmail = async () => {
    if (!testEmailTo.trim()) return;
    setTestEmailLoading(true);
    setTestEmailMsg(null);
    try {
      const res = await settingsService.sendTestEmail(testEmailTo.trim());
      setTestEmailMsg(res.message);
    } catch (err: any) {
      setTestEmailMsg(`Error: ${err.message || 'Email test failed'}`);
    } finally {
      setTestEmailLoading(false);
    }
  };

  const handleSendTestWhatsApp = async () => {
    if (!testWhatsAppPhone.trim()) return;
    setTestWhatsAppLoading(true);
    setTestWhatsAppMsg(null);
    try {
      const res = await settingsService.sendTestWhatsApp(testWhatsAppPhone.trim());
      setTestWhatsAppMsg(res.message);
    } catch (err: any) {
      setTestWhatsAppMsg(`Error: ${err.message || 'WhatsApp test failed'}`);
    } finally {
      setTestWhatsAppLoading(false);
    }
  };

  const handleExportAllCompanies = async () => {
    setExportingData(true);
    try {
      await settingsService.exportAllCompaniesCsv();
    } catch (err) {
      alert('Failed to export companies data.');
    } finally {
      setExportingData(false);
    }
  };

  const tabs = [
    { id: 'platform', label: 'Platform & Brand', icon: Building },
    { id: 'billing', label: 'Billing & Invoicing', icon: CreditCard },
    { id: 'email', label: 'Email Providers', icon: Mail },
    { id: 'whatsapp', label: 'WhatsApp API', icon: MessageSquare },
    { id: 'security', label: 'Staff Security', icon: Shield },
    { id: 'data', label: 'Data & Backup', icon: Database },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-pine mb-1">
            FLEET CONFIGURATION
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink flex items-center gap-2.5">
            <Sliders className="w-6 h-6 text-pine-deep" />
            Console Settings & Integrations
          </h1>
          <p className="text-sm text-muted mt-1">
            Global platform parameters, payment taxation, communication gateway credentials, and data retention.
          </p>
        </div>

        {saveSuccess && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Settings saved & audit logged</span>
          </div>
        )}
      </div>

      {/* Settings Navigation Tabs */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-white border border-hairline overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-pine-deep text-white'
                  : 'text-muted hover:text-ink hover:bg-paper'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="p-16 text-center bg-white rounded-2xl border border-hairline">
          <div className="w-6 h-6 border-2 border-pine border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <span className="text-xs text-muted">Loading system parameters...</span>
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="p-6 rounded-2xl bg-white border border-hairline space-y-6">
            {/* 1. PLATFORM TAB */}
            {activeTab === 'platform' && (
              <div className="space-y-4 max-w-2xl">
                <div>
                  <h3 className="font-display text-base font-bold text-ink">
                    Platform Branding & Contacts
                  </h3>
                  <p className="text-xs text-muted">
                    These details appear across generated PDF invoices, tenant onboarding emails, and support footers.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      Platform Name
                    </label>
                    <input
                      type="text"
                      value={formData.platformName || ''}
                      onChange={(e) => setFormData({ ...formData, platformName: e.target.value })}
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      Official Support Email
                    </label>
                    <input
                      type="email"
                      value={formData.supportEmail || ''}
                      onChange={(e) => setFormData({ ...formData, supportEmail: e.target.value })}
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      Support Hotline Phone
                    </label>
                    <input
                      type="text"
                      value={formData.supportPhone || ''}
                      onChange={(e) => setFormData({ ...formData, supportPhone: e.target.value })}
                      placeholder="+91 (022) 8899-1122"
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      Landing Page / Portal URL
                    </label>
                    <input
                      type="url"
                      value={formData.websiteUrl || ''}
                      onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 2. BILLING TAB */}
            {activeTab === 'billing' && (
              <div className="space-y-4 max-w-2xl">
                <div>
                  <h3 className="font-display text-base font-bold text-ink">
                    Subscription Lifecycle & Tax Invoicing
                  </h3>
                  <p className="text-xs text-muted">
                    Configure Indian GST tax calculations, automated sequential prefixing, and renewal grace periods.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      Default Free Trial (Days)
                    </label>
                    <input
                      type="number"
                      value={formData.defaultTrialDays ?? 14}
                      onChange={(e) =>
                        setFormData({ ...formData, defaultTrialDays: Number(e.target.value) })
                      }
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      Expiration Grace Period (Days)
                    </label>
                    <input
                      type="number"
                      value={formData.graceDays ?? 7}
                      onChange={(e) => setFormData({ ...formData, graceDays: Number(e.target.value) })}
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      Applicable GST Rate (%)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={formData.gstRate ?? 18}
                      onChange={(e) => setFormData({ ...formData, gstRate: Number(e.target.value) })}
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                    />
                    <span className="text-[11px] text-muted">
                      Standard Indian GST (Split 50% CGST + 50% SGST)
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      Invoice Number Prefix
                    </label>
                    <input
                      type="text"
                      value={formData.invoicePrefix || 'INV'}
                      onChange={(e) => setFormData({ ...formData, invoicePrefix: e.target.value })}
                      placeholder="e.g. INV"
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      Company GSTIN (For Invoices)
                    </label>
                    <input
                      type="text"
                      value={formData.companyGst || ''}
                      onChange={(e) => setFormData({ ...formData, companyGst: e.target.value })}
                      placeholder="27AAACK1234F1Z5"
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      Registered Legal Address
                    </label>
                    <input
                      type="text"
                      value={formData.companyAddress || ''}
                      onChange={(e) => setFormData({ ...formData, companyAddress: e.target.value })}
                      placeholder="Keystone Towers, BKC, Mumbai 400051"
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 3. EMAIL TAB */}
            {activeTab === 'email' && (
              <div className="space-y-4 max-w-2xl">
                <div>
                  <h3 className="font-display text-base font-bold text-ink">
                    Email Delivery Gateway
                  </h3>
                  <p className="text-xs text-muted">
                    Powers automated subscription expiry reminders, invoice dispatch, and password resets.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      Primary Email Provider
                    </label>
                    <select
                      value={formData.emailProvider || 'smtp'}
                      onChange={(e) => setFormData({ ...formData, emailProvider: e.target.value })}
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm bg-white text-ink"
                    >
                      <option value="smtp">Standard SMTP (Gmail, AWS SES, Custom)</option>
                      <option value="resend">Resend API</option>
                      <option value="sendgrid">Twilio SendGrid API</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      SMTP Host
                    </label>
                    <input
                      type="text"
                      value={formData.smtpHost || ''}
                      onChange={(e) => setFormData({ ...formData, smtpHost: e.target.value })}
                      placeholder="smtp.gmail.com"
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      SMTP Port
                    </label>
                    <input
                      type="number"
                      value={formData.smtpPort ?? 587}
                      onChange={(e) => setFormData({ ...formData, smtpPort: Number(e.target.value) })}
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      SMTP User / Account
                    </label>
                    <input
                      type="text"
                      value={formData.smtpUser || ''}
                      onChange={(e) => setFormData({ ...formData, smtpUser: e.target.value })}
                      placeholder="notifications@keystonehrm.com"
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      SMTP Password / App Secret (Masked)
                    </label>
                    <input
                      type="password"
                      value={formData.smtpPass || ''}
                      onChange={(e) => setFormData({ ...formData, smtpPass: e.target.value })}
                      placeholder="Leave blank to retain current password"
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      Resend / SendGrid API Key (Masked)
                    </label>
                    <input
                      type="password"
                      value={formData.emailApiKey || ''}
                      onChange={(e) => setFormData({ ...formData, emailApiKey: e.target.value })}
                      placeholder="Leave blank to retain current key"
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                    />
                  </div>
                </div>

                {/* Send Test Email Drawer */}
                <div className="p-4 rounded-xl bg-paper border border-hairline space-y-3 mt-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-ink">
                    Verify Email Dispatch
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={testEmailTo}
                      onChange={(e) => setTestEmailTo(e.target.value)}
                      placeholder="Enter recipient email (e.g. your email)"
                      className="flex-1 h-9 px-3 rounded-lg border border-hairline bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleSendTestEmail}
                      disabled={testEmailLoading}
                      className="px-4 h-9 rounded-lg bg-pine text-white text-xs font-semibold hover:bg-pine-deep disabled:opacity-50 cursor-pointer"
                    >
                      {testEmailLoading ? 'Sending...' : 'Send Test Email'}
                    </button>
                  </div>
                  {testEmailMsg && (
                    <div className="text-xs font-medium text-emerald-800">{testEmailMsg}</div>
                  )}
                </div>
              </div>
            )}

            {/* 4. WHATSAPP TAB */}
            {activeTab === 'whatsapp' && (
              <div className="space-y-4 max-w-2xl">
                <div>
                  <h3 className="font-display text-base font-bold text-ink">
                    WhatsApp Business Messaging Gateway
                  </h3>
                  <p className="text-xs text-muted">
                    Connect Meta Cloud API or Twilio WhatsApp to send high-urgency expiry alerts.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      WhatsApp Provider
                    </label>
                    <select
                      value={formData.whatsAppProvider || 'meta'}
                      onChange={(e) => setFormData({ ...formData, whatsAppProvider: e.target.value })}
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm bg-white text-ink"
                    >
                      <option value="meta">Meta WhatsApp Cloud API (Graph API)</option>
                      <option value="twilio">Twilio Programmable WhatsApp</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      Phone Number ID / Twilio Account SID
                    </label>
                    <input
                      type="text"
                      value={formData.whatsAppPhoneId || ''}
                      onChange={(e) => setFormData({ ...formData, whatsAppPhoneId: e.target.value })}
                      placeholder="e.g. 109844238819203"
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                      API Access Token (Masked)
                    </label>
                    <input
                      type="password"
                      value={formData.whatsAppApiKey || ''}
                      onChange={(e) => setFormData({ ...formData, whatsAppApiKey: e.target.value })}
                      placeholder="Leave blank to retain current token"
                      className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                    />
                  </div>
                </div>

                {/* Send Test WhatsApp Box */}
                <div className="p-4 rounded-xl bg-paper border border-hairline space-y-3 mt-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-ink">
                    Verify WhatsApp Dispatch
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      value={testWhatsAppPhone}
                      onChange={(e) => setTestWhatsAppPhone(e.target.value)}
                      placeholder="+919876543210 (with country code)"
                      className="flex-1 h-9 px-3 rounded-lg border border-hairline bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleSendTestWhatsApp}
                      disabled={testWhatsAppLoading}
                      className="px-4 h-9 rounded-lg bg-pine text-white text-xs font-semibold hover:bg-pine-deep disabled:opacity-50 cursor-pointer"
                    >
                      {testWhatsAppLoading ? 'Sending...' : 'Send Test Ping'}
                    </button>
                  </div>
                  {testWhatsAppMsg && (
                    <div className="text-xs font-medium text-emerald-800">{testWhatsAppMsg}</div>
                  )}
                </div>
              </div>
            )}

            {/* 5. SECURITY TAB */}
            {activeTab === 'security' && (
              <div className="space-y-4 max-w-2xl">
                <div>
                  <h3 className="font-display text-base font-bold text-ink">
                    Staff Authentication & Session Safeguards
                  </h3>
                  <p className="text-xs text-muted">
                    Configure global security policies, 2FA mandates, and session expirations.
                  </p>
                </div>

                <div className="space-y-4 pt-2">
                  <label className="flex items-start gap-3 p-4 rounded-xl bg-paper border border-hairline cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(formData.require2FAForAllStaff)}
                      onChange={(e) =>
                        setFormData({ ...formData, require2FAForAllStaff: e.target.checked })
                      }
                      className="w-4 h-4 text-pine rounded mt-0.5"
                    />
                    <div>
                      <div className="text-xs font-bold text-ink">
                        Mandate Two-Factor Authentication for All Staff
                      </div>
                      <div className="text-xs text-muted mt-0.5">
                        When enabled, any support specialist or billing manager must complete TOTP verification upon signing in.
                      </div>
                    </div>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                        Session Inactivity Timeout (Minutes)
                      </label>
                      <input
                        type="number"
                        value={formData.sessionTimeoutMinutes ?? 120}
                        onChange={(e) =>
                          setFormData({ ...formData, sessionTimeoutMinutes: Number(e.target.value) })
                        }
                        className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                        Max Consecutive Failed Logins
                      </label>
                      <input
                        type="number"
                        value={formData.allowedLoginAttempts ?? 5}
                        onChange={(e) =>
                          setFormData({ ...formData, allowedLoginAttempts: Number(e.target.value) })
                        }
                        className="w-full h-10 px-3 rounded-xl border border-hairline text-sm text-ink"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 6. DATA TAB */}
            {activeTab === 'data' && (
              <div className="space-y-5 max-w-2xl">
                <div>
                  <h3 className="font-display text-base font-bold text-ink">
                    Data Retention & Disaster Recovery
                  </h3>
                  <p className="text-xs text-muted">
                    Backup retention policies and company registry export utilities.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950 space-y-1">
                  <div className="font-bold uppercase tracking-wider text-ink">
                    30-Day Safe Restoration Guarantee
                  </div>
                  <div className="text-[#4A5550] leading-relaxed">
                    Soft-deleted companies, archived employees, and terminated contracts are held in an isolated recovery quarantine for {formData.restoreWindowDays ?? 30} days before permanent purging.
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleExportAllCompanies}
                    disabled={exportingData}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-pine-deep text-white text-xs font-semibold hover:bg-pine-deep transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {exportingData ? 'Generating Registry...' : 'Export Complete Companies Directory (CSV)'}
                    </span>
                  </button>
                  <p className="text-[11px] text-muted mt-1.5">
                    Includes company identifiers, plan tiers, status, administrator contacts, and workforce sizes.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Sticky Save Bar */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-pine to-pine text-white text-xs font-semibold shadow-[#3A8A55]/20 hover:opacity-95 transition-all cursor-pointer"
            >
              {saving ? 'Applying Configuration...' : 'Save & Publish Changes'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
