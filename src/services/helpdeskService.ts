import { apiClient, apiErrorMessage } from './apiClient'

export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED'

export type TicketComment = {
  id: string
  author: string
  comment: string
  timestamp: string
}

export type Ticket = {
  id: string
  ticketNo: string
  employeeId: string
  employeeName: string
  subject: string
  description: string
  category: 'HR' | 'IT' | 'Finance' | 'Admin'
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  status: TicketStatus
  assignedToId?: string | null
  assignedToName?: string
  resolution?: string | null
  comments: TicketComment[]
  createdAt: string
  updatedAt?: string
}

/** Matches CreateTicketDto. The API rejects any other field. */
export type CreateTicketPayload = {
  subject: string
  description: string
  category: Ticket['category']
  priority: Ticket['priority']
}

export class HelpdeskError extends Error {}

async function call<T>(fn: () => Promise<{ data: T }>, fallback: string): Promise<T> {
  try {
    const { data } = await fn()
    return data
  } catch (error) {
    throw new HelpdeskError(apiErrorMessage(error, fallback))
  }
}

export const helpdeskService = {
  /** Tickets the signed-in employee raised. */
  listMine: () => call(() => apiClient.get<Ticket[]>('/helpdesk'), 'Could not load your tickets.'),

  /** Every ticket in the company. Needs helpdesk.manage. */
  listAll: () => call(() => apiClient.get<Ticket[]>('/helpdesk/all'), 'Could not load tickets.'),

  create: (payload: CreateTicketPayload) =>
    call(() => apiClient.post<Ticket>('/helpdesk', payload), 'Could not raise the ticket.'),

  /** Owner or helpdesk manager. RESOLVED needs a resolution note. */
  updateStatus: (id: string, payload: { status: TicketStatus; resolution?: string; assignedToId?: string }) =>
    call(() => apiClient.patch<Ticket>(`/helpdesk/${id}/status`, payload), 'Could not update the ticket.'),

  /** Returns the ticket's full comment list. */
  addComment: (id: string, comment: string) =>
    call(
      () => apiClient.post<TicketComment[]>(`/helpdesk/${id}/comment`, { comment }),
      'Could not add the comment.',
    ),
}
