import type { Invoice, InvoiceStatus } from './types.ts'
import { todayIso } from './dates.ts'

export function displayStatus(invoice: Pick<Invoice, 'status' | 'dueDate'>, today = todayIso()): InvoiceStatus {
  if (invoice.status === 'paid' || invoice.status === 'draft') return invoice.status
  if (invoice.status === 'overdue') return 'overdue'
  if (invoice.dueDate && invoice.dueDate < today) return 'overdue'
  return 'sent'
}

export const STATUS_LABEL: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  paid: 'Paid',
  overdue: 'Overdue',
}

export function paymentTermsLabel(days: number): string {
  if (days <= 0) return 'Due on receipt'
  if (days === 1) return 'Due within 1 day'
  return `Due within ${days} days`
}

export function formatInvoiceNumber(prefix: string, seq: number, issueDate: string): string {
  const safe = (prefix || 'INV').replace(/[^A-Za-z0-9-]/g, '').toUpperCase() || 'INV'
  const year = /^\d{4}/.test(issueDate) ? issueDate.slice(0, 4) : '0000'
  return `${safe}-${year}-${String(Math.max(1, seq)).padStart(3, '0')}`
}
