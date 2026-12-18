import { apiClient, apiErrorMessage } from './apiClient';
import { approvalsService } from './approvalsService';

/** Categories the backend accepts (CreateExpenseClaimDto). */
export const EXPENSE_CATEGORIES = [
  'Travel',
  'Food',
  'Fuel',
  'Hotel',
  'Client Dinner',
  'Conference',
  'Office Supplies',
  'Internet',
  'Communication',
  'Medical',
  'Training',
  'Equipment',
  'Miscellaneous',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type ExpenseClaim = {
  id: string;
  employeeId?: string;
  title: string;
  category: string;
  amount: number;
  approvedAmount?: number | null;
  reimbursedAmount?: number | null;
  claimDate: string;
  receiptUrl?: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REIMBURSED';
  rejectionReason?: string | null;
  employeeName?: string;
  createdAt?: string;
  history?: { action: string; userId: string; timestamp: string }[];
};

export class ExpenseError extends Error {}

export const expenseService = {
  /** The signed-in employee's own claims. */
  async list(): Promise<ExpenseClaim[]> {
    try {
      const { data } = await apiClient.get<ExpenseClaim[]>('/expenses');
      return data;
    } catch (error) {
      throw new ExpenseError(apiErrorMessage(error, 'Could not load expense claims.'));
    }
  },

  /** Every claim in the company. Needs expenses.manage. */
  async listAll(): Promise<ExpenseClaim[]> {
    try {
      const { data } = await apiClient.get<ExpenseClaim[]>('/expenses/all');
      return data;
    } catch (error) {
      throw new ExpenseError(apiErrorMessage(error, 'Could not load all expense claims.'));
    }
  },

  async create(payload: {
    title: string;
    category: ExpenseCategory;
    amount: number;
    claimDate: string;
    receiptUrl?: string;
  }): Promise<ExpenseClaim> {
    try {
      const { data } = await apiClient.post<ExpenseClaim>('/expenses', payload);
      return data;
    } catch (error) {
      throw new ExpenseError(apiErrorMessage(error, 'Could not submit expense claim.'));
    }
  },

  /**
   * Approve or reject a pending claim. The backend decides claims through the
   * Approvals hub, so we find the claim's pending approval and decide that.
   */
  async decide(
    id: string,
    status: 'APPROVED' | 'REJECTED',
    rejectionReason?: string,
  ): Promise<void> {
    const pending = await approvalsService.listPending();
    const approval = pending.find(
      (a) => a.sourceModule === 'Expense' && a.sourceRecordId === id,
    );
    if (!approval) {
      throw new ExpenseError('This claim has no pending approval. Refresh and try again.');
    }
    await approvalsService.decide(approval.id, { status, rejectionReason });
  },

  /** Marks an APPROVED claim as paid out. */
  async reimburse(id: string): Promise<ExpenseClaim> {
    try {
      const { data } = await apiClient.patch<ExpenseClaim>(`/expenses/${id}/reimburse`, {});
      return data;
    } catch (error) {
      throw new ExpenseError(apiErrorMessage(error, 'Could not reimburse expense claim.'));
    }
  },
};
