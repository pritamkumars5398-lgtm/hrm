import { apiClient, apiErrorMessage } from './apiClient';

export type TicketMessage = {
  id: string;
  senderId?: string;
  senderName: string;
  isStaff: boolean;
  text: string;
  attachments?: string[];
  createdAt: string;
};

export type SupportTicket = {
  id: string;
  ticketNo: string;
  companyId: string;
  subject: string;
  description?: string;
  category: string;
  priority: string;
  status: 'open' | 'in_progress' | 'waiting' | 'resolved' | 'closed';
  slaDue?: string;
  createdAt: string;
  updatedAt: string;
  messages: TicketMessage[];
};

export type CreateTicketPayload = {
  subject: string;
  description: string;
  category: string;
  priority: string;
  attachments?: string[];
};

export const tenantTicketsService = {
  async getMyTickets(): Promise<SupportTicket[]> {
    try {
      const { data } = await apiClient.get<SupportTicket[]>('/tickets');
      return data;
    } catch (err: any) {
      throw new Error(apiErrorMessage(err, 'Failed to fetch tickets.'));
    }
  },

  async getTicketById(id: string): Promise<SupportTicket> {
    try {
      const { data } = await apiClient.get<SupportTicket>(`/tickets/${id}`);
      return data;
    } catch (err: any) {
      throw new Error(apiErrorMessage(err, 'Failed to fetch ticket details.'));
    }
  },

  async createTicket(payload: CreateTicketPayload): Promise<SupportTicket> {
    try {
      const { data } = await apiClient.post<SupportTicket>('/tickets', payload);
      return data;
    } catch (err: any) {
      throw new Error(apiErrorMessage(err, 'Failed to create support ticket.'));
    }
  },

  async replyTicket(id: string, text: string, attachments?: string[]): Promise<SupportTicket> {
    try {
      const { data } = await apiClient.post<SupportTicket>(`/tickets/${id}/reply`, {
        text,
        attachments,
      });
      return data;
    } catch (err: any) {
      throw new Error(apiErrorMessage(err, 'Failed to send reply.'));
    }
  },
};

