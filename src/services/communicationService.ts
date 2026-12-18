import { apiClient, apiErrorMessage } from './apiClient'
import { hasBackend } from '@/config/env'

/**
 * Company messages (backend: /communication). In-app always works; email and
 * WhatsApp only when the server has them set up. No demo data: without a
 * backend the page says so.
 */

export type Channel = 'IN_APP' | 'EMAIL' | 'WHATSAPP'
export type Audience = 'ALL' | 'DEPARTMENT' | 'SELECTED'

export type ChannelStatus = {
  inApp: { available: boolean }
  email: { available: boolean; reason: string | null }
  whatsapp: { available: boolean; reason: string | null }
}

export type AudienceOptions = {
  departments: string[]
  employees: { id: string; name: string; department: string; jobTitle: string; hasPhone: boolean }[]
}

export type SentMessage = {
  id: string
  subject: string
  body: string
  channels: Channel[]
  audienceType: Audience
  departments: string[]
  employeeCount: number
  recipientCount: number
  emailSent: number
  emailFailed: number
  whatsappSent: number
  whatsappFailed: number
  sentByName: string
  createdAt: string
  recipientNames?: string[]
}

export type SendMessagePayload = {
  subject: string
  body: string
  channels: Channel[]
  audienceType: Audience
  departments?: string[]
  employeeIds?: string[]
}

export class CommunicationError extends Error {}

async function call<T>(fn: () => Promise<{ data: T }>, fallback: string): Promise<T> {
  if (!hasBackend) throw new CommunicationError('Company messages need the backend.')
  try {
    const res = await fn()
    return res.data
  } catch (error) {
    throw new CommunicationError(apiErrorMessage(error, fallback))
  }
}

export const communicationService = {
  channels: () => call(() => apiClient.get<ChannelStatus>('/communication/channels'), 'Could not check channels.'),

  audience: () => call(() => apiClient.get<AudienceOptions>('/communication/audience'), 'Could not load people.'),

  history: () => call(() => apiClient.get<SentMessage[]>('/communication/messages'), 'Could not load sent messages.'),

  getOne: (id: string) =>
    call(() => apiClient.get<SentMessage>(`/communication/messages/${id}`), 'Could not load the message.'),

  send: (payload: SendMessagePayload) =>
    call(() => apiClient.post<SentMessage>('/communication/messages', payload), 'Could not send the message.'),
}
