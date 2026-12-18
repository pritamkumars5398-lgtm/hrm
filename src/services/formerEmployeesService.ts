import { apiClient } from './apiClient'

/** A closed exit case joined with the employee's record (GET /offboarding/former). */
export type FormerEmployee = {
  id: string
  caseId: string
  employeeId: string
  name: string
  employeeCode: string
  jobTitle: string
  department: string
  exitDate: string
  type: 'RESIGNATION' | 'TERMINATION' | 'RETIREMENT' | 'OTHER'
  exitReason: string
  fnfStatus: 'SETTLED'
  settledAmount: number | null
  settledDate: string | null
  closedAt: string | null
}

export const formerEmployeesService = {
  getAll: async (search?: string): Promise<FormerEmployee[]> => {
    const res = await apiClient.get<FormerEmployee[]>('/offboarding/former', {
      params: { search: search?.trim() || undefined },
    })
    return res.data
  },

  /** The relieving letter PDF for a closed exit. */
  getRelievingLetter: async (caseId: string): Promise<Blob> => {
    const res = await apiClient.get<Blob>(
      `/offboarding/${encodeURIComponent(caseId)}/relieving-letter`,
      { responseType: 'blob' },
    )
    return res.data
  },
}
