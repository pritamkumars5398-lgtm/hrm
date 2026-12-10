import { superAdminApiClient } from './superAdminApiClient';

export interface DashboardStatsResponse {
  kpi: {
    totalCompanies: number;
    activeCompanies: number;
    trialCompanies: number;
    suspendedCompanies: number;
    totalEmployees: number;
    mrr: number;
    expiringIn7Days: number;
    expiringIn15Days: number;
    openTickets: number;
    newEnquiries: number;
  };
  charts: {
    companiesPerMonth: Array<{ month: string; count: number }>;
    planDistribution: Array<{ name: string; count: number; color: string }>;
    revenue12Months: Array<{ month: string; revenue: number }>;
  };
  expiringSoonList: Array<{
    id: string;
    companyId: string;
    companyName: string;
    slug: string;
    planKey: string;
    status: string;
    endDate: string;
    daysLeft: number;
  }>;
  recentActivity: Array<{
    id: string;
    action: string;
    actor: { id: string; name: string; email: string; role: string };
    companyId?: string | null;
    ip?: string | null;
    createdAt: string;
  }>;
}

export const superAdminDashboardService = {
  async getStats(): Promise<DashboardStatsResponse> {
    const res = await superAdminApiClient.get<DashboardStatsResponse>(
      '/api/superadmin/dashboard/stats',
    );
    return res.data;
  },

  async getBadges(): Promise<{
    openTickets: number;
    newEnquiries: number;
    expiringSoon: number;
  }> {
    const res = await superAdminApiClient.get<{
      openTickets: number;
      newEnquiries: number;
      expiringSoon: number;
    }>('/api/superadmin/dashboard/badges');
    return res.data;
  },
};

