import { applyBps, roundHmrcPounds, wholePounds } from './money.ts'
import type { StudentPlan, TaxYearId } from './types.ts'

/**
 * England, Wales and Northern Ireland rates.
 * Income Tax and Class 4: GOV.UK "Income Tax rates and allowances" and
 * "Rates and allowances: National Insurance contributions" for 2025/26 and 2026/27.
 * Student loans: GOV.UK employer rates and thresholds for each year.
 * Plan 5 stays at £25,000. Payroll collection started on 6 April 2026.
 * Personal allowance tapers by £1 for every £2 of income above £100,000.
 * This estimate ignores Gift Aid, pension contributions, Marriage Allowance,
 * savings and dividend bands, and Scottish Income Tax.
 */

export interface PlanRate {
  threshold: number
  rate: number
}

export interface TaxYearRates {
  id: TaxYearId
  label: string
  personalAllowance: number
  taperFrom: number
  basicBand: number
  additionalFrom: number
  class4Lower: number
  class4Upper: number
  plans: Record<Exclude<StudentPlan, 'none'>, PlanRate>
  postgraduateThreshold: number
  tradingAllowance: number
}

const SHARED = {
  personalAllowance: 12_570,
  taperFrom: 100_000,
  basicBand: 37_700,
  additionalFrom: 125_140,
  class4Lower: 12_570,
  class4Upper: 50_270,
  postgraduateThreshold: 21_000,
  tradingAllowance: 1_000,
}

export const TAX_YEAR_RATES: Record<TaxYearId, TaxYearRates> = {
  '2025/26': {
    ...SHARED,
    id: '2025/26',
    label: '2025 to 2026',
    plans: {
      plan1: { threshold: 26_065, rate: 0.09 },
      plan2: { threshold: 28_470, rate: 0.09 },
      plan4: { threshold: 32_745, rate: 0.09 },
      plan5: { threshold: 25_000, rate: 0.09 },
    },
  },
  '2026/27': {
    ...SHARED,
    id: '2026/27',
    label: '2026 to 2027',
    plans: {
      plan1: { threshold: 26_900, rate: 0.09 },
      plan2: { threshold: 29_385, rate: 0.09 },
      plan4: { threshold: 33_795, rate: 0.09 },
      plan5: { threshold: 25_000, rate: 0.09 },
    },
  },
}

export const STUDENT_PLANS: { id: StudentPlan; label: string }[] = [
  { id: 'none', label: 'No student loan' },
  { id: 'plan1', label: 'Plan 1' },
  { id: 'plan2', label: 'Plan 2' },
  { id: 'plan4', label: 'Plan 4 (Scottish student loan)' },
  { id: 'plan5', label: 'Plan 5' },
]

const BASIC_BPS = 2000
const HIGHER_BPS = 4000
const ADDITIONAL_BPS = 4500
const CLASS4_MAIN_BPS = 600
const CLASS4_UPPER_BPS = 200
const LOAN_BPS = 900
const PG_BPS = 600

export interface TaxInput {
  taxYear: TaxYearId
  turnoverPence: number
  allowableExpensesPence: number
  otherIncomePence: number
  taxPaidAtSourcePence: number
  loanAlreadyPaidPence: number
  useTradingAllowance: boolean
  studentPlan: StudentPlan
  postgraduate: boolean
}

export interface TaxResult {
  taxYear: TaxYearId
  rates: TaxYearRates
  turnoverPounds: number
  bookExpensesPounds: number
  tradingAllowancePounds: number
  tradingProfitPounds: number
  otherIncomePounds: number
  totalIncomePounds: number
  allowanceReductionPounds: number
  personalAllowancePounds: number
  taxablePounds: number
  basicSlicePounds: number
  higherSlicePounds: number
  additionalSlicePounds: number
  incomeTaxBasicPence: number
  incomeTaxHigherPence: number
  incomeTaxAdditionalPence: number
  incomeTaxPence: number
  incomeTaxRoundedPounds: number
  class4MainPence: number
  class4UpperPence: number
  class4Pence: number
  class4RoundedPounds: number
  studentLoanPence: number
  postgraduateLoanPence: number
  loanBalancePence: number
  estimatedBillPence: number
  paymentsOnAccount: boolean
  poaFirstPounds: number
  poaSecondPounds: number
  januaryWithFirstPoaPence: number
  monthlySetAsidePence: number
  inTaperBand: boolean
  allowanceFullyWithdrawn: boolean
  expensesExceedTurnover: boolean
}

export interface PaymentsOnAccount {
  required: boolean
  first: number
  second: number
}

/** Liability is Income Tax + Class 4, in whole pounds. Student loans are excluded. */
export function paymentsOnAccount(liabilityPounds: number, taxPaidAtSourcePounds: number): PaymentsOnAccount {
  const liability = Math.max(0, Math.trunc(liabilityPounds))
  const paid = Math.max(0, Math.trunc(taxPaidAtSourcePounds))
  const moreThan80Percent = liability > 0 && paid * 5 > liability * 4
  const required = liability > 1000 && !moreThan80Percent
  const first = Math.floor(liability / 2)
  const second = liability - first
  return { required, first, second }
}

