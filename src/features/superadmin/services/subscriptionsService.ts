import { superAdminApiClient } from './superAdminApiClient';

export interface SubscriptionStats {
  mrr: number;
  arr: number;
  renewalsThisMonth: number;
  expiringIn7Days: number;
  expiredThisMonth: number;
}

export interface SubscriptionItem {
  id: string;
  companyId: string;
  companyName: string;
  companySlug?: string | null;
  adminEmail?: string | null;
  adminPhone?: string | null;
  planKey: 'silver' | 'gold' | 'platinum';
  billingCycle: 'monthly' | 'yearly';
  startDate: string;
  endDate: string;
  daysRemaining: number;
  status: 'active' | 'trialing' | 'expiring' | 'grace' | 'expired' | 'cancelled';
  autoRenew: boolean;
  amount: number;
  discount: number;
  history?: any[];
  employeeCount?: number;
  employeeLimit?: number;
}

export interface SubscriptionListResponse {
  items: SubscriptionItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface SubscriptionQuery {
  search?: string;
  status?: string;
  tab?: string;
  planKey?: string;
  plan?: string;
  billingCycle?: string;
  cycle?: string;
  expiryWindow?: string;
  page?: number;
  limit?: number;
}

export const subscriptionsService = {
  async getStats(): Promise<SubscriptionStats> {
    const res = await superAdminApiClient.get('/api/superadmin/subscriptions/stats');
    return res.data;
  },

  async list(query?: SubscriptionQuery): Promise<SubscriptionListResponse> {
    const res = await superAdminApiClient.get('/api/superadmin/subscriptions', {
      params: {
        ...query,
        tab: query?.status || query?.tab,
        plan: query?.planKey || query?.plan,
        cycle: query?.billingCycle || query?.cycle,
      },
    });
    const data = res.data || {};
    const rawItems: any[] = data.items || data.subscriptions || [];
    const normalizedItems: SubscriptionItem[] = rawItems.map((sub: any) => ({
      ...sub,
      daysRemaining: sub.daysRemaining ?? sub.daysLeft ?? 0,
    }));
    return {
      items: normalizedItems,
      total: data.total ?? normalizedItems.length,
      page: data.page ?? 1,
      limit: data.limit ?? 15,
      totalPages: data.totalPages ?? 1,
    };
  },

  async refreshStatuses() {
    const res = await superAdminApiClient.post(
      '/api/superadmin/subscriptions/refresh-status',
    );
    return res.data;
  },

  async renew(id: string) {
    const res = await superAdminApiClient.post(
      `/api/superadmin/subscriptions/${id}/renew`,
    );
    return res.data;
  },

  async extend(id: string, days: number, reason: string) {
    const res = await superAdminApiClient.post(
      `/api/superadmin/subscriptions/${id}/extend`,
      { days, reason },
    );
    return res.data;
  },

  async changePlan(id: string, newPlanKey: string, reason?: string) {
    const res = await superAdminApiClient.post(
      `/api/superadmin/subscriptions/${id}/change-plan`,
      { newPlanKey, reason },
    );
    return res.data;
  },

  async cancel(id: string, reason: string) {
    const res = await superAdminApiClient.post(
      `/api/superadmin/subscriptions/${id}/cancel`,
      { reason },
    );
    return res.data;
  },

  async toggleAutoRenew(id: string) {
    const res = await superAdminApiClient.post(
      `/api/superadmin/subscriptions/${id}/auto-renew`,
    );
    return res.data;
  },

  async recordPayment(
    id: string,
    payload: {
      amount: number;
      method: string;
      reference?: string;
      notes?: string;
    },
  ) {
    const res = await superAdminApiClient.post(
      `/api/superadmin/subscriptions/${id}/manual-payment`,
      payload,
    );
    return res.data;
  },
};

