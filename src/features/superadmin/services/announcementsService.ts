import { superAdminApiClient } from './superAdminApiClient';

export interface PlatformAnnouncement {
  id: string;
  title: string;
  body: string;
  audience: 'all' | 'plan' | 'selected';
  targetPlans: string[];
  targetCompanyIds: string[];
  delivery: 'banner' | 'email' | 'both';
  severity: 'info' | 'maintenance' | 'new_feature' | 'warning';
  status: 'draft' | 'scheduled' | 'live' | 'ended';
  priority?: string;
  startDate?: string | null;
  endDate?: string | null;
  publishedAt?: string | null;
  expiresAt?: string | null;
  isActive: boolean;
  emailSent?: boolean;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AnnouncementListResponse {
  announcements: PlatformAnnouncement[];
  stats: {
    total: number;
    live: number;
    scheduled: number;
    draft: number;
    ended: number;
  };
}

export interface CreateAnnouncementPayload {
  title: string;
  body: string;
  audience?: 'all' | 'plan' | 'selected';
  targetPlans?: string[];
  targetCompanyIds?: string[];
  delivery?: 'banner' | 'email' | 'both';
  severity?: 'info' | 'maintenance' | 'new_feature' | 'warning';
  status?: 'draft' | 'scheduled' | 'live';
  startDate?: string;
  endDate?: string;
}

export const announcementsService = {
  async list(params?: {
    status?: string;
    severity?: string;
    audience?: string;
    search?: string;
  }): Promise<AnnouncementListResponse> {
    const res = await superAdminApiClient.get<AnnouncementListResponse>(
      '/api/superadmin/announcements',
      { params },
    );
    return res.data;
  },

  async get(id: string): Promise<PlatformAnnouncement> {
    const res = await superAdminApiClient.get<PlatformAnnouncement>(
      `/api/superadmin/announcements/${id}`,
    );
    return res.data;
  },

  async create(payload: CreateAnnouncementPayload): Promise<PlatformAnnouncement> {
    const res = await superAdminApiClient.post<PlatformAnnouncement>(
      '/api/superadmin/announcements',
      payload,
    );
    return res.data;
  },

  async update(
    id: string,
    payload: Partial<CreateAnnouncementPayload> & { status?: string },
  ): Promise<PlatformAnnouncement> {
    const res = await superAdminApiClient.patch<PlatformAnnouncement>(
      `/api/superadmin/announcements/${id}`,
      payload,
    );
    return res.data;
  },

  async duplicate(id: string): Promise<PlatformAnnouncement> {
    const res = await superAdminApiClient.post<PlatformAnnouncement>(
      `/api/superadmin/announcements/${id}/duplicate`,
    );
    return res.data;
  },

  async end(id: string): Promise<PlatformAnnouncement> {
    const res = await superAdminApiClient.post<PlatformAnnouncement>(
      `/api/superadmin/announcements/${id}/end`,
    );
    return res.data;
  },

  async delete(id: string): Promise<{ success: boolean; message: string }> {
    const res = await superAdminApiClient.delete<{ success: boolean; message: string }>(
      `/api/superadmin/announcements/${id}`,
    );
    return res.data;
  },
};

