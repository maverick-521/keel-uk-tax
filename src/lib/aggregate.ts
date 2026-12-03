import { emptyCategoryTotals } from './categories.ts'
import { inTaxYear, taxYearForDate } from './dates.ts'
import { allocateMileage, homeOfficeAnnualPence, totalMileagePence } from './mileage.ts'
import { toPence } from './money.ts'
import { estimateTax, type TaxResult } from './tax.ts'
import type { Books, CategoryId, TaxYearId } from './types.ts'
import { invoiceTotals } from './vat.ts'

export interface YearTotals {
  taxYear: TaxYearId
  basis: Books['basis']
  turnoverPence: number
  outputVatPence: number
  invoiceCount: number
  expensesByCategory: Record<CategoryId, number>
  disallowablePence: number
  mileagePence: number
  mileageMiles: number
  homeOfficePence: number
  allowableExpensesPence: number
}

export interface LedgerRow {
  id: string
  kind: 'expense' | 'mileage' | 'home-office'
  date: string
  taxYear: TaxYearId | null
  category: CategoryId
  supplier: string
  description: string
  amountPence: number
  allowable: boolean
}

function invoiceDateForBasis(invoice: Books['invoices'][number], basis: Books['basis']): string | null {
  if (basis === 'cash') {
    if (invoice.status !== 'paid') return null
    return invoice.paidDate || invoice.issueDate
  }
  if (invoice.status === 'draft') return null
  return invoice.issueDate
}

export function aggregateYear(books: Books, year: TaxYearId): YearTotals {
  let turnoverPence = 0
  let outputVatPence = 0
  let invoiceCount = 0
  for (const invoice of books.invoices) {
    const date = invoiceDateForBasis(invoice, books.basis)
    if (!date || !inTaxYear(date, year)) continue
    const money = invoiceTotals(invoice)
    turnoverPence += money.netPence
    outputVatPence += money.vatPence
    invoiceCount += 1
  }

  const expensesByCategory = emptyCategoryTotals()
  let disallowablePence = 0
  for (const expense of books.expenses) {
    if (!inTaxYear(expense.date, year)) continue
    const pence = toPence(expense.amountPounds)
    if (!expense.allowable) {
      disallowablePence += pence
      continue
    }
    expensesByCategory[expense.category] += pence
  }

  const trips = books.mileage.filter((trip) => inTaxYear(trip.date, year))
  const mileagePence = totalMileagePence(trips)
  const mileageMiles = trips.reduce((sum, trip) => sum + Math.max(0, trip.miles), 0)
  const homeOfficePence = books.homeOffice
    .filter((claim) => claim.taxYear === year)
    .reduce((sum, claim) => sum + homeOfficeAnnualPence(claim.hoursPerMonth, claim.months), 0)

  const categoryPence = Object.values(expensesByCategory).reduce((sum, value) => sum + value, 0)
  return {
    taxYear: year,
    basis: books.basis,
    turnoverPence,
    outputVatPence,
    invoiceCount,
    expensesByCategory,
    disallowablePence,
    mileagePence,
    mileageMiles,
    homeOfficePence,
    allowableExpensesPence: categoryPence + mileagePence + homeOfficePence,
  }
}

export function estimateFromBooks(books: Books, year: TaxYearId): { totals: YearTotals; result: TaxResult } {
  const totals = aggregateYear(books, year)
  const profile = books.yearProfiles[year]
  const result = estimateTax({
    taxYear: year,
    turnoverPence: profile.useManualFigures ? toPence(profile.manualTurnoverPounds) : totals.turnoverPence,
    allowableExpensesPence: profile.useManualFigures ? toPence(profile.manualExpensesPounds) : totals.allowableExpensesPence,
    otherIncomePence: toPence(profile.otherIncomePounds),
    taxPaidAtSourcePence: toPence(profile.taxPaidAtSourcePounds),
    loanAlreadyPaidPence: toPence(profile.loanAlreadyPaidPounds),
    useTradingAllowance: profile.useTradingAllowance,
    studentPlan: profile.studentPlan,
    postgraduate: profile.postgraduate,
  })
  return { totals, result }
}

export function ledgerRows(books: Books): LedgerRow[] {
  const expenses: LedgerRow[] = books.expenses.map((expense) => ({
    id: expense.id,
    kind: 'expense',
    date: expense.date,
    taxYear: taxYearForDate(expense.date),
    category: expense.category,
    supplier: expense.supplier,
    description: expense.description,
    amountPence: toPence(expense.amountPounds),
    allowable: expense.allowable,
  }))

  const mileage: LedgerRow[] = allocateMileage(books.mileage).map((trip) => ({
    id: trip.id,
    kind: 'mileage',
    date: trip.date,
    taxYear: taxYearForDate(trip.date),
    category: 'travel',
    supplier: trip.vehicle === 'car' ? 'Car or van' : trip.vehicle === 'motorcycle' ? 'Motorcycle' : 'Bicycle',
    description: [[trip.from, trip.to].filter(Boolean).join(' to '), `${trip.miles} miles`, trip.purpose]
      .filter(Boolean)
      .join(' · '),
    amountPence: trip.allowancePence,
    allowable: true,
  }))

  const home: LedgerRow[] = books.homeOffice.map((claim) => ({
    id: claim.id,
    kind: 'home-office',
    date: claim.taxYear === '2025/26' ? '2025-04-06' : '2026-04-06',
    taxYear: claim.taxYear,
    category: 'premises',
    supplier: 'HMRC flat rate',
    description: `${claim.hoursPerMonth} hours a month · ${claim.months} months${claim.notes ? ` · ${claim.notes}` : ''}`,
    amountPence: homeOfficeAnnualPence(claim.hoursPerMonth, claim.months),
    allowable: true,
  }))

  return [...expenses, ...mileage, ...home].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
}
