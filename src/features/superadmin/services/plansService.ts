import { superAdminApiClient } from './superAdminApiClient';

export interface PlanFeatureConfig {
  key: string;
  name: string;
  monthlyPrice: number;
  yearlyPrice: number;
  employeeLimit: number; // -1 for unlimited
  adminSeats: number; // -1 for unlimited
  storageGB: number;
  supportLevel: string;
  trialDays: number;
  highlights: string[];
  features: Record<string, boolean | string>;
  activeCompaniesCount?: number;
}

export const plansService = {
  async getAllPlans(): Promise<Record<string, PlanFeatureConfig>> {
    const res = await superAdminApiClient.get('/api/superadmin/plans');
    const data = res.data;
    if (Array.isArray(data)) {
      const map: Record<string, PlanFeatureConfig> = {};
      for (const p of data) {
        if (!p || !p.key) continue;
        map[p.key.toLowerCase()] = {
          ...p,
          activeCompaniesCount: p.companyCount ?? p.activeCompaniesCount ?? 0,
        };
      }
      return map;
    }
    return data || {};
  },

  async getAffectedCompaniesCount(key: string): Promise<{ count: number }> {
    const res = await superAdminApiClient.get(
      `/api/superadmin/plans/${key}/affected-companies`,
    );
    return res.data;
  },

  async updatePlan(
    key: string,
    dto: Partial<PlanFeatureConfig> & { applyToExisting?: boolean },
  ): Promise<PlanFeatureConfig> {
    const res = await superAdminApiClient.put(`/api/superadmin/plans/${key}`, dto);
    return res.data;
  },
};

