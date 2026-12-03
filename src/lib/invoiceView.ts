import { formatUkDate } from './dates.ts'
import { formatAccountNumber, formatGbp, formatSortCode } from './money.ts'
import { STATUS_LABEL, displayStatus } from './status.ts'
import type { BusinessProfile, Invoice } from './types.ts'
import { VAT_LABEL, lineTotals, invoiceTotals } from './vat.ts'

export interface InvoiceRowView {
  description: string
  qty: string
  unit: string
  vatRate: string
  net: string
  vat: string
  amount: string
}

export interface InvoiceView {
  tradingName: string
  legalName: string
  fromLines: string[]
  toName: string
  toEmail: string
  toLines: string[]
  number: string
  status: string
  issue: string
  due: string
  taxPoint: string
  rows: InvoiceRowView[]
  net: string
  vat: string
  gross: string
  showVat: boolean
  paymentTerms: string
  notes: string
  bankName: string
  accountName: string
  sortCode: string
  accountNumber: string
  utr: string
  vatNumber: string
  footer: string
  sample: boolean
}

function clean(lines: string[]): string[] {
  return lines.map((line) => line.trim()).filter(Boolean)
}

export function formatQty(value: number): string {
  if (!Number.isFinite(value)) return '0'
  const rounded = Math.round(value * 1000) / 1000
  return String(rounded)
}

export function presentInvoice(invoice: Invoice, profile: BusinessProfile, sample = false): InvoiceView {
  const totals = invoiceTotals(invoice)
  const rows = invoice.lines.map((line) => {
    const money = lineTotals(line.quantity, line.unitPounds, invoice.vatRegistered ? line.vatRate : null)
    return {
      description: line.description || '—',
      qty: formatQty(line.quantity),
      unit: formatGbp(Math.round(line.unitPounds * 100)),
      vatRate: invoice.vatRegistered ? VAT_LABEL[line.vatRate] : '—',
      net: formatGbp(money.netPence),
      vat: formatGbp(money.vatPence),
      amount: formatGbp(money.grossPence),
    }
  })
  const tradingName = profile.tradingName || profile.legalName || 'Invoice'
  return {
    tradingName,
    legalName: profile.legalName,
    fromLines: clean([
      profile.legalName && profile.tradingName && profile.legalName !== profile.tradingName ? profile.legalName : '',
      ...profile.addressLines,
      profile.email,
      profile.phone,
    ]),
    toName: invoice.clientName || 'Client',
    toEmail: invoice.clientEmail,
    toLines: clean(invoice.clientAddress),
    number: invoice.number,
    status: STATUS_LABEL[displayStatus(invoice)],
    issue: formatUkDate(invoice.issueDate),
    due: formatUkDate(invoice.dueDate),
    taxPoint: formatUkDate(invoice.taxPoint || invoice.issueDate),
    rows,
    net: formatGbp(totals.netPence),
    vat: formatGbp(totals.vatPence),
    gross: formatGbp(totals.grossPence),
    showVat: invoice.vatRegistered,
    paymentTerms: invoice.paymentTerms,
    notes: invoice.notes,
    bankName: profile.bankName,
    accountName: profile.accountName || profile.legalName,
    sortCode: formatSortCode(profile.sortCode),
    accountNumber: formatAccountNumber(profile.accountNumber),
    utr: profile.utr,
    vatNumber: invoice.vatRegistered ? profile.vatNumber : '',
    footer: profile.invoiceFooter,
    sample,
  }
}
