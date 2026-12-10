/**
 * Standard formatters for Keystone SuperAdmin Console
 * Strictly follows design specifications:
 * - Indian currency with lakh grouping (₹31,20,000)
 * - Dates: 23 Nov 2026 (IST)
 * - "x days left" for expiries
 */

export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return '₹0';
  }
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

export function formatDateIST(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return '—';
  try {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    });
  } catch {
    return '—';
  }
}

export function formatDateTimeIST(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return '—';
  try {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    });
  } catch {
    return '—';
  }
}

export function getDaysLeftBadge(days: number): { text: string; variant: 'green' | 'amber' | 'rose' | 'grey' } {
  if (days < 0) {
    return { text: `Expired ${Math.abs(days)}d ago`, variant: 'rose' };
  }
  if (days === 0) {
    return { text: 'Expires today', variant: 'rose' };
  }
  if (days <= 7) {
    return { text: `${days} days left`, variant: 'rose' };
  }
  if (days <= 15) {
    return { text: `${days} days left`, variant: 'amber' };
  }
  return { text: `${days} days left`, variant: 'green' };
}

