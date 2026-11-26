import { superAdminApiClient } from './superAdminApiClient';

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface PlatformInvoice {
  id: string;
  companyId: string;
  subscriptionId?: string | null;
  invoiceNo: string;
  subtotal: number;
  tax: number;
  cgst?: number | null;
  sgst?: number | null;
  igst?: number | null;
  amount: number;
  itemsJson?: InvoiceItem[] | null;
  status: 'paid' | 'pending' | 'failed' | 'refunded';
  dueDate?: string | null;
  method?: string | null;
  paidAt?: string | null;
  reference?: string | null;
  refundedAt?: string | null;
  refundAmount?: number | null;
  refundReason?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  company: {
    id: string;
    name: string;
    slug: string;
    adminEmail?: string | null;
    adminName?: string | null;
    adminPhone?: string | null;
  };
}

export interface InvoiceStatsResponse {
  collectedThisMonth: number;
  pendingAmount: number;
  pendingCount: number;
  failedCount: number;
  refundedAmount: number;
  refundedCount: number;
}

export interface QueryInvoicesParams {
  status?: string;
  companyId?: string;
  method?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export const invoicesService = {
  async getStats(): Promise<InvoiceStatsResponse> {
    const res = await superAdminApiClient.get<InvoiceStatsResponse>(
      '/api/superadmin/invoices/stats',
    );
    return res.data;
  },

  async getInvoices(params?: QueryInvoicesParams): Promise<{
    items: PlatformInvoice[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const res = await superAdminApiClient.get('/api/superadmin/invoices', {
      params,
    });
    return res.data;
  },

  async getInvoiceById(id: string): Promise<PlatformInvoice> {
    const res = await superAdminApiClient.get<PlatformInvoice>(
      `/api/superadmin/invoices/${id}`,
    );
    return res.data;
  },

  async createInvoice(payload: {
    companyId: string;
    subscriptionId?: string;
    items: InvoiceItem[];
    subtotal: number;
    tax?: number;
    dueDate?: string;
    notes?: string;
  }): Promise<PlatformInvoice> {
    const res = await superAdminApiClient.post<PlatformInvoice>(
      '/api/superadmin/invoices',
      payload,
    );
    return res.data;
  },

  async markPaid(
    id: string,
    payload: {
      method: string;
      reference?: string;
      paidAt?: string;
      renewSubscription?: boolean;
    },
  ): Promise<PlatformInvoice & { subscriptionRenewed?: boolean }> {
    const res = await superAdminApiClient.post(
      `/api/superadmin/invoices/${id}/mark-paid`,
      payload,
    );
    return res.data;
  },

  async refund(
    id: string,
    payload: {
      amount: number;
      reason: string;
    },
  ): Promise<PlatformInvoice> {
    const res = await superAdminApiClient.post<PlatformInvoice>(
      `/api/superadmin/invoices/${id}/refund`,
      payload,
    );
    return res.data;
  },

  async sendEmail(id: string): Promise<{ success: boolean; isMock?: boolean; recipient: string }> {
    const res = await superAdminApiClient.post(
      `/api/superadmin/invoices/${id}/send-email`,
    );
    return res.data;
  },

  async sendInvoiceEmail(id: string): Promise<{ success: boolean; isMock?: boolean; recipient: string }> {
    return invoicesService.sendEmail(id);
  },

  async downloadPdf(id: string, invoiceNo: string): Promise<void> {
    const res = await superAdminApiClient.get(`/api/superadmin/invoices/${id}/pdf`, {
      responseType: 'blob',
    });
    const blob = new Blob([res.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoiceNo}.pdf`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  },
};

