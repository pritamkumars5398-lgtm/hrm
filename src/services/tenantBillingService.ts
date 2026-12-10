import { apiClient, apiErrorMessage } from './apiClient';

export type BillingSummary = {
  company: {
    id: string;
    name: string;
    plan: string;
    status: string;
  };
  subscription: {
    id: string;
    planKey: string;
    billingCycle: string;
    amount: number;
    startDate: string;
    endDate: string;
    daysLeft: number;
    graceDays: number;
    isExpiring: boolean;
    isGrace: boolean;
    isExpired: boolean;
    autoRenew: boolean;
    status: string;
  };
  plan: {
    key: string;
    name: string;
    priceMonthly: number;
    priceYearly: number;
    employeeLimit: number;
    adminLimit: number;
    storageGb: number;
    features: Record<string, boolean>;
  };
  usage: {
    employees: { current: number; limit: number; percent: number };
    adminSeats: { current: number; limit: number; percent: number };
    storage: { currentGb: number; limitGb: number; percent: number };
  };
  invoices: Array<{
    id: string;
    invoiceNo: string;
    amount: number;
    subtotal: number;
    tax: number;
    status: string;
    method?: string;
    createdAt: string;
    dueDate?: string;
    paidAt?: string;
  }>;
};

export const tenantBillingService = {
  async getBillingSummary(): Promise<BillingSummary> {
    try {
      const { data } = await apiClient.get<BillingSummary>('/billing');
      return data;
    } catch (err: any) {
      throw new Error(apiErrorMessage(err, 'Failed to fetch billing information.'));
    }
  },

  async downloadInvoicePdf(invoiceId: string, invoiceNo: string): Promise<void> {
    try {
      const response = await apiClient.get(`/billing/invoices/${invoiceId}/pdf`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `invoice-${invoiceNo}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      throw new Error(apiErrorMessage(err, 'Failed to download invoice PDF.'));
    }
  },

  async requestUpgrade(targetPlan: string, notes?: string): Promise<{ success: boolean; message: string }> {
    try {
      const { data } = await apiClient.post('/billing/request-upgrade', { targetPlan, notes });
      return data;
    } catch (err: any) {
      throw new Error(apiErrorMessage(err, 'Failed to submit upgrade request.'));
    }
  },

  async requestRenewal(notes?: string): Promise<{ success: boolean; message: string }> {
    try {
      const { data } = await apiClient.post('/billing/request-renewal', { notes });
      return data;
    } catch (err: any) {
      throw new Error(apiErrorMessage(err, 'Failed to submit renewal request.'));
    }
  },
};