export function estimateTax(input: TaxInput): TaxResult {
  const rates = TAX_YEAR_RATES[input.taxYear]
  const turnoverPounds = Math.max(0, wholePounds(input.turnoverPence))
  const bookExpensesPounds = Math.max(0, wholePounds(input.allowableExpensesPence))
  const otherIncomePounds = Math.max(0, wholePounds(input.otherIncomePence))
  const expensesExceedTurnover = !input.useTradingAllowance && bookExpensesPounds > turnoverPounds

  let tradingAllowancePounds = 0
  let tradingProfitPounds = 0
  if (input.useTradingAllowance) {
    tradingAllowancePounds = Math.min(rates.tradingAllowance, turnoverPounds)
    tradingProfitPounds = turnoverPounds - tradingAllowancePounds
  } else {
    tradingProfitPounds = Math.max(0, turnoverPounds - bookExpensesPounds)
  }

  const totalIncomePounds = tradingProfitPounds + otherIncomePounds
  const excess = Math.max(0, totalIncomePounds - rates.taperFrom)
  const allowanceReductionPounds = Math.floor(excess / 2)
  const personalAllowancePounds = Math.max(0, rates.personalAllowance - allowanceReductionPounds)
  const taxablePounds = Math.max(0, totalIncomePounds - personalAllowancePounds)

  const basicSlicePounds = Math.min(taxablePounds, rates.basicBand)
  const higherRoom = rates.additionalFrom - rates.basicBand
  const higherSlicePounds = Math.min(Math.max(taxablePounds - rates.basicBand, 0), higherRoom)
  const additionalSlicePounds = Math.max(taxablePounds - rates.additionalFrom, 0)

  const incomeTaxBasicPence = applyBps(basicSlicePounds * 100, BASIC_BPS)
  const incomeTaxHigherPence = applyBps(higherSlicePounds * 100, HIGHER_BPS)
  const incomeTaxAdditionalPence = applyBps(additionalSlicePounds * 100, ADDITIONAL_BPS)
  const incomeTaxPence = incomeTaxBasicPence + incomeTaxHigherPence + incomeTaxAdditionalPence
  const incomeTaxRoundedPounds = roundHmrcPounds(incomeTaxPence)

  const profitPence = tradingProfitPounds * 100
  const lower = rates.class4Lower * 100
  const upper = rates.class4Upper * 100
  const mainBand = Math.min(Math.max(profitPence - lower, 0), upper - lower)
  const above = Math.max(profitPence - upper, 0)
  const class4MainPence = applyBps(mainBand, CLASS4_MAIN_BPS)
  const class4UpperPence = applyBps(above, CLASS4_UPPER_BPS)
  const class4Pence = class4MainPence + class4UpperPence
  const class4RoundedPounds = roundHmrcPounds(class4Pence)

  let studentLoanPence = 0
  if (input.studentPlan !== 'none') {
    const plan = rates.plans[input.studentPlan]
    const over = Math.max(0, totalIncomePounds - plan.threshold) * 100
    studentLoanPence = applyBps(over, LOAN_BPS)
  }
  const postgraduateLoanPence = input.postgraduate
    ? applyBps(Math.max(0, totalIncomePounds - rates.postgraduateThreshold) * 100, PG_BPS)
    : 0
  const already = Math.max(0, wholePounds(input.loanAlreadyPaidPence)) * 100
  const loanBalancePence = Math.max(0, studentLoanPence + postgraduateLoanPence - already)

  const liabilityPounds = incomeTaxRoundedPounds + class4RoundedPounds
  const poa = paymentsOnAccount(liabilityPounds, wholePounds(input.taxPaidAtSourcePence))
  const estimatedBillPence = liabilityPounds * 100 + loanBalancePence
  const januaryWithFirstPoaPence = estimatedBillPence + (poa.required ? poa.first * 100 : 0)
  const monthlySetAsidePence = estimatedBillPence === 0 ? 0 : Math.ceil(estimatedBillPence / 12)

  return {
    taxYear: input.taxYear,
    rates,
    turnoverPounds,
    bookExpensesPounds,
    tradingAllowancePounds,
    tradingProfitPounds,
    otherIncomePounds,
    totalIncomePounds,
    allowanceReductionPounds,
    personalAllowancePounds,
    taxablePounds,
    basicSlicePounds,
    higherSlicePounds,
    additionalSlicePounds,
    incomeTaxBasicPence,
    incomeTaxHigherPence,
    incomeTaxAdditionalPence,
    incomeTaxPence,
    incomeTaxRoundedPounds,
    class4MainPence,
    class4UpperPence,
    class4Pence,
    class4RoundedPounds,
    studentLoanPence,
    postgraduateLoanPence,
    loanBalancePence,
    estimatedBillPence,
    paymentsOnAccount: poa.required,
    poaFirstPounds: poa.required ? poa.first : 0,
    poaSecondPounds: poa.required ? poa.second : 0,
    januaryWithFirstPoaPence,
    monthlySetAsidePence,
    inTaperBand: totalIncomePounds > rates.taperFrom && totalIncomePounds < rates.additionalFrom,
    allowanceFullyWithdrawn: personalAllowancePounds === 0 && totalIncomePounds > rates.taperFrom,
    expensesExceedTurnover,
  }
}
