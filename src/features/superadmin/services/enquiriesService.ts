import { superAdminApiClient } from './superAdminApiClient';
import { env } from '@/config/env';

export interface EnquiryTimelineItem {
  action: string;
  actor: string;
  timestamp: string;
  note?: string;
}

export interface PlatformEnquiry {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  employeeCount?: string | null;
  teamSize?: string | null;
  planInterest?: string | null;
  message?: string | null;
  source: string;
  status: 'new' | 'contacted' | 'demo_scheduled' | 'converted' | 'lost';
  lostReason?: string | null;
  assignedToId?: string | null;
  assignedToName?: string | null;
  followUpDate?: string | null;
  notes?: string | null;
  timeline?: EnquiryTimelineItem[];
  createdAt: string;
  updatedAt: string;
}

export interface EnquiryStatsResponse {
  total: number;
  new: number;
  contacted: number;
  demoScheduled: number;
  converted: number;
  lost: number;
}

export interface QueryEnquiriesParams {
  status?: string;
  assignedToId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export const enquiriesService = {
  async getStats(): Promise<EnquiryStatsResponse> {
    const res = await superAdminApiClient.get<EnquiryStatsResponse>(
      '/api/superadmin/enquiries/stats',
    );
    return res.data;
  },

  async getEnquiries(params?: QueryEnquiriesParams): Promise<{
    items: PlatformEnquiry[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const res = await superAdminApiClient.get('/api/superadmin/enquiries', {
      params,
    });
    return res.data;
  },

  async getEnquiryById(id: string): Promise<PlatformEnquiry> {
    const res = await superAdminApiClient.get<PlatformEnquiry>(
      `/api/superadmin/enquiries/${id}`,
    );
    return res.data;
  },

  async updateEnquiry(
    id: string,
    payload: {
      status?: string;
      lostReason?: string;
      assignedToId?: string;
      assignedToName?: string;
      followUpDate?: string;
      notes?: string;
    },
  ): Promise<PlatformEnquiry> {
    const res = await superAdminApiClient.put<PlatformEnquiry>(
      `/api/superadmin/enquiries/${id}`,
      payload,
    );
    return res.data;
  },

  getExportCsvUrl(): string {
    const baseUrl = env.apiBaseUrl || 'http://localhost:3002';
    return `${baseUrl}/api/superadmin/enquiries/export`;
  },
};

