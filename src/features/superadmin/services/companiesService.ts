import { superAdminApiClient } from './superAdminApiClient';

export interface CompanyItem {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  industry: string;
  size: string;
  status: string;
  plan: string;
  adminName: string;
  adminEmail: string;
  adminPhone: string | null;
  employeeCount: number;
  employeeLimit: number;
  subscriptionEndDate: string | null;
  daysLeft: number;
  subscriptionState: string;
  lastActiveAt: string;
  createdAt: string;
}

export interface CompaniesListResponse {
  companies: CompanyItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CompanyStatsResponse {
  total: number;
  active: number;
  trial: number;
  suspended: number;
  deleted: number;
}

export interface CreateCompanyPayload {
  name: string;
  slug: string;
  industry?: string;
  size?: string;
  country?: string;
  state?: string;
  city?: string;
  gstNumber?: string;
  website?: string;
  logo?: string;
  adminName: string;
  adminEmail: string;
  adminPhone?: string;
  sendInviteEmail?: boolean;
  planKey: string;
  billingCycle?: string;
  isTrial?: boolean;
  trialDays?: number;
  discount?: number;
  amount?: number;
}

export interface CompanyDetailResponse {
  organization: {
    id: string;
    name: string;
    slug: string;
    industry: string;
    size: string;
    country?: string;
    state?: string;
    city?: string;
    gstNumber?: string;
    website?: string;
    logo?: string;
    adminName: string;
    adminEmail: string;
    adminPhone?: string;
    plan: string;
    status: string;
    optOutEmail?: boolean;
    optOutWhatsApp?: boolean;
    notes?: string;
    tags?: string[];
    createdAt: string;
  };
  subscription: {
    id: string;
    planKey: string;
    planName: string;
    billingCycle: string;
    startDate: string;
    endDate: string;
    status: string;
    state: string;
    amount: number;
    discount: number;
    daysLeft: number;
    employeeLimit: number;
    storageGBLimit: number;
    features: Record<string, any>;
    history?: any[];
  } | null;
  usage: {
    employeesUsed: number;
    employeeLimit: number;
    employeeUsagePercent: number;
    storageUsedGB: number;
    storageLimitGB: number;
    storageUsagePercent: number;
  };
  users: Array<{
    id: string;
    membershipId: string;
    name: string;
    email: string;
    jobTitle: string;
    permissions: string[];
    joinedAt?: string;
  }>;
  attendanceRate: number;
  auditLogs: Array<{
    id: string;
    action: string;
    actor: { id: string; name: string; email: string };
    createdAt: string;
  }>;
}

export const superAdminCompaniesService = {
  async list(params: Record<string, any>): Promise<CompaniesListResponse> {
    const res = await superAdminApiClient.get<CompaniesListResponse>(
      '/api/superadmin/companies',
      { params },
    );
    return res.data;
  },

  async getStats(): Promise<CompanyStatsResponse> {
    const res = await superAdminApiClient.get<CompanyStatsResponse>(
      '/api/superadmin/companies/stats',
    );
    return res.data;
  },

  async checkSlug(slug: string): Promise<{ available: boolean; slug: string }> {
    const res = await superAdminApiClient.get<{ available: boolean; slug: string }>(
      '/api/superadmin/companies/check-slug',
      { params: { slug } },
    );
    return res.data;
  },

  async checkEmail(email: string): Promise<{ available: boolean }> {
    const res = await superAdminApiClient.get<{ available: boolean }>(
      '/api/superadmin/companies/check-email',
      { params: { email } },
    );
    return res.data;
  },

  async create(payload: CreateCompanyPayload) {
    const res = await superAdminApiClient.post('/api/superadmin/companies', payload);
    return res.data;
  },

  async getDetail(id: string): Promise<CompanyDetailResponse> {
    const res = await superAdminApiClient.get<CompanyDetailResponse>(
      `/api/superadmin/companies/${id}`,
    );
    return res.data;
  },

  async update(id: string, payload: Partial<CreateCompanyPayload> & { notes?: string; tags?: string[]; status?: string }) {
    const res = await superAdminApiClient.put(`/api/superadmin/companies/${id}`, payload);
    return res.data;
  },

  async toggleSuspend(id: string) {
    const res = await superAdminApiClient.post(`/api/superadmin/companies/${id}/suspend`);
    return res.data;
  },

  async softDelete(id: string) {
    const res = await superAdminApiClient.delete(`/api/superadmin/companies/${id}`);
    return res.data;
  },

  async listArchived(): Promise<Array<{ id: string; name: string; slug: string; adminEmail: string; deletedAt: string; daysUntilPurge: number }>> {
    const res = await superAdminApiClient.get('/api/superadmin/companies/archived/list');
    return res.data;
  },

  async restore(id: string) {
    const res = await superAdminApiClient.post(`/api/superadmin/companies/${id}/restore`);
    return res.data;
  },

  async permanentDelete(id: string) {
    const res = await superAdminApiClient.delete(`/api/superadmin/companies/${id}/permanent`);
    return res.data;
  },

  async impersonate(id: string, reason: string): Promise<{ token: string; redirectUrl: string; company: { id: string; name: string; slug: string } }> {
    const res = await superAdminApiClient.post(`/api/superadmin/companies/${id}/impersonate`, {
      reason,
    });
    return res.data;
  },

  async getModules(id: string) {
    const res = await superAdminApiClient.get(`/api/superadmin/companies/${id}/modules`);
    return res.data;
  },

  async overrideModule(
    id: string,
    payload: { moduleKey: string; enabled: boolean | string; reason: string },
  ) {
    const res = await superAdminApiClient.put(
      `/api/superadmin/companies/${id}/modules/override`,
      payload,
    );
    return res.data;
  },
};

