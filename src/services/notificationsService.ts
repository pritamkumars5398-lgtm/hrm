import { hasBackend } from '@/config/env'
import { apiClient, apiErrorMessage } from './apiClient'

export type NotificationItem = {
  id: string
  title: string
  body: string
  kind: string
  link: string | null
  read: boolean
  type?: string
  priority?: string
  icon?: string | null
  holidayFrom?: string | null
  holidayTo?: string | null
  reopenDate?: string | null
  requiresAck?: boolean
  acknowledgedAt?: string | null
  pinned?: boolean
  createdAt: string
}

export type NotificationsData = {
  notifications: NotificationItem[]
  unreadCount: number
}

export type AdminBroadcast = {
  id: string
  title: string
  body: string
  type: string
  priority: string
  icon?: string | null
  imageUrl?: string | null
  attachmentUrl?: string | null
  holidayFrom?: string | null
  holidayTo?: string | null
  reopenDate?: string | null
  requiresAck: boolean
  pinned: boolean
  audienceFilter: any
  status: string
  scheduledAt?: string | null
  sentAt?: string | null
  createdBy?: string | null
  source: string
  createdAt: string
  totalRecipients: number
  deliveredCount: number
  readCount: number
  acknowledgedCount: number
}

export type CreateBroadcastPayload = {
  title: string
  body: string
  type?: 'ANNOUNCEMENT' | 'HOLIDAY' | 'URGENT' | 'POLICY' | 'SYSTEM' | 'EVENT' | 'REMINDER' | 'CELEBRATION' | string
  priority?: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT'
  icon?: string
  holidayFrom?: string
  holidayTo?: string
  reopenDate?: string
  requiresAck?: boolean
  pinned?: boolean
  audienceFilter?: {
    all?: boolean
    department?: string
    location?: string
    employeeIds?: string[]
  }
  scheduledAt?: string
}

export type NotificationSettings = {
  id?: string
  organizationId?: string
  clockInSuccess: boolean
  clockOutSuccess: boolean
  missedClockInReminder: boolean
  forgotClockOutReminder: boolean
  lateArrivalAlert: boolean
  leaveAppliedAlert: boolean
  leaveStatusAlert: boolean
  payslipGeneratedAlert: boolean
  timesheetReminder: boolean
  birthdayAnniversaryAlert: boolean
  templates?: any
}

export class NotificationsError extends Error {}

