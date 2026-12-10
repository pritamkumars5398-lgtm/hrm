import { superAdminApiClient } from './superAdminApiClient';

export interface AnalyticsSummary {
  mrr: number;
  arr: number;
  activeCompanies: number;
  newCompanies: number;
  churnedCompanies: number;
  churnRate: number;
  totalLeads: number;
  convertedLeads: number;
  leadConversionRate: number;
}

export interface PlanMixItem {
  planKey: string;
  count: number;
  mrr: number;
  share: number;
}

export interface TopCompanyItem {
  id: string;
  name: string;
  plan: string;
  status: string;
  employees: number;
}

export interface AnalyticsResponse {
  periodLabel: string;
  summary: AnalyticsSummary;
  planMix: PlanMixItem[];
  renewalsVsCancellations: {
    renewals: number;
    cancellations: number;
  };
  moduleUsage: {
    punches: number;
    leaves: number;
    payslips: number;
  };
  supportSla: {
    totalTickets: number;
    resolvedTickets: number;
    avgResolutionHours: number;
    resolvedRate: number;
  };
  topCompanies: TopCompanyItem[];
  trend: Array<{
    label: string;
    mrr: number;
    companies: number;
  }>;
}

export const analyticsService = {
  async getAnalytics(params?: {
    range?: '7d' | '30d' | '90d' | '12m' | 'custom';
    from?: string;
    to?: string;
  }): Promise<AnalyticsResponse> {
    const res = await superAdminApiClient.get<AnalyticsResponse>(
      '/api/superadmin/analytics',
      { params },
    );
    return res.data;
  },

  async downloadCsv(params?: { range?: string; from?: string; to?: string }): Promise<void> {
    const res = await superAdminApiClient.get('/api/superadmin/analytics/export/csv', {
      params,
      responseType: 'blob',
    });
    const blob = new Blob([res.data], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `keystone_analytics_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  async downloadPdf(params?: { range?: string; from?: string; to?: string }): Promise<void> {
    const res = await superAdminApiClient.get('/api/superadmin/analytics/export/pdf', {
      params,
      responseType: 'blob',
    });
    const blob = new Blob([res.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `keystone_analytics_report_${new Date().toISOString().split('T')[0]}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },
};

