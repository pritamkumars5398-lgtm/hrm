import { hasBackend } from '@/config/env'
import { isAxiosError } from 'axios'
import { apiClient, apiErrorMessage } from './apiClient'
import { hasPermission } from '@/shared/config/navigation'
import {
  LEAVE_ENTITLEMENT,
  LEAVE_TYPES,
  balancesFor,
  daysBetween,
  mockLeavePolicy,
  mockLeaveRequests,
  updateMockLeavePolicy,
  type LeaveBalance,
  type LeaveRequest,
  type LeaveStatus,
  type LeaveType,
} from '@/mock/mockLeave'
import { mockEmployees } from '@/mock/mockEmployees'
import { MOCK_ORGANIZATION_ID } from '@/mock/mockUsers'

export type { LeaveBalance, LeaveRequest, LeaveStatus, LeaveType }
export { LEAVE_TYPES, LEAVE_ENTITLEMENT, daysBetween }

export class LeaveError extends Error {}

export type Holiday = { id: string; date: string; name: string; location?: string | null }

const LATENCY_MS = 550
const delay = () => new Promise((r) => setTimeout(r, LATENCY_MS))

const STORAGE_KEY = 'keystone_leave_requests'

function loadRequests(): LeaveRequest[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {}
  return [...mockLeaveRequests]
}

