import { describe, expect, it } from 'vitest'
import { roundHmrcPounds } from './money.ts'
import { estimateTax, paymentsOnAccount, type TaxInput } from './tax.ts'

function pounds(value: number): number {
  return Math.round(value * 100)
}

function input(overrides: Partial<TaxInput> = {}): TaxInput {
  return {
    taxYear: '2025/26',
    turnoverPence: 0,
    allowableExpensesPence: 0,
    otherIncomePence: 0,
    taxPaidAtSourcePence: 0,
    loanAlreadyPaidPence: 0,
    useTradingAllowance: false,
    studentPlan: 'none',
    postgraduate: false,
    ...overrides,
  }
}

describe('HMRC pound rounding', () => {
  it('ignores 50p and rounds up above 50p', () => {
    expect(roundHmrcPounds(104_550)).toBe(1045)
    expect(roundHmrcPounds(104_551)).toBe(1046)
    expect(roundHmrcPounds(104_580)).toBe(1046)
    expect(roundHmrcPounds(50)).toBe(0)
    expect(roundHmrcPounds(51)).toBe(1)
    expect(roundHmrcPounds(150)).toBe(1)
    expect(roundHmrcPounds(0)).toBe(0)
  })
})

describe('UK Income Tax and Class 4', () => {
  it('charges nothing at or below the personal allowance', () => {
    const under = estimateTax(input({ turnoverPence: pounds(10_000) }))
    expect(under.personalAllowancePounds).toBe(12_570)
    expect(under.taxablePounds).toBe(0)
    expect(under.incomeTaxRoundedPounds).toBe(0)
    expect(under.class4RoundedPounds).toBe(0)
    expect(under.estimatedBillPence).toBe(0)
    expect(under.monthlySetAsidePence).toBe(0)
    expect(under.paymentsOnAccount).toBe(false)

    const exact = estimateTax(input({ turnoverPence: pounds(12_570) }))
    expect(exact.incomeTaxPence).toBe(0)
    expect(exact.class4Pence).toBe(0)

    const withPence = estimateTax(input({ turnoverPence: pounds(12_570) + 80 }))
    expect(withPence.turnoverPounds).toBe(12_570)
    expect(withPence.incomeTaxRoundedPounds).toBe(0)
  })

  it('taxes a basic-rate profit and rounds Class 4 up from 80p', () => {
    const result = estimateTax(input({ turnoverPence: pounds(30_000) }))
    expect(result.taxablePounds).toBe(17_430)
    expect(result.basicSlicePounds).toBe(17_430)
    expect(result.higherSlicePounds).toBe(0)
    expect(result.incomeTaxPence).toBe(348_600)
    expect(result.incomeTaxRoundedPounds).toBe(3486)
    expect(result.class4Pence).toBe(104_580)
    expect(result.class4RoundedPounds).toBe(1046)
    expect(result.estimatedBillPence).toBe(453_200)
    expect(result.paymentsOnAccount).toBe(true)
    expect(result.poaFirstPounds).toBe(2266)
    expect(result.poaSecondPounds).toBe(2266)
    expect(result.monthlySetAsidePence).toBe(37_767)
    expect(result.januaryWithFirstPoaPence).toBe(453_200 + 226_600)
  })

  it('keeps the full allowance at exactly £100,000', () => {
    const result = estimateTax(input({ turnoverPence: pounds(100_000) }))
    expect(result.allowanceReductionPounds).toBe(0)
    expect(result.personalAllowancePounds).toBe(12_570)
    expect(result.taxablePounds).toBe(87_430)
    expect(result.incomeTaxBasicPence).toBe(754_000)
    expect(result.incomeTaxHigherPence).toBe(1_989_200)
    expect(result.incomeTaxRoundedPounds).toBe(27_432)
    expect(result.class4Pence).toBe(325_660)
    expect(result.class4RoundedPounds).toBe(3257)
    expect(result.inTaperBand).toBe(false)
  })

  it('tapers the personal allowance by £1 for every £2 over £100,000', () => {
    const onePound = estimateTax(input({ turnoverPence: pounds(100_001) }))
    expect(onePound.allowanceReductionPounds).toBe(0)
    expect(onePound.personalAllowancePounds).toBe(12_570)

    const twoPounds = estimateTax(input({ turnoverPence: pounds(100_002) }))
    expect(twoPounds.allowanceReductionPounds).toBe(1)
    expect(twoPounds.personalAllowancePounds).toBe(12_569)

    const tapered = estimateTax(input({ turnoverPence: pounds(110_000) }))
    expect(tapered.allowanceReductionPounds).toBe(5_000)
    expect(tapered.personalAllowancePounds).toBe(7_570)
    expect(tapered.taxablePounds).toBe(102_430)
    expect(tapered.incomeTaxRoundedPounds).toBe(33_432)
    expect(tapered.inTaperBand).toBe(true)
    expect(tapered.allowanceFullyWithdrawn).toBe(false)
  })

  it('withdraws the allowance completely at £125,140 and starts the 45% rate above it', () => {
    const edge = estimateTax(input({ turnoverPence: pounds(125_140) }))
    expect(edge.personalAllowancePounds).toBe(0)
    expect(edge.additionalSlicePounds).toBe(0)
    expect(edge.basicSlicePounds + edge.higherSlicePounds).toBe(125_140)
    expect(edge.incomeTaxRoundedPounds).toBe(42_516)
    expect(edge.allowanceFullyWithdrawn).toBe(true)
    expect(edge.inTaperBand).toBe(false)

    const justOver = estimateTax(input({ turnoverPence: pounds(125_142) }))
    expect(justOver.personalAllowancePounds).toBe(0)
    expect(justOver.additionalSlicePounds).toBe(2)
    expect(justOver.incomeTaxAdditionalPence).toBe(90)
    expect(justOver.incomeTaxRoundedPounds).toBe(42_517)

    const high = estimateTax(input({ turnoverPence: pounds(150_000) }))
    expect(high.basicSlicePounds + high.higherSlicePounds + high.additionalSlicePounds).toBe(150_000)
    expect(high.incomeTaxAdditionalPence).toBe(1_118_700)
    expect(high.incomeTaxRoundedPounds).toBe(53_703)
  })

  it('applies Class 4 at 6% between the limits and 2% above', () => {
    expect(estimateTax(input({ turnoverPence: pounds(12_570) })).class4Pence).toBe(0)
    const atUpper = estimateTax(input({ turnoverPence: pounds(50_270) }))
    expect(atUpper.class4MainPence).toBe(226_200)
    expect(atUpper.class4UpperPence).toBe(0)
    expect(atUpper.class4RoundedPounds).toBe(2262)

    const above = estimateTax(input({ turnoverPence: pounds(60_270) }))
    expect(above.class4MainPence).toBe(226_200)
    expect(above.class4UpperPence).toBe(20_000)
    expect(above.class4RoundedPounds).toBe(2462)

    const fiftyPence = estimateTax(input({ turnoverPence: pounds(12_595) }))
    expect(fiftyPence.class4Pence).toBe(150)
    expect(fiftyPence.class4RoundedPounds).toBe(1)
  })

  it('taxes other income but keeps Class 4 on trading profit only', () => {
    const result = estimateTax(
      input({ turnoverPence: pounds(20_000), otherIncomePence: pounds(20_000) }),
    )
    expect(result.totalIncomePounds).toBe(40_000)
    expect(result.incomeTaxRoundedPounds).toBe(5486)
    expect(result.class4Pence).toBe(44_580)
    expect(result.class4RoundedPounds).toBe(446)
  })

  it('uses the £1,000 trading allowance instead of expenses', () => {
    const replaced = estimateTax(
      input({
        turnoverPence: pounds(20_000),
        allowableExpensesPence: pounds(15_000),
        useTradingAllowance: true,
      }),
    )
    expect(replaced.tradingAllowancePounds).toBe(1000)
    expect(replaced.tradingProfitPounds).toBe(19_000)

    const small = estimateTax(input({ turnoverPence: pounds(600), useTradingAllowance: true }))
    expect(small.tradingAllowancePounds).toBe(600)
    expect(small.tradingProfitPounds).toBe(0)

    const loss = estimateTax(input({ turnoverPence: pounds(1_000), allowableExpensesPence: pounds(5_000) }))
    expect(loss.tradingProfitPounds).toBe(0)
    expect(loss.expensesExceedTurnover).toBe(true)
    expect(loss.incomeTaxRoundedPounds).toBe(0)
  })

  it('uses the same income tax rates for 2026/27', () => {
    const earlier = estimateTax(input({ turnoverPence: pounds(30_000) }))
    const later = estimateTax(input({ taxYear: '2026/27', turnoverPence: pounds(30_000) }))
    expect(later.incomeTaxRoundedPounds).toBe(earlier.incomeTaxRoundedPounds)
    expect(later.class4RoundedPounds).toBe(earlier.class4RoundedPounds)
  })

  it('does not ask for payments on account at £1,000 or below', () => {
    const small = estimateTax(input({ turnoverPence: pounds(14_000) }))
    expect(small.incomeTaxRoundedPounds).toBe(286)
    expect(small.class4Pence).toBe(8580)
    expect(small.class4RoundedPounds).toBe(86)
    expect(small.incomeTaxRoundedPounds + small.class4RoundedPounds).toBe(372)
    expect(small.paymentsOnAccount).toBe(false)
  })
})

