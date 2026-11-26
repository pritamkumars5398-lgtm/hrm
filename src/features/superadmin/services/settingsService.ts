import { superAdminApiClient } from './superAdminApiClient';

export interface PlatformSettings {
  id: string;
  platformName: string;
  logoUrl?: string | null;
  supportEmail: string;
  supportPhone?: string | null;
  websiteUrl: string;
  defaultTrialDays: number;
  graceDays: number;
  gstRate: number;
  invoicePrefix: string;
  companyGst?: string | null;
  companyAddress?: string | null;
  emailProvider: 'smtp' | 'resend' | 'sendgrid' | string;
  emailApiKey?: string | null;
  smtpHost?: string | null;
  smtpPort?: number | null;
  smtpUser?: string | null;
  smtpPass?: string | null;
  emailFrom?: string | null;
  whatsAppProvider: 'meta' | 'twilio' | string;
  whatsAppApiKey?: string | null;
  whatsAppPhoneId?: string | null;
  whatsAppAccountSid?: string | null;
  require2FAForAllStaff: boolean;
  sessionTimeoutMinutes: number;
  allowedLoginAttempts: number;
  restoreWindowDays: number;
  updatedAt: string;
}

export const settingsService = {
  async get(): Promise<PlatformSettings> {
    const res = await superAdminApiClient.get<PlatformSettings>(
      '/api/superadmin/settings',
    );
    return res.data;
  },

  async update(payload: Partial<PlatformSettings>): Promise<PlatformSettings> {
    const res = await superAdminApiClient.patch<PlatformSettings>(
      '/api/superadmin/settings',
      payload,
    );
    return res.data;
  },

  async sendTestEmail(to: string): Promise<{ success: boolean; message: string; isMock: boolean }> {
    const res = await superAdminApiClient.post<{
      success: boolean;
      message: string;
      isMock: boolean;
    }>('/api/superadmin/settings/test-email', { to });
    return res.data;
  },

  async sendTestWhatsApp(phone: string): Promise<{ success: boolean; message: string; isMock: boolean }> {
    const res = await superAdminApiClient.post<{
      success: boolean;
      message: string;
      isMock: boolean;
    }>('/api/superadmin/settings/test-whatsapp', { phone });
    return res.data;
  },

  async exportAllCompaniesCsv(): Promise<void> {
    const res = await superAdminApiClient.get('/api/superadmin/settings/export-all-data', {
      responseType: 'blob',
    });
    const blob = new Blob([res.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `keystone_all_companies_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },
};