function saveRequests(list: LeaveRequest[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {}
}

/** Mutable copy with localStorage persistence so approvals persist across re-logins. */
let requests: LeaveRequest[] = loadRequests()

export type Viewer = {
  permissions: string[]
  /** The signed-in person's name — matched against the employee directory (mock path only). */
  name: string
}

export type LeaveData = {
  balances: LeaveBalance[]
  /** Requests this viewer is allowed to see. */
  requests: LeaveRequest[]
  /** The subset they can actually decide on. */
  pendingApprovals: LeaveRequest[]
  scope: 'company' | 'me'
  /** Approved leave overlapping the next 30 days — the "who is off" calendar. */
  upcoming: LeaveRequest[]
  /** False when the caller has no Employee HR record — e.g. a Team-Members-only invite. */
  hasEmployeeRecord: boolean
  /** The company's current entitlement — editable via updatePolicy() by whoever holds leave.approve. */
  policy: { annual: number; sick: number; personal: number }
  holidays?: string[]
}

export type LeavePolicyPatch = { annual?: number; sick?: number; personal?: number }

export type ApplyLeavePayload = {
  type: LeaveType
  startDate: string
  endDate: string
  reason: string
  isHalfDay?: boolean
  halfDayPeriod?: 'FIRST_HALF' | 'SECOND_HALF'
}

const employeeFor = (name: string) => mockEmployees.find((e) => e.name === name) ?? null

/**
 * Who may decide on a request (mock path). Nobody — not even an Owner — may
 * approve their own leave; that is the one rule a leave system cannot bend.
 */
function canDecide(viewer: Viewer, request: LeaveRequest): boolean {
  if (request.employeeName === viewer.name) return false
  if (request.status !== 'PENDING') return false
  if (!hasPermission(viewer.permissions, 'leave.approve')) return false

  const isOwner = viewer.permissions.includes('*')
  const isHR = viewer.permissions.some((p) => p.startsWith('employees'))
  if (isOwner || isHR) return true

  // For Managers (team leads), only allow approving direct reports or department team members
  const me = employeeFor(viewer.name)
  if (!me) return false

  const reqEmp = mockEmployees.find((e) => e.name === request.employeeName)
  const isDirectReport = reqEmp?.managerName === viewer.name || reqEmp?.managerId === me.id
  const isSameDepartment = reqEmp?.department === me.department
  return Boolean(isDirectReport || isSameDepartment)
}

/**
 * Applying for leave and seeing your own requests is a baseline every member
 * gets — `leave.approve` only changes whether `get` also returns company-wide
 * requests and pending approvals (decided server-side, never trusted from the
 * client). Real API is authoritative once a backend is configured; the mock
 * path exists for the offline/no-backend demo.
 */
export const leaveService = {
  async get(viewer: Viewer): Promise<LeaveData> {
    if (hasBackend) {
      try {
        const { data } = await apiClient.get<LeaveData>('/leave')
        return data
      } catch (error) {
        throw new LeaveError(apiErrorMessage(error, 'We could not load leave for your company.'))
      }
    }

    await delay()

    const me = employeeFor(viewer.name)
    const manage = hasPermission(viewer.permissions, 'leave.approve')
    const scope: LeaveData['scope'] = manage ? 'company' : 'me'

    const visible = manage ? requests : requests.filter((r) => r.employeeName === viewer.name)

    const today = new Date().toISOString().slice(0, 10)
    const horizon = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

    return {
      balances: me ? balancesFor(me.id) : LEAVE_TYPES.map((type) => ({
        type,
        total: LEAVE_ENTITLEMENT[type],
        used: 0,
        pending: 0,
      })),
      requests: [...visible].sort((a, b) => b.requestedAt.localeCompare(a.requestedAt)),
      pendingApprovals: visible.filter((r) => canDecide(viewer, r)),
      scope,
      upcoming: visible
        .filter((r) => r.status === 'APPROVED' && r.endDate >= today && r.startDate <= horizon)
        .sort((a, b) => a.startDate.localeCompare(b.startDate)),
      hasEmployeeRecord: me !== null,
      policy: { annual: mockLeavePolicy.ANNUAL, sick: mockLeavePolicy.SICK, personal: mockLeavePolicy.PERSONAL },
      holidays: [],
    }
  },

  async updatePolicy(patch: LeavePolicyPatch): Promise<LeaveData['policy']> {
    if (hasBackend) {
      try {
        const { data } = await apiClient.patch<LeaveData['policy']>('/leave/policy', patch)
        return data
      } catch (error) {
        throw new LeaveError(apiErrorMessage(error, 'We could not save the leave policy.'))
      }
    }

    await delay()
    const updated = updateMockLeavePolicy({
      ...(patch.annual !== undefined ? { ANNUAL: patch.annual } : {}),
      ...(patch.sick !== undefined ? { SICK: patch.sick } : {}),
      ...(patch.personal !== undefined ? { PERSONAL: patch.personal } : {}),
    })
    return { annual: updated.ANNUAL, sick: updated.SICK, personal: updated.PERSONAL }
  },

  async apply(viewer: Viewer, payload: ApplyLeavePayload): Promise<LeaveRequest> {
    if (hasBackend) {
      try {
        const { data } = await apiClient.post<LeaveRequest>('/leave', payload)
        return data
      } catch (error) {
        throw new LeaveError(apiErrorMessage(error, 'We could not submit your leave request.'))
      }
    }

    await delay()

    const me = employeeFor(viewer.name)
    if (!me) throw new LeaveError('We could not find your employee record.')

    if (payload.endDate < payload.startDate) {
      throw new LeaveError('The end date cannot be before the start date.')
    }

    const days = daysBetween(payload.startDate, payload.endDate)

    // Unpaid leave has no allowance to run out of; the others do.
    if (payload.type !== 'UNPAID') {
      const balance = balancesFor(me.id).find((b) => b.type === payload.type)!
      const remaining = balance.total - balance.used

      if (days > remaining) {
        throw new LeaveError(
          `You only have ${remaining} ${remaining === 1 ? 'day' : 'days'} of that leave left.`,
        )
      }
    }

    // Booking the same days twice is the classic double-count bug.
    const overlapping = requests.find(
      (r) =>
        r.employeeId === me.id &&
        r.status !== 'REJECTED' &&
        r.startDate <= payload.endDate &&
        r.endDate >= payload.startDate,
    )
    if (overlapping) {
      throw new LeaveError('You already have leave booked that overlaps those dates.')
    }

    const request: LeaveRequest = {
      id: `lv-${crypto.randomUUID().slice(0, 8)}`,
      organizationId: MOCK_ORGANIZATION_ID,
      employeeId: me.id,
      employeeName: me.name,
      avatarInitials: me.avatarInitials,
      department: me.department,
      managerName: me.managerName,
      type: payload.type,
      startDate: payload.startDate,
      endDate: payload.endDate,
      days,
      isHalfDay: payload.isHalfDay ?? false,
      halfDayPeriod: payload.halfDayPeriod ?? null,
      reason: payload.reason.trim(),
      status: 'PENDING',
      requestedAt: new Date().toISOString().slice(0, 10),
      decidedBy: null,
      decidedAt: null,
    }

    requests = [request, ...requests]
    saveRequests(requests)
    return request
  },

  async decide(
    viewer: Viewer,
    id: string,
    decision: 'APPROVED' | 'REJECTED',
  ): Promise<LeaveRequest> {
    if (hasBackend) {
      try {
        const { data } = await apiClient.post<LeaveRequest>(`/leave/${id}/decide`, { decision })
        return data
      } catch (error) {
        throw new LeaveError(apiErrorMessage(error, 'We could not decide on that request.'))
      }
    }

    await delay()

    const request = requests.find((r) => r.id === id)
    if (!request) throw new LeaveError('That request no longer exists.')

    // Enforced here, not just hidden in the UI — a hidden button is not a rule.
    if (!canDecide(viewer, request)) {
      throw new LeaveError('You are not allowed to decide on this request.')
    }

    const decided: LeaveRequest = {
      ...request,
      status: decision,
      decidedBy: viewer.name,
      decidedAt: new Date().toISOString().slice(0, 10),
    }

    requests = requests.map((r) => (r.id === id ? decided : r))
    saveRequests(requests)
    return decided
  },

  async cancel(viewer: Viewer, id: string): Promise<LeaveRequest> {
    if (hasBackend) {
      try {
        const { data } = await apiClient.post<LeaveRequest>(`/leave/${id}/cancel`)
        return data
      } catch (error) {
        throw new LeaveError(apiErrorMessage(error, 'We could not cancel that request.'))
      }
    }

    await delay()

    const request = requests.find((r) => r.id === id)
    if (!request) throw new LeaveError('That request no longer exists.')

    if (request.status === 'REJECTED' || request.status === 'CANCELLED') {
      throw new LeaveError('This request is already decided or cancelled.')
    }

    const cancelled: LeaveRequest = {
      ...request,
      status: 'CANCELLED',
    }

    requests = requests.map((r) => (r.id === id ? cancelled : r))
    saveRequests(requests)
    return cancelled
  },

  /** Company holidays for one year. A 404 (older backend) means "none yet". */
  async listHolidays(year: number): Promise<Holiday[]> {
    if (!hasBackend) return []
    try {
      const { data } = await apiClient.get<Holiday[]>('/leave/holidays', { params: { year } })
      return Array.isArray(data) ? data : []
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 404) return []
      throw new LeaveError(apiErrorMessage(error, 'We could not load the holiday calendar.'))
    }
  },

  async createHoliday(payload: { date: string; name: string; location?: string }): Promise<Holiday> {
    if (!hasBackend) throw new LeaveError('Holidays can only be saved when the app is connected to the server.')
    try {
      const { data } = await apiClient.post<Holiday>('/leave/holidays', payload)
      return data
    } catch (error) {
      throw new LeaveError(apiErrorMessage(error, 'We could not add that holiday.'))
    }
  },

  async deleteHoliday(id: string): Promise<void> {
    if (!hasBackend) throw new LeaveError('Holidays can only be changed when the app is connected to the server.')
    try {
      await apiClient.delete(`/leave/holidays/${encodeURIComponent(id)}`)
    } catch (error) {
      throw new LeaveError(apiErrorMessage(error, 'We could not remove that holiday.'))
    }
  },

  getPendingCount(): number {
    return requests.filter((r) => r.status === 'PENDING').length
  },

  getAllRequests(): LeaveRequest[] {
    return requests
  },
}