export const notificationsService = {
  /** Personal employee/caller notifications */
  async get(): Promise<NotificationsData> {
    if (!hasBackend) return { notifications: [], unreadCount: 0 }

    try {
      const { data } = await apiClient.get<NotificationsData>('/my/notifications')
      return data
    } catch {
      // Fallback to /notifications if /my/notifications is not ready
      try {
        const { data } = await apiClient.get<NotificationsData>('/notifications')
        return data
      } catch (error) {
        throw new NotificationsError(apiErrorMessage(error, 'We could not load your notifications.'))
      }
    }
  },

  async markRead(id: string): Promise<void> {
    if (!hasBackend) return
    try {
      await apiClient.patch(`/my/notifications/${id}/read`)
    } catch {
      await apiClient.post(`/notifications/${id}/read`)
    }
  },

  async markAllRead(): Promise<void> {
    if (!hasBackend) return
    try {
      await apiClient.post('/my/notifications/read-all')
    } catch {
      await apiClient.post('/notifications/read-all')
    }
  },

  async acknowledge(id: string): Promise<void> {
    if (!hasBackend) return
    try {
      await apiClient.post(`/my/notifications/${id}/acknowledge`)
    } catch (error) {
      throw new NotificationsError(apiErrorMessage(error, 'Failed to acknowledge notification.'))
    }
  },

  async registerToken(token: string): Promise<void> {
    if (!hasBackend) return
    try {
      await apiClient.post('/notifications/register-token', { token })
    } catch {
      // Best-effort
    }
  },

  // ══════════ ADMIN / BROADCAST SERVICES ══════════

  async getBroadcasts(params?: { type?: string; priority?: string; limit?: number }): Promise<{ broadcasts: AdminBroadcast[]; total: number }> {
    if (!hasBackend) return { broadcasts: [], total: 0 }
    try {
      const query = new URLSearchParams()
      query.set('scope', 'admin')
      if (params?.type && params.type !== 'ALL') query.set('type', params.type)
      if (params?.priority && params.priority !== 'ALL') query.set('priority', params.priority)
      if (params?.limit) query.set('limit', String(params.limit))

      const { data } = await apiClient.get<{ broadcasts: AdminBroadcast[]; total: number }>(`/notifications?${query.toString()}`)
      return data
    } catch (error) {
      throw new NotificationsError(apiErrorMessage(error, 'Failed to load broadcasts.'))
    }
  },

  async createBroadcast(payload: CreateBroadcastPayload): Promise<{ id: string; totalRecipients: number; deliveredCount: number; status: string }> {
    if (!hasBackend) return { id: `mock-${Date.now()}`, totalRecipients: 10, deliveredCount: 10, status: 'sent' }
    try {
      const { data } = await apiClient.post('/notifications', payload)
      return data
    } catch (error) {
      throw new NotificationsError(apiErrorMessage(error, 'Failed to send broadcast alert.'))
    }
  },

  async getAudienceCount(filter?: { department?: string; location?: string }): Promise<number> {
    if (!hasBackend) return 10
    try {
      const query = new URLSearchParams()
      if (filter?.department) query.set('department', filter.department)
      if (filter?.location) query.set('location', filter.location)
      const { data } = await apiClient.get<{ count: number }>(`/notifications/audience-count?${query.toString()}`)
      return data.count
    } catch {
      return 0
    }
  },

  async resendBroadcast(id: string): Promise<{ resentCount: number }> {
    if (!hasBackend) return { resentCount: 1 }
    try {
      const { data } = await apiClient.post(`/notifications/${id}/resend`)
      return data
    } catch (error) {
      throw new NotificationsError(apiErrorMessage(error, 'Failed to resend broadcast.'))
    }
  },

  async deleteBroadcast(id: string): Promise<void> {
    if (!hasBackend) return
    try {
      await apiClient.delete(`/notifications/${id}`)
    } catch (error) {
      throw new NotificationsError(apiErrorMessage(error, 'Failed to delete broadcast.'))
    }
  },

  async getBroadcastDetails(id: string): Promise<{
    notification: AdminBroadcast
    recipients: Array<{
      id: string
      employeeId: string
      userId?: string | null
      pushStatus?: string | null
      deliveredAt?: string | null
      readAt?: string | null
      acknowledgedAt?: string | null
      error?: string | null
    }>
  }> {
    if (!hasBackend) {
      return {
        notification: {
          id,
          title: 'Diwali Holidays Announcement',
          body: 'Office closed from Nov 1 to Nov 4',
          type: 'HOLIDAY',
          priority: 'HIGH',
          requiresAck: false,
          pinned: true,
          audienceFilter: { all: true },
          status: 'sent',
          source: 'admin',
          createdAt: new Date().toISOString(),
          totalRecipients: 5,
          deliveredCount: 4,
          readCount: 3,
          acknowledgedCount: 0,
        },
        recipients: [
          { id: 'rcp-1', employeeId: 'emp-1', pushStatus: 'DELIVERED', deliveredAt: new Date().toISOString(), readAt: new Date().toISOString() },
          { id: 'rcp-2', employeeId: 'emp-2', pushStatus: 'DELIVERED', deliveredAt: new Date().toISOString(), readAt: null },
        ],
      }
    }
    try {
      const { data } = await apiClient.get(`/notifications/${id}`)
      return data
    } catch (error) {
      throw new NotificationsError(apiErrorMessage(error, 'Failed to load announcement details.'))
    }
  },

  async updateBroadcast(id: string, payload: Partial<CreateBroadcastPayload & { status?: string }>): Promise<any> {
    if (!hasBackend) return payload
    try {
      const { data } = await apiClient.patch(`/notifications/${id}`, payload)
      return data
    } catch (error) {
      throw new NotificationsError(apiErrorMessage(error, 'Failed to update broadcast.'))
    }
  },

  async sendTestPush(): Promise<{ sent: boolean; tokenCount: number }> {
    if (!hasBackend) return { sent: true, tokenCount: 1 }
    try {
      const { data } = await apiClient.post('/notifications/test')
      return data
    } catch (error) {
      throw new NotificationsError(apiErrorMessage(error, 'Failed to send test push notification.'))
    }
  },

  async getSettings(): Promise<NotificationSettings> {
    if (!hasBackend) {
      return {
        clockInSuccess: true,
        clockOutSuccess: true,
        missedClockInReminder: true,
        forgotClockOutReminder: true,
        lateArrivalAlert: true,
        leaveAppliedAlert: true,
        leaveStatusAlert: true,
        payslipGeneratedAlert: true,
        timesheetReminder: true,
        birthdayAnniversaryAlert: true,
      }
    }
    try {
      const { data } = await apiClient.get<NotificationSettings>('/notification-settings')
      return data
    } catch (error) {
      throw new NotificationsError(apiErrorMessage(error, 'Failed to load notification settings.'))
    }
  },

  async updateSettings(settings: Partial<NotificationSettings>): Promise<NotificationSettings> {
    if (!hasBackend) return settings as NotificationSettings
    try {
      const { data } = await apiClient.put<NotificationSettings>('/notification-settings', settings)
      return data
    } catch (error) {
      throw new NotificationsError(apiErrorMessage(error, 'Failed to save notification settings.'))
    }
  },
}
