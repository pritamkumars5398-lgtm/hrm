import { apiClient, apiErrorMessage } from './apiClient'
import { hasBackend } from '@/config/env'

/**
 * Approval workflows (backend: /workflows). A workflow is one module plus an
 * ordered list of approver steps. Only one workflow per module is active.
 * There is no demo data: without a backend the page says so.
 */

export type WorkflowModule = 'LEAVE' | 'EXPENSE' | 'TRAVEL' | 'PAYROLL' | 'RECRUITMENT' | 'ATTENDANCE'
export type StepKind = 'ROLE' | 'EMPLOYEE' | 'REPORTING_MANAGER'

export type WorkflowStep = {
  order?: number
  kind: StepKind
  roleKey?: string | null
  employeeId?: string | null
  label?: string | null
}

export type ApprovalWorkflow = {
  id: string
  name: string
  module: WorkflowModule
  moduleLabel: string
  description: string
  isActive: boolean
  steps: (WorkflowStep & { order: number; label: string })[]
  createdAt: string
  updatedAt: string | null
}

export type WorkflowOptions = {
  modules: { key: WorkflowModule; label: string }[]
  roles: { key: string; label: string }[]
  employees: { id: string; name: string; department: string; jobTitle: string }[]
}

export type WorkflowPayload = {
  name: string
  module: WorkflowModule
  description?: string
  steps: WorkflowStep[]
  isActive?: boolean
}

export type TestRunResult = {
  employee: { id: string; name: string; department: string }
  ready: boolean
  steps: {
    order: number
    kind: StepKind
    label: string
    approvers: { employeeId: string | null; userId: string; name: string; jobTitle: string | null }[]
    problem: string | null
  }[]
}

export class WorkflowsError extends Error {}

async function call<T>(fn: () => Promise<{ data: T }>, fallback: string): Promise<T> {
  if (!hasBackend) throw new WorkflowsError('Approval workflows need the backend.')
  try {
    const res = await fn()
    return res.data
  } catch (error) {
    throw new WorkflowsError(apiErrorMessage(error, fallback))
  }
}

export const workflowsService = {
  getAll: () => call(() => apiClient.get<ApprovalWorkflow[]>('/workflows'), 'Could not load workflows.'),

  options: () => call(() => apiClient.get<WorkflowOptions>('/workflows/options'), 'Could not load the builder options.'),

  create: (payload: WorkflowPayload) =>
    call(() => apiClient.post<ApprovalWorkflow>('/workflows', payload), 'Could not save the workflow.'),

  update: (id: string, payload: Partial<WorkflowPayload>) =>
    call(() => apiClient.patch<ApprovalWorkflow>(`/workflows/${id}`, payload), 'Could not save the workflow.'),

  toggleStatus: (id: string) =>
    call(() => apiClient.patch<ApprovalWorkflow>(`/workflows/${id}/toggle`), 'Could not change the status.'),

  testRun: (id: string, employeeId: string) =>
    call(
      () => apiClient.post<TestRunResult>(`/workflows/${id}/test-run`, { employeeId }),
      'Test run failed.',
    ),

  delete: async (id: string): Promise<void> => {
    await call(() => apiClient.delete(`/workflows/${id}`), 'Could not delete the workflow.')
  },
}
