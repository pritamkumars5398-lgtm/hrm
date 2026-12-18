import { hasBackend } from '@/config/env'
import { apiClient, apiErrorMessage } from './apiClient'

/**
 * Pure money formatting only — the mock payroll-run/payslip generator that used
 * to live here has been removed (§ payroll: no mock data). Kept because Reports
 * still uses these two formatters for its own (still-mock, out of scope) payroll
 * cost figure.
 */

/** Rupees → "₹1,23,456". No decimals — payroll amounts are whole rupees. */
export function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

/** Compact form for big headline figures — "₹18.2L". */
export function formatMoneyCompact(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(amount)
}

export class PayrollRunError extends Error {}

export type PayrollRunStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'LOCKED' | 'PAID'

type Person = { id: string; name: string } | null

/** One month of payroll for the whole company (DRAFT -> SUBMITTED -> APPROVED -> LOCKED -> PAID). */
export type PayrollRun = {
  id: string
  month: string
  status: PayrollRunStatus
  allowEarly: boolean
  /** True once the month's last day has come (company time zone). */
  monthReady: boolean
  createdBy: Person
  submittedBy: Person
  submittedAt: string | null
  approvedBy: Person
  approvedAt: string | null
  rejectedBy: Person
  rejectionReason: string | null
  lockedAt: string | null
  paidAt: string | null
  totals: { employees: number; gross: number; deductions: number; net: number; warnings: number }
  skipped: { employeeId: string; employeeName: string }[]
}

const DEMO_ONLY = 'Payroll runs need the server. They are not available in demo mode.'

async function runAction(month: string, action: 'submit' | 'approve' | 'reject' | 'lock' | 'mark-paid', body?: object) {
  if (!hasBackend) throw new PayrollRunError(DEMO_ONLY)
  try {
    const { data } = await apiClient.post<PayrollRun>(`/payroll/runs/${month}/${action}`, body ?? {})
    return data
  } catch (error) {
    throw new PayrollRunError(apiErrorMessage(error, 'We could not update this payroll run.'))
  }
}

export const payrollRunService = {
  /** Null when nobody has started payroll for the month yet. */
  async get(month: string): Promise<PayrollRun | null> {
    if (!hasBackend) return null
    try {
      const { data } = await apiClient.get<{ run: PayrollRun | null }>('/payroll/runs', { params: { month } })
      return data.run
    } catch (error) {
      throw new PayrollRunError(apiErrorMessage(error, 'We could not load the payroll run.'))
    }
  },

  /** Creates the run, or refreshes its draft payslips while it is still a draft. */
  async createOrRefresh(month: string, allowEarly: boolean): Promise<PayrollRun> {
    if (!hasBackend) throw new PayrollRunError(DEMO_ONLY)
    try {
      const { data } = await apiClient.post<PayrollRun>('/payroll/runs', { month, allowEarly })
      return data
    } catch (error) {
      throw new PayrollRunError(apiErrorMessage(error, 'We could not start payroll for that month.'))
    }
  },

  submit: (month: string) => runAction(month, 'submit'),
  approve: (month: string) => runAction(month, 'approve'),
  reject: (month: string, reason: string) => runAction(month, 'reject', { reason }),
  lock: (month: string) => runAction(month, 'lock'),
  markPaid: (month: string) => runAction(month, 'mark-paid'),

  /** Downloads the bank transfer CSV for a locked or paid run. */
  async downloadBankFile(month: string): Promise<void> {
    if (!hasBackend) throw new PayrollRunError(DEMO_ONLY)
    try {
      const { data } = await apiClient.get<Blob>(`/payroll/runs/${month}/bank-export`, { responseType: 'blob' })
      const url = URL.createObjectURL(data)
      const link = document.createElement('a')
      link.href = url
      link.download = `payroll-bank-${month}.csv`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (error) {
      throw new PayrollRunError(apiErrorMessage(error, 'We could not download the bank file.'))
    }
  },
}
