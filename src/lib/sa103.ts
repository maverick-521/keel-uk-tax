import { estimateFromBooks } from './aggregate.ts'
import { CATEGORIES, SA103_BOXES, categoryById } from './categories.ts'
import { TAX_YEARS } from './dates.ts'
import { toCsv } from './csv.ts'
import { formatAmount, toPence } from './money.ts'
import { homeOfficeAnnualPence } from './mileage.ts'
import { displayStatus } from './status.ts'
import type { Books, CategoryId, TaxYearId } from './types.ts'
import { invoiceTotals } from './vat.ts'

export interface Sa103Input {
  taxYear: TaxYearId
  basis: Books['basis']
  turnoverPence: number
  expensesByCategory: Record<CategoryId, number>
  mileagePence: number
  homeOfficePence: number
  useTradingAllowance: boolean
}

export function buildSa103Csv(input: Sa103Input): string {
  const categoryTotal = CATEGORIES.reduce((sum, category) => sum + (input.expensesByCategory[category.id] ?? 0), 0)
  const allowable = categoryTotal + input.mileagePence + input.homeOfficePence
  const tradingAllowance = input.useTradingAllowance ? Math.min(100_000, Math.max(0, input.turnoverPence)) : 0
  const profit = input.useTradingAllowance
    ? Math.max(0, input.turnoverPence - tradingAllowance)
    : Math.max(0, input.turnoverPence - allowable)

  const rows: (string | number)[][] = [
    ['record_type', 'tax_year', 'sa103_box', 'box_description', 'category', 'amount_gbp', 'notes'],
    [
      'summary',
      input.taxYear,
      '',
      '',
      'Turnover',
      formatAmount(input.turnoverPence),
      input.basis === 'cash' ? 'Cash basis, net of VAT' : 'Accruals basis, net of VAT',
    ],
    [
      'summary',
      input.taxYear,
      '',
      '',
      'Allowable expenses',
      formatAmount(allowable),
      'Category claims, mileage allowance and simplified home office',
    ],
  ]

  if (input.useTradingAllowance) {
    rows.push([
      'summary',
      input.taxYear,
      '',
      '',
      'Trading allowance',
      formatAmount(tradingAllowance),
      'Claimed instead of expenses',
    ])
  }

  rows.push([
    'summary',
    input.taxYear,
    '',
    '',
    'Trading profit',
    formatAmount(profit),
    input.useTradingAllowance ? 'Turnover less the trading allowance' : 'Turnover less allowable expenses',
  ])

  for (const category of CATEGORIES) {
    const amount = input.expensesByCategory[category.id] ?? 0
    rows.push([
      'category',
      input.taxYear,
      category.sa103Box,
      SA103_BOXES[category.sa103Box] ?? '',
      category.label,
      formatAmount(amount),
      input.useTradingAllowance ? 'Not deducted: trading allowance claimed instead' : '',
    ])
  }

  const boxes = new Map<string, { pence: number; parts: string[] }>()
  const addBox = (box: string, pence: number, part: string) => {
    const current = boxes.get(box) ?? { pence: 0, parts: [] }
    current.pence += pence
    if (pence !== 0) current.parts.push(part)
    boxes.set(box, current)
  }
  for (const category of CATEGORIES) {
    addBox(category.sa103Box, input.expensesByCategory[category.id] ?? 0, category.label)
  }
  addBox('20', input.mileagePence, 'Mileage allowance')
  addBox('21', input.homeOfficePence, 'Simplified home office')

  const boxOrder = ['17', '19', '20', '21', '23', '24', '28', '30']
  for (const box of boxOrder) {
    const entry = boxes.get(box) ?? { pence: 0, parts: [] }
    let notes = entry.parts.join(' + ')
    if (box === '20' && input.mileagePence > 0) notes = 'Travel expenses, plus HMRC mileage allowance'
    if (box === '21' && input.homeOfficePence > 0) notes = 'Simplified expenses, "use of home"'
    rows.push(['box', input.taxYear, box, SA103_BOXES[box] ?? '', notes ? entry.parts.join(' + ') : '', formatAmount(entry.pence), notes])
  }

  return toCsv(rows)
}

