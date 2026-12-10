import { superAdminApiClient } from './superAdminApiClient';
import type { PlatformRole } from '../auth/superAdminAuthStore';

export interface PlatformStaffMember {
  id: string;
  email: string;
  name: string;
  role: PlatformRole;
  roleDisplay: string;
  isActive: boolean;
  twoFactorEnabled: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
  failedAttempts: number;
}

export interface InviteStaffPayload {
  email: string;
  name: string;
  role: 'support' | 'billing' | 'platform_owner';
}

export interface Setup2FAResponse {
  secret: string;
  otpAuthUri: string;
  backupCodes: string[];
}

export const teamService = {
  async list(): Promise<PlatformStaffMember[]> {
    const res = await superAdminApiClient.get<PlatformStaffMember[]>(
      '/api/superadmin/team',
    );
    return res.data;
  },

  async invite(payload: InviteStaffPayload): Promise<{
    success: boolean;
    user: Partial<PlatformStaffMember>;
    inviteLink: string;
  }> {
    const res = await superAdminApiClient.post(
      '/api/superadmin/team/invite',
      payload,
    );
    return res.data;
  },

  async update(
    id: string,
    payload: { name?: string; role?: PlatformRole; isActive?: boolean },
  ): Promise<PlatformStaffMember> {
    const res = await superAdminApiClient.patch<PlatformStaffMember>(
      `/api/superadmin/team/${id}`,
      payload,
    );
    return res.data;
  },

  async remove(id: string): Promise<{ success: boolean; message: string }> {
    const res = await superAdminApiClient.delete<{ success: boolean; message: string }>(
      `/api/superadmin/team/${id}`,
    );
    return res.data;
  },

  async setup2FA(): Promise<Setup2FAResponse> {
    const res = await superAdminApiClient.post<Setup2FAResponse>(
      '/api/superadmin/team/2fa/setup',
    );
    return res.data;
  },

  async verify2FA(code: string): Promise<{ success: boolean; message: string }> {
    const res = await superAdminApiClient.post<{ success: boolean; message: string }>(
      '/api/superadmin/team/2fa/verify',
      { code },
    );
    return res.data;
  },

  async disable2FA(code: string): Promise<{ success: boolean; message: string }> {
    const res = await superAdminApiClient.post<{ success: boolean; message: string }>(
      '/api/superadmin/team/2fa/disable',
      { code },
    );
    return res.data;
  },
};
