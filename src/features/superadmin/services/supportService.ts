import { superAdminApiClient } from './superAdminApiClient';

export interface TicketMessage {
  id: string;
  senderId: string;
  senderName: string;
  isStaff: boolean;
  isInternalNote: boolean;
  text: string;
  attachments?: Array<{
    name: string;
    url: string;
    size: number;
    mimeType?: string;
  }>;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNo: string;
  companyId: string;
  raisedById?: string;
  raisedByName?: string;
  raisedByEmail?: string;
  subject: string;
  description?: string;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'waiting' | 'resolved' | 'closed';
  assigneeId?: string;
  assigneeName?: string;
  slaDue?: string;
  messages: TicketMessage[];
  messageCount?: number;
  lastMessage?: TicketMessage;
  unread?: boolean;
  createdAt: string;
  updatedAt: string;
  company: {
    id: string;
    name: string;
    slug: string;
    adminEmail?: string;
    adminName?: string;
    adminPhone?: string;
  };
}

export interface TicketStatsResponse {
  total: number;
  open: number;
  inProgress: number;
  waiting: number;
  resolved: number;
  closed: number;
  urgent: number;
  activeOpenTotal: number;
}

export interface QueryTicketsParams {
  status?: string;
  priority?: string;
  category?: string;
  companyId?: string;
  assigneeId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export const supportService = {
  async getStats(): Promise<TicketStatsResponse> {
    const res = await superAdminApiClient.get<TicketStatsResponse>(
      '/api/superadmin/support/stats',
    );
    return res.data;
  },

  async getTickets(params?: QueryTicketsParams): Promise<{
    items: SupportTicket[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const res = await superAdminApiClient.get('/api/superadmin/support', {
      params,
    });
    return res.data;
  },

  async getTicketById(id: string): Promise<SupportTicket> {
    const res = await superAdminApiClient.get<SupportTicket>(
      `/api/superadmin/support/${id}`,
    );
    return res.data;
  },

  async replyTicket(
    id: string,
    payload: {
      text: string;
      isInternalNote?: boolean;
      status?: string;
      attachments?: any[];
    },
  ): Promise<SupportTicket> {
    const res = await superAdminApiClient.post<SupportTicket>(
      `/api/superadmin/support/${id}/reply`,
      payload,
    );
    return res.data;
  },

  async updateTicket(
    id: string,
    payload: {
      status?: string;
      priority?: string;
      category?: string;
      assigneeId?: string;
      assigneeName?: string;
      slaDue?: string;
    },
  ): Promise<SupportTicket> {
    const res = await superAdminApiClient.put<SupportTicket>(
      `/api/superadmin/support/${id}`,
      payload,
    );
    return res.data;
  },

  async resolve(id: string): Promise<SupportTicket> {
    const res = await superAdminApiClient.post<SupportTicket>(
      `/api/superadmin/support/${id}/resolve`,
    );
    return res.data;
  },

  async close(id: string): Promise<SupportTicket> {
    const res = await superAdminApiClient.post<SupportTicket>(
      `/api/superadmin/support/${id}/close`,
    );
    return res.data;
  },

  async reopen(id: string): Promise<SupportTicket> {
    const res = await superAdminApiClient.post<SupportTicket>(
      `/api/superadmin/support/${id}/reopen`,
    );
    return res.data;
  },
};

