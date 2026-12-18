import { apiClient } from '@/services/apiClient'

export type ExitType = 'RESIGNATION' | 'TERMINATION' | 'RETIREMENT' | 'OTHER'
export type ExitStatus =
  | 'INITIATED'
  | 'APPROVED'
  | 'CLEARANCE'
  | 'SETTLED'
  | 'CLOSED'
  | 'WITHDRAWN'
  | 'REJECTED'

export type ClearanceItem = {
  key: string
  label: string
  category: 'ASSET' | 'IT' | 'FINANCE' | 'HANDOVER' | string
  assetId: string | null
  done: boolean
  note: string | null
  doneByUserId: string | null
  doneAt: string | null
}

export type Settlement = {
  lastMonth: string
  daysInMonth: number
  daysPayable: number
  monthlyGross: number
  dailyRate: number
  salaryForDays: number
  alreadyPaidInPayslip: boolean
  leaveEntitlement: number
  leaveUsed: number
  leaveDaysUnused: number
  leaveEncashment: number
  recoveries: number
  recoveryNote: string | null
  netPayable: number
  computedAt: string
  confirmedAt: string | null
}

export type ExitCase = {
  id: string
  employeeId: string
  employeeUserId: string
  type: ExitType
  reason: string
  noticeDays: number
  resignationDate: string
  lastWorkingDay: string
  status: ExitStatus
  initiatedBy: 'SELF' | 'HR'
  rejectionReason: string | null
  clearance: ClearanceItem[]
  settlement: Settlement | null
  closedAt: string | null
  createdAt: string
  employee: {
    id: string
    name: string
    employeeCode: string
    jobTitle: string
    department: string
    email: string
    startDate: string
  } | null
  clearanceDone: boolean
  canClose: boolean
  today: string
}

export type StartExitInput = {
  employeeId: string
  type: ExitType
  reason: string
  resignationDate?: string
  noticeDays?: number
  lastWorkingDay?: string
}

export type ResignInput = {
  reason: string
  resignationDate?: string
  lastWorkingDay?: string
}

export type SettlementInput = {
  recoveries?: number
  recoveryNote?: string
  leaveDaysOverride?: number
}

export const EXIT_TYPE_LABEL: Record<ExitType, string> = {
  RESIGNATION: 'Resignation',
  TERMINATION: 'Termination',
  RETIREMENT: 'Retirement',
  OTHER: 'Other',
}

export const EXIT_STATUS_LABEL: Record<ExitStatus, string> = {
  INITIATED: 'Waiting for approval',
  APPROVED: 'Approved',
  CLEARANCE: 'Clearance',
  SETTLED: 'Settled',
  CLOSED: 'Closed',
  WITHDRAWN: 'Withdrawn',
  REJECTED: 'Not approved',
}

/** The main steps of an exit, in order. */
export const EXIT_STEPS: Array<{ status: ExitStatus; label: string }> = [
  { status: 'INITIATED', label: 'Started' },
  { status: 'APPROVED', label: 'Approved' },
  { status: 'CLEARANCE', label: 'Clearance' },
  { status: 'SETTLED', label: 'F&F settled' },
  { status: 'CLOSED', label: 'Closed' },
]

const enc = encodeURIComponent

export const offboardingService = {
  policy: async (): Promise<{ noticeDays: number }> =>
    (await apiClient.get<{ noticeDays: number }>('/offboarding/policy')).data,

  mine: async (): Promise<ExitCase | null> => {
    const res = await apiClient.get<ExitCase | ''>('/offboarding/me')
    return res.data || null
  },

  resign: async (input: ResignInput): Promise<ExitCase> =>
    (await apiClient.post<ExitCase>('/offboarding/resign', input)).data,

  withdrawMine: async (): Promise<ExitCase> =>
    (await apiClient.post<ExitCase>('/offboarding/me/withdraw')).data,

  list: async (status: 'ACTIVE' | 'CLOSED' | 'ALL' = 'ACTIVE'): Promise<ExitCase[]> =>
    (await apiClient.get<ExitCase[]>('/offboarding', { params: { status } })).data,

  get: async (id: string): Promise<ExitCase> =>
    (await apiClient.get<ExitCase>(`/offboarding/${enc(id)}`)).data,

  start: async (input: StartExitInput): Promise<ExitCase> =>
    (await apiClient.post<ExitCase>('/offboarding', input)).data,

  approve: async (id: string, lastWorkingDay?: string): Promise<ExitCase> =>
    (await apiClient.post<ExitCase>(`/offboarding/${enc(id)}/approve`, { lastWorkingDay })).data,

  reject: async (id: string, reason: string): Promise<ExitCase> =>
    (await apiClient.post<ExitCase>(`/offboarding/${enc(id)}/reject`, { reason })).data,

  withdraw: async (id: string): Promise<ExitCase> =>
    (await apiClient.post<ExitCase>(`/offboarding/${enc(id)}/withdraw`)).data,

  setClearance: async (id: string, key: string, done: boolean, note?: string): Promise<ExitCase> =>
    (
      await apiClient.patch<ExitCase>(`/offboarding/${enc(id)}/clearance/${enc(key)}`, {
        done,
        note: note || undefined,
      })
    ).data,

  computeSettlement: async (id: string, input: SettlementInput): Promise<ExitCase> =>
    (await apiClient.post<ExitCase>(`/offboarding/${enc(id)}/settlement`, input)).data,

  confirmSettlement: async (id: string): Promise<ExitCase> =>
    (await apiClient.post<ExitCase>(`/offboarding/${enc(id)}/settlement/confirm`)).data,

  close: async (id: string): Promise<ExitCase> =>
    (await apiClient.post<ExitCase>(`/offboarding/${enc(id)}/close`)).data,
}

/** Rupee amount with Indian grouping, no decimals for whole numbers. */
export function money(n: number): string {
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(n)}`
}
