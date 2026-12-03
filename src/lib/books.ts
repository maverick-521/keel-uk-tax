import { defaultActiveTaxYear } from './dates.ts'
import type { Books, BusinessProfile, TaxYearId, YearProfile } from './types.ts'

export function emptyProfile(): BusinessProfile {
  return {
    legalName: '',
    tradingName: '',
    addressLines: ['', '', ''],
    email: '',
    phone: '',
    utr: '',
    vatRegistered: false,
    vatNumber: '',
    defaultVatRate: 'standard',
    bankName: '',
    accountName: '',
    sortCode: '',
    accountNumber: '',
    invoicePrefix: 'INV',
    paymentTermsDays: 14,
    invoiceFooter: 'Thank you for the work.',
  }
}

export function emptyYearProfile(): YearProfile {
  return {
    otherIncomePounds: 0,
    taxPaidAtSourcePounds: 0,
    loanAlreadyPaidPounds: 0,
    useTradingAllowance: false,
    useManualFigures: false,
    manualTurnoverPounds: 0,
    manualExpensesPounds: 0,
    studentPlan: 'none',
    postgraduate: false,
  }
}

export function emptyBooks(today = new Date()): Books {
  return {
    version: 1,
    updatedAt: '',
    profile: emptyProfile(),
    activeTaxYear: defaultActiveTaxYear(today),
    basis: 'cash',
    invoiceSeq: 0,
    demoLoaded: false,
    clients: [],
    invoices: [],
    expenses: [],
    mileage: [],
    homeOffice: [],
    yearProfiles: {
      '2025/26': emptyYearProfile(),
      '2026/27': emptyYearProfile(),
    },
  }
}

export function isPristine(books: Books): boolean {
  return (
    !books.demoLoaded &&
    books.invoices.length === 0 &&
    books.expenses.length === 0 &&
    books.mileage.length === 0 &&
    books.homeOffice.length === 0
  )
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function yearProfile(value: unknown): YearProfile {
  const base = emptyYearProfile()
  const record = asRecord(value)
  if (!record) return base
  const plan = record.studentPlan
  const studentPlan =
    plan === 'plan1' || plan === 'plan2' || plan === 'plan4' || plan === 'plan5' || plan === 'none'
      ? plan
      : 'none'
  return {
    otherIncomePounds: numberOr(record.otherIncomePounds, 0),
    taxPaidAtSourcePounds: numberOr(record.taxPaidAtSourcePounds, 0),
    loanAlreadyPaidPounds: numberOr(record.loanAlreadyPaidPounds, 0),
    useTradingAllowance: Boolean(record.useTradingAllowance),
    useManualFigures: Boolean(record.useManualFigures),
    manualTurnoverPounds: numberOr(record.manualTurnoverPounds, 0),
    manualExpensesPounds: numberOr(record.manualExpensesPounds, 0),
    studentPlan,
    postgraduate: Boolean(record.postgraduate),
  }
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

export function normaliseBooks(raw: unknown): Books | null {
  const record = asRecord(raw)
  if (!record || record.version !== 1) return null
  const base = emptyBooks()
  const profiles = asRecord(record.yearProfiles)
  const active: TaxYearId = record.activeTaxYear === '2026/27' ? '2026/27' : '2025/26'
  const profileRecord = asRecord(record.profile)
  return {
    ...base,
    version: 1,
    updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : '',
    profile: { ...base.profile, ...(profileRecord ?? {}) } as Books['profile'],
    activeTaxYear: active,
    basis: record.basis === 'accruals' ? 'accruals' : 'cash',
    invoiceSeq: numberOr(record.invoiceSeq, 0),
    demoLoaded: Boolean(record.demoLoaded),
    clients: Array.isArray(record.clients) ? (record.clients as Books['clients']) : [],
    invoices: Array.isArray(record.invoices) ? (record.invoices as Books['invoices']) : [],
    expenses: Array.isArray(record.expenses) ? (record.expenses as Books['expenses']) : [],
    mileage: Array.isArray(record.mileage) ? (record.mileage as Books['mileage']) : [],
    homeOffice: Array.isArray(record.homeOffice) ? (record.homeOffice as Books['homeOffice']) : [],
    yearProfiles: {
      '2025/26': yearProfile(profiles?.['2025/26']),
      '2026/27': yearProfile(profiles?.['2026/27']),
    },
  }
}
