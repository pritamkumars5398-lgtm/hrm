/** Shared status words and colours for the compliance tabs. */

const LABELS: Record<string, string> = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In progress',
  COMPLIANT: 'Met',
  EXPIRING_SOON: 'Expiring soon',
  EXPIRED: 'Expired',
  NON_COMPLIANT: 'Not met',
  WAIVED: 'Waived',
  UNDER_REVIEW: 'Under review',
  OVERDUE: 'Overdue',
  OPEN: 'Open',
  INVESTIGATING: 'Investigating',
  ACTION_REQUIRED: 'Action needed',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  PENDING_REVIEW: 'Waiting for review',
  COMPLETED: 'Done',
  BLOCKED: 'Blocked',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
}

export function statusLabel(status: string): string {
  return LABELS[status] ?? status
}

export function statusTone(status: string): string {
  if (['COMPLIANT', 'WAIVED', 'RESOLVED', 'CLOSED', 'COMPLETED'].includes(status)) {
    return 'bg-emerald-100 text-emerald-800'
  }
  if (['PENDING', 'IN_PROGRESS', 'UNDER_REVIEW', 'EXPIRING_SOON', 'PENDING_REVIEW', 'INVESTIGATING', 'OPEN'].includes(status)) {
    return 'bg-amber-100 text-amber-800'
  }
  if (['CANCELLED'].includes(status)) return 'bg-slate-100 text-slate-700'
  return 'bg-rose-100 text-rose-800'
}
