import { superAdminApiClient } from './superAdminApiClient';

export interface ReminderRule {
  id: string;
  name: string;
  channel: string;
  channels: string[];
  daysBefore: number;
  templateId?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MessageTemplate {
  id: string;
  name: string;
  channel: 'email' | 'whatsapp';
  subject?: string | null;
  body: string;
  variables: string[];
  whatsappTemplateName?: string | null;
  language?: string | null;
  variableMapping?: string[] | null;
  approvalStatus?: 'DRAFT' | 'PENDING' | 'APPROVED' | null;
  createdAt: string;
  updatedAt: string;
}

export interface MessageLogItem {
  id: string;
  companyId: string;
  companyName: string;
  companySlug?: string | null;
  channel: 'email' | 'whatsapp';
  template: string;
  recipient: string;
  maskedRecipient: string;
  status: 'queued' | 'sent' | 'delivered' | 'failed' | 'skipped';
  providerResponse?: any;
  error?: string | null;
  retryCount: number;
  uniqueKey: string;
  createdAt: string;
}

export interface MessageLogStats {
  sentToday: number;
  delivered: number;
  failed: number;
  pending: number;
}

export interface MessageLogsResponse {
  items: MessageLogItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  stats: MessageLogStats;
}

export interface SendTestPayload {
  templateName: string;
  channel: 'email' | 'whatsapp';
  to: string;
  customVariables?: Record<string, string>;
}

export interface SendManualReminderPayload {
  companyId: string;
  channel: 'email' | 'whatsapp' | 'both';
  templateName: string;
  reason?: string;
}

export interface BulkSendReminderPayload {
  companyIds: string[];
  channel: 'email' | 'whatsapp' | 'both';
  templateName: string;
  reason?: string;
}

export const communicationService = {
  // Rules
  async getRules(): Promise<ReminderRule[]> {
    const res = await superAdminApiClient.get('/api/superadmin/communication/rules');
    return res.data;
  },

  async updateRule(
    id: string,
    dto: { isActive?: boolean; daysBefore?: number; channels?: string[]; templateId?: string },
  ): Promise<ReminderRule> {
    const res = await superAdminApiClient.put(`/api/superadmin/communication/rules/${id}`, dto);
    return res.data;
  },

  // Templates
  async getTemplates(): Promise<MessageTemplate[]> {
    const res = await superAdminApiClient.get('/api/superadmin/communication/templates');
    return res.data;
  },

  async updateTemplate(
    id: string,
    dto: {
      subject?: string;
      body?: string;
      whatsappTemplateName?: string;
      language?: string;
      variableMapping?: string[];
      approvalStatus?: string;
    },
  ): Promise<MessageTemplate> {
    const res = await superAdminApiClient.put(
      `/api/superadmin/communication/templates/${id}`,
      dto,
    );
    return res.data;
  },

  // Test send
  async sendTest(payload: SendTestPayload) {
    const res = await superAdminApiClient.post(
      '/api/superadmin/communication/send-test',
      payload,
    );
    return res.data;
  },

  // Reminders
  async sendManualReminder(payload: SendManualReminderPayload) {
    const res = await superAdminApiClient.post(
      '/api/superadmin/communication/send-reminder',
      payload,
    );
    return res.data;
  },

  async bulkSendReminders(payload: BulkSendReminderPayload) {
    const res = await superAdminApiClient.post(
      '/api/superadmin/communication/bulk-send-reminder',
      payload,
    );
    return res.data;
  },

  // Logs
  async getLogs(params?: {
    channel?: string;
    status?: string;
    companyId?: string;
    search?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Promise<MessageLogsResponse> {
    const res = await superAdminApiClient.get('/api/superadmin/communication/logs', {
      params,
    });
    return res.data;
  },

  async retryLog(id: string) {
    const res = await superAdminApiClient.post(
      `/api/superadmin/communication/logs/${id}/retry`,
    );
    return res.data;
  },
};

