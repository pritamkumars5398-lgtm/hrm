import { superAdminApiClient } from './superAdminApiClient';

export interface PlatformAuditLog {
  id: string;
  actor: {
    id?: string;
    name?: string;
    email?: string;
    role?: string;
  };
  action: string;
  companyId?: string | null;
  companyName?: string | null;
  ip?: string | null;
  before?: any;
  after?: any;
  createdAt: string;
}

export interface AuditLogsResponse {
  logs: PlatformAuditLog[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  availableActions: string[];
}

export const auditLogsService = {
  async list(params?: {
    search?: string;
    action?: string;
    companyId?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Promise<AuditLogsResponse> {
    const res = await superAdminApiClient.get<AuditLogsResponse>(
      '/api/superadmin/audit-logs',
      { params },
    );
    return res.data;
  },

  async downloadCsv(params?: {
    search?: string;
    action?: string;
    companyId?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<void> {
    const res = await superAdminApiClient.get('/api/superadmin/audit-logs/export', {
      params,
      responseType: 'blob',
    });
    const blob = new Blob([res.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `keystone_audit_trail_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },
};

