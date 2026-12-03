import { estimateFromBooks } from '../lib/aggregate.ts'
import { formatUkDate, TAX_YEARS } from '../lib/dates.ts'
import { formatGbp } from '../lib/money.ts'
import { STUDENT_PLANS, TAX_YEAR_RATES } from '../lib/tax.ts'
import type { StudentPlan } from '../lib/types.ts'
import { useBooks } from '../state/books.tsx'
import { Field, PageHeader, PoundsField, Segmented, SelectInput } from '../components/ui.tsx'

export function TaxPage() {
  const { books, setBasis, updateYear } = useBooks()
  const year = books.activeTaxYear
  const profile = books.yearProfiles[year]
  const { totals, result } = estimateFromBooks(books, year)
  const range = TAX_YEARS[year]
  const rates = TAX_YEAR_RATES[year]
  const patch = (next: Partial<typeof profile>) => updateYear(year, next)

  return (
    <div>
      <PageHeader
        eyebrow={`${year} · ${books.basis === 'cash' ? 'Cash basis' : 'Accruals basis'}`}
        title="Tax estimate"
        lede="Income Tax and Class 4 for England, Wales and Northern Ireland, plus an optional student loan. Whole pounds in, HMRC rounding out. This is not a filing."
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <Segmented
          label="Accounting basis"
          value={books.basis}
          onChange={setBasis}
          options={[
            { value: 'cash', label: 'Cash basis' },
            { value: 'accruals', label: 'Accruals basis' },
          ]}
        />
      </div>

      <section className="grid gap-3 md:grid-cols-3">
        <figure className="rounded-2xl bg-pine p-5 text-white">
          <figcaption className="text-xs uppercase tracking-[0.14em] text-[#d7e4dc]">Estimated tax bill</figcaption>
          <p className="mt-2 font-display text-4xl tabular-nums">{formatGbp(result.estimatedBillPence)}</p>
          <p className="mt-1 text-xs text-[#d7e4dc]">Income Tax, Class 4 and the loan balance</p>
        </figure>
        <figure className="rounded-2xl border border-line bg-card p-5">
          <figcaption className="text-xs uppercase tracking-[0.14em] text-muted">Set aside monthly</figcaption>
          <p className="mt-2 font-display text-4xl tabular-nums text-pine-dark">{formatGbp(result.monthlySetAsidePence)}</p>
          <p className="mt-1 text-xs text-muted">The bill divided by 12, rounded up to the penny</p>
        </figure>
        <figure className="rounded-2xl border border-line bg-card p-5">
          <figcaption className="text-xs uppercase tracking-[0.14em] text-muted">On {formatUkDate(range.deadline)}</figcaption>
          <p className="mt-2 font-display text-4xl tabular-nums">{formatGbp(result.januaryWithFirstPoaPence)}</p>
          <p className="mt-1 text-xs text-muted">
            {result.paymentsOnAccount ? 'Bill plus the first payment on account, if none was paid toward this year' : 'The bill only. Payments on account are not indicated'}
          </p>
        </figure>
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <form className="space-y-4 rounded-2xl border border-line bg-card p-4" onSubmit={(event) => event.preventDefault()}>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={profile.useManualFigures}
              onChange={(event) => patch({ useManualFigures: event.target.checked })}
            />
            Type turnover and expenses myself
          </label>
          {profile.useManualFigures ? (
            <>
              <Field label="Turnover £" htmlFor="manual-turnover">
                <PoundsField id="manual-turnover" value={profile.manualTurnoverPounds} onChange={(manualTurnoverPounds) => patch({ manualTurnoverPounds })} />
              </Field>
              <Field label="Allowable expenses £" htmlFor="manual-expenses">
                <PoundsField id="manual-expenses" value={profile.manualExpensesPounds} onChange={(manualExpensesPounds) => patch({ manualExpensesPounds })} />
              </Field>
            </>
          ) : (
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt>Turnover from invoices</dt>
                <dd className="tabular-nums">{formatGbp(totals.turnoverPence)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Allowable expenses</dt>
                <dd className="tabular-nums">{formatGbp(totals.allowableExpensesPence)}</dd>
              </div>
              <p className="text-xs text-muted">
                {totals.invoiceCount} invoice{totals.invoiceCount === 1 ? '' : 's'} · {books.basis === 'cash' ? 'paid in the year' : 'issued in the year, drafts excluded'}
              </p>
            </dl>
          )}
          <Field label="Other taxable income £" htmlFor="other" hint="Employment, pension or other income that shares the personal allowance. It is not charged Class 4.">
            <PoundsField id="other" value={profile.otherIncomePounds} onChange={(otherIncomePounds) => patch({ otherIncomePounds })} />
          </Field>
          <Field label="Tax already paid at source £" htmlFor="paid" hint="PAYE and other deductions. Used only for the 80% payments-on-account test.">
            <PoundsField id="paid" value={profile.taxPaidAtSourcePounds} onChange={(taxPaidAtSourcePounds) => patch({ taxPaidAtSourcePounds })} />
          </Field>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={profile.useTradingAllowance}
              onChange={(event) => patch({ useTradingAllowance: event.target.checked })}
            />
            <span>Claim the £1,000 trading allowance instead of expenses. You cannot claim both.</span>
          </label>
          <Field label="Student loan" htmlFor="plan">
            <SelectInput id="plan" value={profile.studentPlan} onChange={(event) => patch({ studentPlan: event.target.value as StudentPlan })}>
              {STUDENT_PLANS.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.label}
                  {plan.id !== 'none' ? ` · £${rates.plans[plan.id].threshold.toLocaleString('en-GB')}` : ''}
                </option>
              ))}
            </SelectInput>
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={profile.postgraduate} onChange={(event) => patch({ postgraduate: event.target.checked })} />
            Postgraduate loan · 6% over £{rates.postgraduateThreshold.toLocaleString('en-GB')}
          </label>
          <Field label="Loan already deducted through PAYE £" htmlFor="loan-paid">
            <PoundsField
              id="loan-paid"
              value={profile.loanAlreadyPaidPounds}
              onChange={(loanAlreadyPaidPounds) => patch({ loanAlreadyPaidPounds })}
            />
          </Field>
          {year === '2025/26' && profile.studentPlan === 'plan5' ? (
            <p className="text-xs leading-5 text-brass">
              Plan 5 collection started on 6 April 2026. A 2025/26 return usually has no Plan 5 deduction. The figure is here so you can see the £25,000 threshold.
            </p>
          ) : null}
        </form>

        <div className="space-y-4">
          <section className="rounded-2xl border border-line bg-card p-4">
            <h2 className="font-display text-2xl">How the bill is built</h2>
            <table className="mt-3 w-full text-sm">
              <tbody>
                <Row label="Turnover, whole pounds" value={formatGbp(result.turnoverPounds * 100)} />
                <Row
                  label={result.tradingAllowancePounds ? 'Trading allowance' : 'Expenses, whole pounds'}
                  value={formatGbp((result.tradingAllowancePounds || result.bookExpensesPounds) * 100)}
                />
                <Row label="Trading profit" value={formatGbp(result.tradingProfitPounds * 100)} />
                <Row label="Other income" value={formatGbp(result.otherIncomePounds * 100)} />
                <Row label="Personal allowance" value={formatGbp(result.personalAllowancePounds * 100)} />
                <Row label="Taxable income" value={formatGbp(result.taxablePounds * 100)} />
                <Row label={`Basic rate 20% on ${formatGbp(result.basicSlicePounds * 100)}`} value={formatGbp(result.incomeTaxBasicPence)} />
                <Row label={`Higher rate 40% on ${formatGbp(result.higherSlicePounds * 100)}`} value={formatGbp(result.incomeTaxHigherPence)} />
                <Row label={`Additional rate 45% on ${formatGbp(result.additionalSlicePounds * 100)}`} value={formatGbp(result.incomeTaxAdditionalPence)} />
                <Row label="Income Tax, rounded" value={formatGbp(result.incomeTaxRoundedPounds * 100)} strong />
                <Row label="Class 4 at 6%" value={formatGbp(result.class4MainPence)} />
                <Row label="Class 4 at 2%" value={formatGbp(result.class4UpperPence)} />
                <Row label="Class 4, rounded" value={formatGbp(result.class4RoundedPounds * 100)} strong />
                <Row label="Student loan" value={formatGbp(result.studentLoanPence)} />
                <Row label="Postgraduate loan" value={formatGbp(result.postgraduateLoanPence)} />
                <Row label="Estimated bill" value={formatGbp(result.estimatedBillPence)} strong />
              </tbody>
            </table>
            {result.expensesExceedTurnover ? (
              <p className="mt-3 text-sm text-muted">Expenses are higher than turnover. This estimate does not calculate loss relief.</p>
            ) : null}
            {result.inTaperBand ? (
              <p className="mt-3 rounded-xl bg-brass-soft px-3 py-2 text-sm text-brass">
                Income is inside the personal allowance taper. Between £100,000 and £125,140 the allowance falls by £1 for every £2, so the effective rate on that slice is about 60% before National Insurance.
              </p>
            ) : null}
            {result.allowanceFullyWithdrawn ? (
              <p className="mt-3 text-sm text-muted">The personal allowance is fully withdrawn.</p>
            ) : null}
          </section>
          <section className={`rounded-2xl border p-4 ${result.paymentsOnAccount ? 'border-brass-soft bg-brass-soft' : 'border-line bg-card'}`}>
            <h2 className="font-display text-2xl">Payments on account</h2>
            {result.paymentsOnAccount ? (
              <p className="mt-2 text-sm leading-6">
                Two payments of {formatGbp(result.poaFirstPounds * 100)} and {formatGbp(result.poaSecondPounds * 100)}, due {formatUkDate(range.deadline)} and {formatUkDate(range.poaSecond)}. They are half of Income Tax plus Class 4. The student loan is extra, on the balancing payment. This assumes you have not already made payments on account toward {year}.
              </p>
            ) : (
              <p className="mt-2 text-sm leading-6 text-muted">
                Not indicated. The test is an Income Tax and Class 4 bill over £1,000, unless more than 80% was already collected at source.
              </p>
            )}
          </section>
          <details className="rounded-2xl border border-line bg-card p-4 text-sm">
            <summary className="cursor-pointer font-medium">Rates used for {rates.label}</summary>
            <ul className="mt-3 space-y-1 text-muted">
              <li>Personal allowance £{rates.personalAllowance.toLocaleString('en-GB')}, withdrawn by £1 for every £2 over £100,000.</li>
              <li>Basic rate 20% on the first £{rates.basicBand.toLocaleString('en-GB')} of taxable income.</li>
              <li>Higher rate 40% up to £{rates.additionalFrom.toLocaleString('en-GB')} of taxable income, then 45%.</li>
              <li>Class 4: 6% from £{rates.class4Lower.toLocaleString('en-GB')} to £{rates.class4Upper.toLocaleString('en-GB')}, then 2%.</li>
              <li>Plan 1 £{rates.plans.plan1.threshold.toLocaleString('en-GB')} · Plan 2 £{rates.plans.plan2.threshold.toLocaleString('en-GB')} · Plan 4 £{rates.plans.plan4.threshold.toLocaleString('en-GB')} · Plan 5 £{rates.plans.plan5.threshold.toLocaleString('en-GB')}, all at 9%.</li>
              <li>Postgraduate loan £{rates.postgraduateThreshold.toLocaleString('en-GB')} at 6%.</li>
            </ul>
            <p className="mt-3 text-xs leading-5">
              Sources: GOV.UK Income Tax rates and allowances, National Insurance rates and allowances, and employer rates and thresholds for {rates.label}. Scottish bands are different and are not calculated here. Gift Aid, pension contributions and Marriage Allowance are not applied.
            </p>
          </details>
        </div>
      </div>
    </div>
  )
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <tr className={strong ? 'border-t border-line font-medium' : ''}>
      <td className="py-1.5 pr-3 text-muted">{label}</td>
      <td className="py-1.5 text-right tabular-nums text-ink">{value}</td>
    </tr>
  )
}