describe('student loans', () => {
  it('uses the published threshold for each plan and year', () => {
    const plan2 = estimateTax(input({ turnoverPence: pounds(40_000), studentPlan: 'plan2' }))
    expect(plan2.studentLoanPence).toBe(103_770)

    const plan1Next = estimateTax(
      input({ taxYear: '2026/27', turnoverPence: pounds(40_000), studentPlan: 'plan1' }),
    )
    expect(plan1Next.studentLoanPence).toBe(117_900)

    const plan4 = estimateTax(input({ turnoverPence: pounds(40_000), studentPlan: 'plan4' }))
    expect(plan4.studentLoanPence).toBe(65_295)

    const plan4Next = estimateTax(
      input({ taxYear: '2026/27', turnoverPence: pounds(40_000), studentPlan: 'plan4' }),
    )
    expect(plan4Next.studentLoanPence).toBe(55_845)

    const plan5 = estimateTax(input({ turnoverPence: pounds(40_000), studentPlan: 'plan5' }))
    expect(plan5.studentLoanPence).toBe(135_000)

    const plan2Next = estimateTax(
      input({ taxYear: '2026/27', turnoverPence: pounds(40_000), studentPlan: 'plan2' }),
    )
    expect(plan2Next.studentLoanPence).toBe(95_535)

    const under = estimateTax(input({ turnoverPence: pounds(26_065), studentPlan: 'plan1' }))
    expect(under.studentLoanPence).toBe(0)
    const oneOver = estimateTax(input({ turnoverPence: pounds(26_066), studentPlan: 'plan1' }))
    expect(oneOver.studentLoanPence).toBe(9)
  })

  it('adds a postgraduate loan at 6% and subtracts what PAYE already took', () => {
    const both = estimateTax(
      input({ turnoverPence: pounds(40_000), studentPlan: 'plan2', postgraduate: true }),
    )
    expect(both.postgraduateLoanPence).toBe(114_000)
    expect(both.loanBalancePence).toBe(103_770 + 114_000)

    const atThreshold = estimateTax(input({ turnoverPence: pounds(21_000), postgraduate: true }))
    expect(atThreshold.postgraduateLoanPence).toBe(0)

    const pgOnly = estimateTax(input({ turnoverPence: pounds(30_000), postgraduate: true }))
    expect(pgOnly.postgraduateLoanPence).toBe(54_000)

    const reduced = estimateTax(
      input({
        turnoverPence: pounds(40_000),
        studentPlan: 'plan2',
        postgraduate: true,
        loanAlreadyPaidPence: pounds(500),
      }),
    )
    expect(reduced.loanBalancePence).toBe(103_770 + 114_000 - 50_000)

    const cleared = estimateTax(
      input({
        turnoverPence: pounds(40_000),
        studentPlan: 'plan2',
        loanAlreadyPaidPence: pounds(5_000),
      }),
    )
    expect(cleared.loanBalancePence).toBe(0)
  })
})

describe('payments on account', () => {
  it('is required above £1,000 unless more than 80% was paid at source', () => {
    expect(paymentsOnAccount(1000, 0).required).toBe(false)
    expect(paymentsOnAccount(1001, 0)).toEqual({ required: true, first: 500, second: 501 })
    expect(paymentsOnAccount(5000, 4000).required).toBe(true)
    expect(paymentsOnAccount(5000, 4001).required).toBe(false)
    expect(paymentsOnAccount(5000, 3999).required).toBe(true)
  })
})