export function buildSa103ForBooks(books: Books, year: TaxYearId): string {
  const { totals, result } = estimateFromBooks(books, year)
  const profile = books.yearProfiles[year]
  const csv = buildSa103Csv({
    taxYear: year,
    basis: books.basis,
    turnoverPence: profile.useManualFigures ? toPence(profile.manualTurnoverPounds) : totals.turnoverPence,
    expensesByCategory: profile.useManualFigures ? emptyManualCategories(profile.manualExpensesPounds) : totals.expensesByCategory,
    mileagePence: profile.useManualFigures ? 0 : totals.mileagePence,
    homeOfficePence: profile.useManualFigures ? 0 : totals.homeOfficePence,
    useTradingAllowance: profile.useTradingAllowance,
  })
  const estimateRows = toCsv([
    [],
    ['record_type', 'tax_year', 'sa103_box', 'box_description', 'category', 'amount_gbp', 'notes'],
    ['estimate', year, '', '', 'Income Tax', formatAmount(result.incomeTaxRoundedPounds * 100), 'HMRC pound rounding, England Wales and Northern Ireland'],
    ['estimate', year, '', '', 'Class 4 National Insurance', formatAmount(result.class4RoundedPounds * 100), '6 percent then 2 percent'],
    ['estimate', year, '', '', 'Student and postgraduate loan', formatAmount(result.loanBalancePence), ''],
    ['estimate', year, '', '', 'Estimated bill', formatAmount(result.estimatedBillPence), ''],
  ])
  return `${csv}\n${estimateRows}`
}

function emptyManualCategories(totalPounds: number): Record<CategoryId, number> {
  const totals = Object.fromEntries(CATEGORIES.map((category) => [category.id, 0])) as Record<CategoryId, number>
  totals.office = toPence(totalPounds)
  return totals
}

export function buildAccountantPackCsv(books: Books): string {
  const rows: (string | number)[][] = [
    [
      'record_type',
      'tax_year',
      'date',
      'reference',
      'party',
      'category',
      'description',
      'net_gbp',
      'vat_gbp',
      'claim_or_gross_gbp',
      'status',
      'allowable',
      'notes',
    ],
    [
      'business',
      '',
      '',
      books.profile.utr,
      books.profile.tradingName || books.profile.legalName,
      '',
      books.profile.legalName,
      '',
      '',
      '',
      '',
      '',
      `Basis ${books.basis}`,
    ],
  ]

  for (const invoice of books.invoices) {
    const money = invoiceTotals(invoice)
    const year = books.basis === 'cash' ? invoice.paidDate || invoice.issueDate : invoice.issueDate
    rows.push([
      'invoice',
      year.slice(0, 4),
      books.basis === 'cash' ? invoice.paidDate || invoice.issueDate : invoice.issueDate,
      invoice.number,
      invoice.clientName,
      '',
      invoice.lines.map((line) => line.description).filter(Boolean).join('; '),
      formatAmount(money.netPence),
      formatAmount(money.vatPence),
      formatAmount(money.grossPence),
      displayStatus(invoice),
      '',
      invoice.notes,
    ])
  }

  for (const expense of books.expenses) {
    rows.push([
      'expense',
      taxYearLabel(expense.date),
      expense.date,
      '',
      expense.supplier,
      categoryById(expense.category).label,
      expense.description,
      '',
      formatAmount(toPence(expense.vatPounds)),
      formatAmount(toPence(expense.amountPounds)),
      '',
      expense.allowable ? 'yes' : 'no',
      '',
    ])
  }

  for (const trip of books.mileage) {
    rows.push([
      'mileage',
      taxYearLabel(trip.date),
      trip.date,
      '',
      trip.vehicle,
      'Travel',
      `${trip.from} to ${trip.to}`.trim(),
      '',
      '',
      trip.miles.toString(),
      '',
      'yes',
      trip.purpose,
    ])
  }

  for (const claim of books.homeOffice) {
    rows.push([
      'home_office',
      claim.taxYear,
      TAX_YEARS[claim.taxYear].start,
      '',
      'HMRC flat rate',
      'Premises',
      claim.notes,
      '',
      '',
      formatAmount(homeOfficeAnnualPence(claim.hoursPerMonth, claim.months)),
      '',
      'yes',
      `${claim.hoursPerMonth} hours/month for ${claim.months} months`,
    ])
  }

  for (const year of ['2025/26', '2026/27'] as const) {
    const { totals, result } = estimateFromBooks(books, year)
    rows.push([
      'tax_summary',
      year,
      TAX_YEARS[year].deadline,
      '',
      '',
      '',
      'Turnover',
      formatAmount(totals.turnoverPence),
      '',
      '',
      '',
      '',
      books.basis,
    ])
    rows.push([
      'tax_summary',
      year,
      '',
      '',
      '',
      '',
      'Allowable expenses',
      formatAmount(totals.allowableExpensesPence),
      '',
      '',
      '',
      '',
      '',
    ])
    rows.push([
      'tax_summary',
      year,
      '',
      '',
      '',
      '',
      'Estimated bill',
      formatAmount(result.estimatedBillPence),
      '',
      '',
      '',
      '',
      result.paymentsOnAccount ? 'Payments on account likely' : 'Payments on account not indicated',
    ])
  }

  return toCsv(rows)
}

function taxYearLabel(iso: string): string {
  if (iso >= '2025-04-06' && iso <= '2026-04-05') return '2025/26'
  if (iso >= '2026-04-06' && iso <= '2027-04-05') return '2026/27'
  return ''
}
