import { jsPDF } from 'jspdf'
import type { InvoiceView } from './invoiceView.ts'

const PINE: [number, number, number] = [27, 77, 62]
const INK: [number, number, number] = [27, 25, 20]
const MUTED: [number, number, number] = [94, 88, 78]
const LINE: [number, number, number] = [224, 214, 198]
const PAPER: [number, number, number] = [251, 248, 243]

export function invoicePdfBlob(view: InvoiceView): Blob {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  doc.setProperties({
    title: `${view.number} ${view.toName}`,
    subject: 'Invoice',
    creator: 'Keel',
  })

  const left = 16
  const right = 194
  let y = 18

  doc.setFillColor(...PINE)
  doc.rect(0, 0, 210, 8, 'F')

  doc.setTextColor(...PINE)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(22)
  doc.text(view.tradingName, left, y + 8)
  doc.setFontSize(11)
  doc.setTextColor(...MUTED)
  doc.text(view.legalName && view.legalName !== view.tradingName ? 'Sole trader' : 'Invoice', left, y + 14)

  doc.setFontSize(16)
  doc.setTextColor(...INK)
  doc.text('INVOICE', right, y + 8, { align: 'right' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.setTextColor(...PINE)
  doc.text(view.number, right, y + 14, { align: 'right' })
  doc.setTextColor(...MUTED)
  doc.setFontSize(9)
  doc.text(view.status, right, y + 19, { align: 'right' })

  y = 46
  doc.setDrawColor(...LINE)
  doc.setLineWidth(0.3)
  doc.line(left, y, right, y)

  y = 54
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(...MUTED)
  doc.text('FROM', left, y)
  doc.text('BILL TO', 110, y)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(...INK)
  const from = doc.splitTextToSize([view.tradingName, ...view.fromLines].join('\n'), 80)
  const to = doc.splitTextToSize([view.toName, view.toEmail, ...view.toLines].filter(Boolean).join('\n'), 80)
  doc.text(from, left, y + 6)
  doc.text(to, 110, y + 6)

  y = Math.max(78, y + 8 + Math.max(from.length, to.length) * 4.6)

  const meta = [
    ['Invoice date', view.issue],
    ['Tax point', view.taxPoint],
    ['Due date', view.due],
    ['Terms', view.paymentTerms || '—'],
  ]
  doc.setFillColor(...PAPER)
  doc.setDrawColor(...LINE)
  doc.roundedRect(left, y, right - left, 16, 1.5, 1.5, 'FD')
  meta.forEach((entry, index) => {
    const x = left + 4 + index * 44
    doc.setFontSize(7)
    doc.setTextColor(...MUTED)
    doc.text(entry[0].toUpperCase(), x, y + 6)
    doc.setFontSize(9)
    doc.setTextColor(...INK)
    doc.text(entry[1], x, y + 11)
  })

  y += 24
  const columns = view.showVat
    ? [
        { label: 'Description', x: left + 2, width: 78, align: 'left' as const },
        { label: 'Qty', x: 102, width: 14, align: 'right' as const },
        { label: 'Unit', x: 122, width: 22, align: 'right' as const },
        { label: 'VAT', x: 146, width: 16, align: 'right' as const },
        { label: 'Amount', x: right - 2, width: 24, align: 'right' as const },
      ]
    : [
        { label: 'Description', x: left + 2, width: 100, align: 'left' as const },
        { label: 'Qty', x: 130, width: 16, align: 'right' as const },
        { label: 'Unit', x: 158, width: 24, align: 'right' as const },
        { label: 'Amount', x: right - 2, width: 28, align: 'right' as const },
      ]

  doc.setFillColor(...PINE)
  doc.rect(left, y, right - left, 8, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  for (const column of columns) {
    doc.text(column.label.toUpperCase(), column.align === 'right' ? column.x : column.x, y + 5.3, {
      align: column.align,
    })
  }

  y += 8
  doc.setFont('helvetica', 'normal')
  view.rows.forEach((row, index) => {
    const description = doc.splitTextToSize(row.description, columns[0].width)
    const height = Math.max(8, description.length * 4.2 + 3)
    if (y + height > 250) {
      doc.addPage()
      y = 20
    }
    if (index % 2 === 0) {
      doc.setFillColor(248, 245, 239)
      doc.rect(left, y, right - left, height, 'F')
    }
    doc.setTextColor(...INK)
    doc.setFontSize(9)
    doc.text(description, left + 2, y + 5)
    const values = view.showVat
      ? [row.qty, row.unit, row.vatRate, row.amount]
      : [row.qty, row.unit, row.amount]
    values.forEach((value, valueIndex) => {
      const column = columns[valueIndex + 1]
      doc.text(value, column.x, y + 5, { align: 'right' })
    })
    y += height
  })

  y += 4
  const totals: [string, string][] = view.showVat
    ? [
        ['Net', view.net],
        ['VAT', view.vat],
        ['Total due', view.gross],
      ]
    : [['Total due', view.gross]]
  totals.forEach((entry, index) => {
    const strong = index === totals.length - 1
    doc.setFont('helvetica', strong ? 'bold' : 'normal')
    doc.setFontSize(strong ? 12 : 10)
    doc.setTextColor(...(strong ? PINE : MUTED))
    doc.text(entry[0], 140, y)
    doc.setTextColor(...INK)
    doc.text(entry[1], right, y, { align: 'right' })
    y += strong ? 8 : 6
  })

  y += 6
  if (y < 230) y = 230
  doc.setDrawColor(...LINE)
  doc.line(left, y, right, y)
  y += 8
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(...MUTED)
  doc.text('HOW TO PAY', left, y)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(...INK)
  const bank = [
    view.accountName,
    view.bankName,
    view.sortCode ? `Sort code ${view.sortCode}` : '',
    view.accountNumber ? `Account ${view.accountNumber}` : '',
    'Please quote the invoice number.',
  ].filter(Boolean)
  doc.text(bank, left, y + 6)

  const metaLines = [view.utr ? `UTR ${view.utr}` : '', view.vatNumber ? `VAT ${view.vatNumber}` : '', view.footer, view.sample ? 'Sample invoice. Not a request for payment.' : '']
    .filter(Boolean)
    .join('\n')
  doc.setFontSize(8)
  doc.setTextColor(...MUTED)
  doc.text(doc.splitTextToSize(metaLines, 80), 110, y + 6)

  return doc.output('blob')
}

export function downloadInvoicePdf(view: InvoiceView): void {
  const blob = invoicePdfBlob(view)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${view.number || 'invoice'}.pdf`
  link.click()
  URL.revokeObjectURL(url)
}
