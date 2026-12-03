export type TaxYearId = '2025/26' | '2026/27'
export type Basis = 'cash' | 'accruals'
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue'
export type VatRateCode = 'standard' | 'reduced' | 'zero'
export type StudentPlan = 'none' | 'plan1' | 'plan2' | 'plan4' | 'plan5'
export type Vehicle = 'car' | 'motorcycle' | 'bicycle'
export type CategoryId =
  | 'office'
  | 'travel'
  | 'clothing'
  | 'staff'
  | 'goods'
  | 'legal'
  | 'marketing'
  | 'subscriptions'
  | 'premises'

export interface BusinessProfile {
  legalName: string
  tradingName: string
  addressLines: string[]
  email: string
  phone: string
  utr: string
  vatRegistered: boolean
  vatNumber: string
  defaultVatRate: VatRateCode
  bankName: string
  accountName: string
  sortCode: string
  accountNumber: string
  invoicePrefix: string
  paymentTermsDays: number
  invoiceFooter: string
}

export interface Client {
  id: string
  name: string
  email: string
  addressLines: string[]
}

export interface InvoiceLine {
  id: string
  description: string
  quantity: number
  unitPounds: number
  vatRate: VatRateCode
}

export interface Invoice {
  id: string
  seq: number
  number: string
  clientId: string
  clientName: string
  clientEmail: string
  clientAddress: string[]
  issueDate: string
  dueDate: string
  taxPoint: string
  status: InvoiceStatus
  paidDate: string
  lines: InvoiceLine[]
  notes: string
  paymentTerms: string
  vatRegistered: boolean
}

export interface Expense {
  id: string
  date: string
  category: CategoryId
  supplier: string
  description: string
  amountPounds: number
  vatPounds: number
  allowable: boolean
}

export interface MileageTrip {
  id: string
  date: string
  vehicle: Vehicle
  miles: number
  from: string
  to: string
  purpose: string
}

export interface HomeOfficeClaim {
  id: string
  taxYear: TaxYearId
  hoursPerMonth: number
  months: number
  notes: string
}

export interface YearProfile {
  otherIncomePounds: number
  taxPaidAtSourcePounds: number
  loanAlreadyPaidPounds: number
  useTradingAllowance: boolean
  useManualFigures: boolean
  manualTurnoverPounds: number
  manualExpensesPounds: number
  studentPlan: StudentPlan
  postgraduate: boolean
}

export interface Books {
  version: 1
  updatedAt: string
  profile: BusinessProfile
  activeTaxYear: TaxYearId
  basis: Basis
  invoiceSeq: number
  demoLoaded: boolean
  clients: Client[]
  invoices: Invoice[]
  expenses: Expense[]
  mileage: MileageTrip[]
  homeOffice: HomeOfficeClaim[]
  yearProfiles: Record<TaxYearId, YearProfile>
}
