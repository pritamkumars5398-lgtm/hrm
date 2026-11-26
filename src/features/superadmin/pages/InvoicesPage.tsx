import React, { useEffect, useState } from 'react';
import {
  FileText,
  Search,
  Filter,
  Plus,
  Download,
  Mail,
  CheckCircle2,
  DollarSign,
  AlertCircle,
  Clock,
  RotateCcw,
  Building2,
  ChevronRight,
  ExternalLink,
  Trash2,
  X,
} from 'lucide-react';
import {
  invoicesService,
  type PlatformInvoice,
  type InvoiceStatsResponse,
  type InvoiceItem,
} from '../services/invoicesService';
import { superAdminCompaniesService, type CompanyItem } from '../services/companiesService';
import { useToast } from '../components/shared/Toast';
import StatCard from '../components/shared/StatCard';
import StatusPill from '../components/shared/StatusPill';
import EmptyState from '../components/shared/EmptyState';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import { formatINR, formatDateIST } from '../utils/formatters';

export default function InvoicesPage() {
  const { addToast } = useToast();

  const [invoices, setInvoices] = useState<PlatformInvoice[]>([]);
  const [stats, setStats] = useState<InvoiceStatsResponse | null>(null);
  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [companyFilter, setCompanyFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isMarkPaidModalOpen, setIsMarkPaidModalOpen] = useState(false);
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<PlatformInvoice | null>(null);

  // Form State: Create Invoice
  const [createCompanyId, setCreateCompanyId] = useState('');
  const [createDueDate, setCreateDueDate] = useState('');
  const [createNotes, setCreateNotes] = useState('');
  const [createItems, setCreateItems] = useState<InvoiceItem[]>([
    { description: 'Keystone HRM SaaS Subscription — Gold Plan', quantity: 1, unitPrice: 4999, amount: 4999 },
  ]);
  const [isCreating, setIsCreating] = useState(false);

  // Form State: Mark Paid
  const [paidMethod, setPaidMethod] = useState('UPI');
  const [paidReference, setPaidReference] = useState('');
  const [paidRenewSub, setPaidRenewSub] = useState(true);
  const [isMarkingPaid, setIsMarkingPaid] = useState(false);

  // Form State: Refund
  const [refundAmount, setRefundAmount] = useState<number>(0);
  const [refundReason, setRefundReason] = useState('');
  const [isRefunding, setIsRefunding] = useState(false);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [statsRes, listRes, compRes] = await Promise.all([
        invoicesService.getStats(),
        invoicesService.getInvoices({
          status: statusFilter !== 'all' ? statusFilter : undefined,
          method: methodFilter !== 'all' ? methodFilter : undefined,
          companyId: companyFilter || undefined,
          search: searchQuery || undefined,
          limit: 100,
        }),
        superAdminCompaniesService.list({ limit: 100 }),
      ]);
      setStats(statsRes);
      setInvoices(listRes.items);
      setCompanies(compRes.companies || []);
    } catch (err: any) {
      addToast(err?.response?.data?.message || err.message || 'Failed to load invoices', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, methodFilter, companyFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  // Calculations for Create Modal
  const calculatedSubtotal = createItems.reduce((acc, cur) => acc + (cur.amount || 0), 0);
  const calculatedTax = Math.round(calculatedSubtotal * 0.18);
  const calculatedTotal = calculatedSubtotal + calculatedTax;

  const handleItemChange = (index: number, field: keyof InvoiceItem, value: any) => {
    setCreateItems((prev) => {
      const updated = [...prev];
      const item = { ...updated[index], [field]: value };
      if (field === 'quantity' || field === 'unitPrice') {
        const qty = field === 'quantity' ? Number(value) : item.quantity;
        const price = field === 'unitPrice' ? Number(value) : item.unitPrice;
        item.amount = Math.round(qty * price);
      }
      updated[index] = item;
      return updated;
    });
  };

  const handleAddItem = () => {
    setCreateItems((prev) => [
      ...prev,
      { description: 'Add-on Module Licensing', quantity: 1, unitPrice: 999, amount: 999 },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (createItems.length <= 1) return;
    setCreateItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createCompanyId) {
      addToast('Please select a customer company.', 'warning');
      return;
    }
    setIsCreating(true);
    try {
      await invoicesService.createInvoice({
        companyId: createCompanyId,
        items: createItems,
        subtotal: calculatedSubtotal,
        tax: calculatedTax,
        dueDate: createDueDate || undefined,
        notes: createNotes || undefined,
      });
      addToast('Tax invoice generated with unique sequential number', 'success');
      setIsCreateModalOpen(false);
      loadData();
    } catch (err: any) {
      addToast(err?.response?.data?.message || err.message || 'Failed to create invoice', 'error');
    } finally {
      setIsCreating(false);
    }
  };

  const handleConfirmMarkPaid = async () => {
    if (!activeInvoice) return;
    setIsMarkingPaid(true);
    try {
      const res = await invoicesService.markPaid(activeInvoice.id, {
        method: paidMethod,
        reference: paidReference.trim() || undefined,
        renewSubscription: paidRenewSub,
      });
      addToast(
        res.subscriptionRenewed
          ? 'Invoice marked as paid and subscription renewed for 1 billing cycle!'
          : 'Invoice marked as paid successfully',
        'success',
      );
      setIsMarkPaidModalOpen(false);
      setActiveInvoice(null);
      loadData();
    } catch (err: any) {
      addToast(err?.response?.data?.message || err.message || 'Payment update failed', 'error');
    } finally {
      setIsMarkingPaid(false);
    }
  };

  const handleConfirmRefund = async () => {
    if (!activeInvoice || !refundReason.trim()) {
      addToast('Refund reason is required.', 'warning');
      return;
    }
    setIsRefunding(true);
    try {
      await invoicesService.refund(activeInvoice.id, {
        amount: refundAmount || activeInvoice.amount,
        reason: refundReason.trim(),
      });
      addToast('Invoice successfully marked as refunded', 'success');
      setIsRefundModalOpen(false);
      setActiveInvoice(null);
      loadData();
    } catch (err: any) {
      addToast(err?.response?.data?.message || err.message || 'Refund failed', 'error');
    } finally {
      setIsRefunding(false);
    }
  };

  const handleSendEmail = async (inv: PlatformInvoice) => {
    try {
      addToast(`Sending invoice ${inv.invoiceNo} by email...`, 'info');
      const res = await invoicesService.sendInvoiceEmail(inv.id);
      addToast(
        res.isMock
          ? `Invoice email logged in mock mode to ${res.recipient}`
          : `Invoice successfully sent to ${res.recipient}`,
        'success',
      );
    } catch (err: any) {
      addToast(err?.response?.data?.message || err.message || 'Failed to send email', 'error');
    }
  };

  const handleDownloadPdf = async (inv: PlatformInvoice) => {
    try {
      addToast(`Generating PDF for ${inv.invoiceNo}...`, 'info');
      await invoicesService.downloadPdf(inv.id, inv.invoiceNo);
      addToast('Invoice PDF downloaded', 'success');
    } catch (err: any) {
      addToast(err?.response?.data?.message || err.message || 'Failed to download PDF', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B7770]">
            BILLING & FINANCIAL LEDGER
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14201C] mt-1">
            Payments & GST Invoices
          </h1>
          <p className="text-xs text-[#6B7770] mt-1">
            Generate compliant GST tax invoices, record subscription settlements, and manage company ledger.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setCreateCompanyId(companies[0]?.id || '');
            setIsCreateModalOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#52B183] to-[#3A8A55] shadow-sm hover:opacity-95 transition-all flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create Tax Invoice
        </button>
      </div>

      {/* KPI Stat Cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Collected This Month"
            value={formatINR(stats.collectedThisMonth)}
            icon={DollarSign}
            iconColor="text-[#3A8A55]"
            iconBg="bg-emerald-50 border-emerald-100"
            subtitle="Current calendar month settlements"
          />
          <StatCard
            label="Pending Invoices"
            value={formatINR(stats.pendingAmount)}
            icon={Clock}
            iconColor="text-amber-700"
            iconBg="bg-amber-50 border-amber-100"
            subtitle={`${stats.pendingCount} unpaid invoice${stats.pendingCount === 1 ? '' : 's'}`}
          />
          <StatCard
            label="Failed Transactions"
            value={stats.failedCount}
            icon={AlertCircle}
            iconColor="text-rose-700"
            iconBg="bg-rose-50 border-rose-100"
            subtitle="Require manual follow-up"
          />
          <StatCard
            label="Total Refunded"
            value={formatINR(stats.refundedAmount)}
            icon={RotateCcw}
            iconColor="text-gray-700"
            iconBg="bg-gray-100 border-gray-200"
            subtitle={`${stats.refundedCount} refund adjustments`}
          />
        </div>
      )}

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-2xl border border-[#E7EAE6] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7770]" />
          <input
            type="text"
            placeholder="Search invoice number, reference..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30 focus:border-[#3A8A55]"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] text-[#14201C] font-semibold outline-none cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] text-[#14201C] font-semibold outline-none cursor-pointer"
          >
            <option value="all">All Methods</option>
            <option value="UPI">UPI</option>
            <option value="CARD">Card</option>
            <option value="BANK_TRANSFER">Bank Transfer</option>
            <option value="CASH">Cash</option>
            <option value="RAZORPAY">Razorpay</option>
          </select>

          <select
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] text-[#14201C] font-semibold outline-none cursor-pointer max-w-[180px] truncate"
          >
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Invoices Data Table */}
      <div className="bg-white rounded-3xl border border-[#E7EAE6] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E7EAE6] bg-[#F8F9F7] text-[10px] font-bold uppercase tracking-wider text-[#6B7770]">
                <th className="py-3.5 px-4">Invoice #</th>
                <th className="py-3.5 px-4">Company</th>
                <th className="py-3.5 px-4">Issue Date</th>
                <th className="py-3.5 px-4">Subtotal</th>
                <th className="py-3.5 px-4">GST (18%)</th>
                <th className="py-3.5 px-4">Total Amount</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Method</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAE6] text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-[#6B7770]">
                    Loading invoices...
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-[#6B7770]">
                    No invoices found.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#0F2D2A]">
                      {inv.invoiceNo}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[#14201C]">
                      {inv.company.name}
                    </td>
                    <td className="py-3.5 px-4 text-[#6B7770]">{formatDateIST(inv.createdAt)}</td>
                    <td className="py-3.5 px-4 text-[#6B7770]">{formatINR(inv.subtotal)}</td>
                    <td className="py-3.5 px-4 text-[#6B7770]">{formatINR(inv.tax)}</td>
                    <td className="py-3.5 px-4 font-bold text-[#3A8A55]">
                      {formatINR(inv.amount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusPill status={inv.status} />
                    </td>
                    <td className="py-3.5 px-4 text-[#6B7770] font-mono uppercase text-[11px]">
                      {inv.method || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {inv.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveInvoice(inv);
                              setPaidMethod('UPI');
                              setPaidReference('');
                              setIsMarkPaidModalOpen(true);
                            }}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors cursor-pointer"
                          >
                            Mark Paid
                          </button>
                        )}

                        {inv.status === 'paid' && (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveInvoice(inv);
                              setRefundAmount(inv.amount);
                              setRefundReason('');
                              setIsRefundModalOpen(true);
                            }}
                            className="px-2 py-1 rounded-lg text-[11px] font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors cursor-pointer"
                          >
                            Refund
                          </button>
                        )}

                        <button
                          type="button"
                          title="Send Email"
                          onClick={() => handleSendEmail(inv)}
                          className="p-1.5 rounded-lg border border-[#E7EAE6] text-gray-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                        >
                          <Mail className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          title="Download PDF"
                          onClick={() => handleDownloadPdf(inv)}
                          className="p-1.5 rounded-lg border border-[#E7EAE6] text-gray-600 hover:text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── CREATE INVOICE MODAL ── */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-[#E7EAE6] space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-[#E7EAE6] pb-3">
              <div>
                <h3 className="font-display text-xl font-bold text-[#14201C]">
                  Generate GST Tax Invoice
                </h3>
                <p className="text-xs text-[#6B7770] mt-0.5">
                  Creates an official sequential invoice with automated 18% GST calculation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#14201C] mb-1">
                    Select Customer Company *
                  </label>
                  <select
                    required
                    value={createCompanyId}
                    onChange={(e) => setCreateCompanyId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#E7EAE6] text-xs font-semibold focus:ring-2 focus:ring-[#3A8A55]/30 focus:border-[#3A8A55] outline-none"
                  >
                    <option value="" disabled>
                      Choose Company...
                    </option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#14201C] mb-1">
                    Payment Due Date
                  </label>
                  <input
                    type="date"
                    value={createDueDate}
                    onChange={(e) => setCreateDueDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#E7EAE6] text-xs focus:ring-2 focus:ring-[#3A8A55]/30 focus:border-[#3A8A55] outline-none"
                  />
                </div>
              </div>

              {/* Items Section */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#14201C]">
                  <span>Line Items</span>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-[#3A8A55] hover:underline flex items-center gap-1 font-bold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Item
                  </button>
                </div>

                <div className="space-y-2">
                  {createItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] grid grid-cols-12 gap-2 items-center"
                    >
                      <div className="col-span-6">
                        <input
                          type="text"
                          required
                          placeholder="Item Description"
                          value={item.description}
                          onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                          className="w-full p-2 rounded-lg border border-[#E7EAE6] bg-white text-xs"
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="number"
                          min="1"
                          required
                          placeholder="Qty"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                          className="w-full p-2 rounded-lg border border-[#E7EAE6] bg-white text-xs text-center"
                        />
                      </div>
                      <div className="col-span-3">
                        <input
                          type="number"
                          min="0"
                          required
                          placeholder="Price (₹)"
                          value={item.unitPrice}
                          onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)}
                          className="w-full p-2 rounded-lg border border-[#E7EAE6] bg-white text-xs text-right"
                        />
                      </div>
                      <div className="col-span-1 text-right">
                        {createItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="p-1 text-gray-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total Calculation Card */}
              <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/60 space-y-1.5 text-xs">
                <div className="flex justify-between text-[#6B7770]">
                  <span>Subtotal:</span>
                  <span className="font-semibold text-[#14201C]">{formatINR(calculatedSubtotal)}</span>
                </div>
                <div className="flex justify-between text-[#6B7770]">
                  <span>GST (18% — 9% CGST + 9% SGST):</span>
                  <span className="font-semibold text-[#14201C]">{formatINR(calculatedTax)}</span>
                </div>
                <div className="border-t border-emerald-200 pt-1.5 flex justify-between text-sm font-bold text-[#0F2D2A]">
                  <span>Total Amount Due:</span>
                  <span className="text-[#3A8A55]">{formatINR(calculatedTotal)}</span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#E7EAE6] text-xs font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#52B183] to-[#3A8A55] hover:opacity-95 disabled:opacity-50"
                >
                  {isCreating ? 'Generating...' : 'Issue Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MARK PAID MODAL ── */}
      {isMarkPaidModalOpen && activeInvoice && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#E7EAE6] space-y-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[#14201C]">
                Record Settlement for {activeInvoice.invoiceNo}
              </h3>
              <p className="text-xs text-[#6B7770] mt-1">
                Settles total amount of <strong>{formatINR(activeInvoice.amount)}</strong> for {activeInvoice.company.name}.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#14201C] mb-1">Payment Method</label>
                <select
                  value={paidMethod}
                  onChange={(e) => setPaidMethod(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[#E7EAE6] font-semibold outline-none"
                >
                  <option value="UPI">UPI</option>
                  <option value="CARD">Debit / Credit Card</option>
                  <option value="BANK_TRANSFER">Bank Transfer (NEFT/RTGS)</option>
                  <option value="CASH">Cash</option>
                  <option value="RAZORPAY">Razorpay</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#14201C] mb-1">Transaction Reference / UTR</label>
                <input
                  type="text"
                  placeholder="e.g. UPI-99881122 or Bank Ref"
                  value={paidReference}
                  onChange={(e) => setPaidReference(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[#E7EAE6] outline-none"
                />
              </div>

              {/* Renew subscription option */}
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-emerald-900">
                  <input
                    type="checkbox"
                    checked={paidRenewSub}
                    onChange={(e) => setPaidRenewSub(e.target.checked)}
                    className="rounded text-[#52B183] focus:ring-[#52B183]"
                  />
                  <span>Renew company subscription for 1 billing cycle</span>
                </label>
                <p className="text-[11px] text-emerald-800 mt-1 pl-6">
                  Extends workspace validity and updates active MRR automatically.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsMarkPaidModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#E7EAE6] text-xs font-semibold hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isMarkingPaid}
                onClick={handleConfirmMarkPaid}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#3A8A55] hover:bg-[#327749] disabled:opacity-50"
              >
                {isMarkingPaid ? 'Updating...' : 'Confirm Payment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── REFUND MODAL ── */}
      {isRefundModalOpen && activeInvoice && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#E7EAE6] space-y-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[#14201C]">
                Refund Invoice {activeInvoice.invoiceNo}
              </h3>
              <p className="text-xs text-[#6B7770] mt-1">
                Records refund adjustment for {activeInvoice.company.name}.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#14201C] mb-1">Refund Amount (₹)</label>
                <input
                  type="number"
                  min="1"
                  max={activeInvoice.amount}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-[#E7EAE6] outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-[#14201C] mb-1">Reason for Refund *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. Plan downgrade adjustment, erroneous charge, service credit..."
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[#E7EAE6] outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsRefundModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#E7EAE6] text-xs font-semibold hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isRefunding || !refundReason.trim()}
                onClick={handleConfirmRefund}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50"
              >
                {isRefunding ? 'Processing...' : 'Confirm Refund'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

