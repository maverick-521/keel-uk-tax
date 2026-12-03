import { describe, expect, it } from 'vitest'
import { aggregateYear } from './aggregate.ts'
import { emptyBooks, normaliseBooks } from './books.ts'
import { parseExpenseCsv } from './csv.ts'
import { createDemoBooks } from './demo.ts'
import { estimateFromBooks } from './aggregate.ts'
import { buildAccountantPackCsv, buildSa103Csv } from './sa103.ts'
import type { Books, Invoice } from './types.ts'

const categories = {
  office: 10_000,
  travel: 2_000,
  clothing: 0,
  staff: 0,
  goods: 0,
  legal: 0,
  marketing: 0,
  subscriptions: 5_000,
  premises: 0,
}

describe('SA103 CSV export', () => {
  const csv = buildSa103Csv({
    taxYear: '2025/26',
    basis: 'cash',
    turnoverPence: 500_000,
    expensesByCategory: categories,
    mileagePence: 4_500,
    homeOfficePence: 1_800,
    useTradingAllowance: false,
  })
  const lines = csv.split('\n')

  it('starts with the SA103 header and summary figures', () => {
    expect(lines[0]).toBe('record_type,tax_year,sa103_box,box_description,category,amount_gbp,notes')
    expect(csv).toContain('summary,2025/26,,,Turnover,5000.00,"Cash basis, net of VAT"')
    expect(csv).toContain('summary,2025/26,,,Allowable expenses,233.00,')
    expect(csv).toContain('summary,2025/26,,,Trading profit,4767.00,')
  })

  it('rolls shared boxes together and adds mileage and home office', () => {
    const box23 = lines.find((line) => line.startsWith('box,2025/26,23,'))
    const box20 = lines.find((line) => line.startsWith('box,2025/26,20,'))
    const box21 = lines.find((line) => line.startsWith('box,2025/26,21,'))
    expect(box23).toContain(',150.00,')
    expect(box20).toContain(',65.00,')
    expect(box20).toContain('"Travel expenses, plus HMRC mileage allowance"')
    expect(box21).toContain(',18.00,')
    expect(box21).toContain('"Simplified expenses, ""use of home"""')
  })

  it('quotes commas and quotes', () => {
    expect(csv).toContain('"Cash basis, net of VAT"')
    expect(csv).toContain('"Simplified expenses, ""use of home"""')
  })

  it('uses the trading allowance instead of expenses when asked', () => {
    const allowed = buildSa103Csv({
      taxYear: '2026/27',
      basis: 'accruals',
      turnoverPence: 250_000,
      expensesByCategory: categories,
      mileagePence: 0,
      homeOfficePence: 0,
      useTradingAllowance: true,
    })
    expect(allowed).toContain('summary,2026/27,,,Trading allowance,1000.00,Claimed instead of expenses')
    expect(allowed).toContain('summary,2026/27,,,Trading profit,1500.00,Turnover less the trading allowance')
    expect(allowed).not.toContain('2025/26')
  })
})

function bareInvoice(partial: Pick<Invoice, 'id' | 'status' | 'issueDate' | 'paidDate'> & { unit: number }): Invoice {
  return {
    id: partial.id,
    seq: 1,
    number: partial.id,
    clientId: '',
    clientName: 'Client',
    clientEmail: '',
    clientAddress: [],
    issueDate: partial.issueDate,
    dueDate: partial.issueDate,
    taxPoint: partial.issueDate,
    status: partial.status,
    paidDate: partial.paidDate,
    lines: [{ id: `${partial.id}-line`, description: 'Work', quantity: 1, unitPounds: partial.unit, vatRate: 'standard' }],
    notes: '',
    paymentTerms: 'Due within 14 days',
    vatRegistered: false,
  }
}

describe('books feeding the export', () => {
  it('counts cash and accruals on different dates', () => {
    const books: Books = {
      ...emptyBooks(new Date('2026-12-03T00:00:00Z')),
      basis: 'cash',
      invoices: [
        bareInvoice({ id: 'paid-in-year', status: 'paid', issueDate: '2025-05-01', paidDate: '2025-05-20', unit: 100 }),
        bareInvoice({ id: 'sent', status: 'sent', issueDate: '2025-06-01', paidDate: '', unit: 50 }),
        bareInvoice({ id: 'draft', status: 'draft', issueDate: '2025-07-01', paidDate: '', unit: 80 }),
        bareInvoice({ id: 'paid-next', status: 'paid', issueDate: '2026-03-01', paidDate: '2026-04-10', unit: 70 }),
      ],
    }
    expect(aggregateYear(books, '2025/26').turnoverPence).toBe(10_000)
    books.basis = 'accruals'
    expect(aggregateYear(books, '2025/26').turnoverPence).toBe(10_000 + 5_000 + 7_000)
    books.basis = 'cash'
    expect(aggregateYear(books, '2026/27').turnoverPence).toBe(7_000)
  })

  it('puts the Northline demo on a higher-rate bill with payments on account', () => {
    const books = createDemoBooks()
    const { totals, result } = estimateFromBooks(books, '2025/26')
    expect(totals.turnoverPence).toBe(6_240_000)
    expect(totals.expensesByCategory.office + totals.expensesByCategory.subscriptions).toBeGreaterThan(0)
    const allowableExpenses = Object.values(totals.expensesByCategory).reduce((sum, value) => sum + value, 0)
    expect(allowableExpenses).toBe(840_000)
    expect(totals.disallowablePence).toBe(6_400)
    expect(totals.mileageMiles).toBe(312)
    expect(totals.mileagePence).toBe(14_040)
    expect(totals.homeOfficePence).toBe(21_600)
    expect(result.higherSlicePounds).toBeGreaterThan(0)
    expect(result.studentLoanPence).toBeGreaterThan(0)
    expect(result.paymentsOnAccount).toBe(true)
    expect(result.monthlySetAsidePence).toBeGreaterThan(0)

    const pack = buildAccountantPackCsv(books)
    expect(pack).toContain('INV-2025-002')
    expect(pack).toContain('Harbour & Co')
    expect(pack).toContain('Moss & Co')
    expect(normaliseBooks(JSON.parse(JSON.stringify(books)))?.demoLoaded).toBe(true)
  })
})

describe('expense CSV import', () => {
  it('reads UK dates and skips bad rows', () => {
    const text = [
      'date,category,supplier,description,amount,vat,allowable',
      '06/05/2025,Office/admin,Ryman,"Paper, ink",24.50,4.08,yes',
      '32/13/2025,Travel,X,Bad,10,0,yes',
      '2026-04-08,not-a-category,Y,Nope,5,0,yes',
    ].join('\n')
    const parsed = parseExpenseCsv(text)
    expect(parsed.rows).toHaveLength(1)
    expect(parsed.rows[0]).toMatchObject({
      date: '2025-05-06',
      category: 'office',
      supplier: 'Ryman',
      description: 'Paper, ink',
      amountPounds: 24.5,
      vatPounds: 4.08,
      allowable: true,
    })
    expect(parsed.errors).toHaveLength(2)
  })
})
