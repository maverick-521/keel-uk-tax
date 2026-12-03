import { Link } from 'react-router-dom'
import { estimateFromBooks } from '../lib/aggregate.ts'
import { daysUntil, formatUkDate, TAX_YEARS } from '../lib/dates.ts'
import { formatGbp } from '../lib/money.ts'
import { categoryById, CATEGORIES } from '../lib/categories.ts'
import { displayStatus } from '../lib/status.ts'
import { isPristine } from '../lib/books.ts'
import { useBooks } from '../state/books.tsx'
import { Badge, Button, PageHeader } from '../components/ui.tsx'

export function Dashboard() {
  const { books, loadDemo, setTaxYear } = useBooks()
  const year = books.activeTaxYear
  const { totals, result } = estimateFromBooks(books, year)
  const range = TAX_YEARS[year]
  const days = daysUntil(range.deadline)
  const overdue = books.invoices.filter((invoice) => displayStatus(invoice) === 'overdue')
  const maxCategory = Math.max(...CATEGORIES.map((category) => totals.expensesByCategory[category.id] + (category.id === 'travel' ? totals.mileagePence : 0) + (category.id === 'premises' ? totals.homeOfficePence : 0)), 1)
  const recent = [...books.invoices].sort((a, b) => b.issueDate.localeCompare(a.issueDate)).slice(0, 5)

  return (
    <div>
      <PageHeader
        eyebrow={`${year} · ${books.basis === 'cash' ? 'Cash basis' : 'Accruals basis'}`}
        title={books.profile.tradingName || books.profile.legalName || 'Your desk'}
        lede={
          days >= 0
            ? `${days} days until the online deadline on ${formatUkDate(range.deadline)}.`
            : `The online deadline was ${formatUkDate(range.deadline)}.`
        }
        actions={
          <>
            <Link to="/app/invoices/new">
              <Button>New invoice</Button>
            </Link>
            <Link to="/app/tax">
              <Button tone="secondary">Open the estimate</Button>
            </Link>
          </>
        }
      />

      {isPristine(books) ? (
        <div className="mb-6 rounded-2xl border border-line bg-card p-5">
          <p className="font-medium">This browser has no books yet.</p>
          <p className="mt-1 text-sm text-muted">
            Load a sample London studio to see a full year, or start with your own invoice.
          </p>
          <div className="mt-4">
            <Button onClick={loadDemo}>Load demo UK freelancer data</Button>
          </div>
        </div>
      ) : null}

      {books.demoLoaded ? (
        <p className="mb-6 rounded-xl border border-brass-soft bg-brass-soft px-4 py-3 text-sm text-brass">
          You’re looking at sample books for Northline Studio. Remove the demo before you enter your own figures.
        </p>
      ) : null}

      {overdue.length > 0 ? (
        <p className="mb-6 rounded-xl border border-clay-soft bg-clay-soft px-4 py-3 text-sm text-clay">
          {overdue.length === 1 ? '1 invoice is' : `${overdue.length} invoices are`} past the due date.{' '}
          <Link to="/app/invoices" className="underline">
            Review invoices
          </Link>
        </p>
      ) : null}

      {year !== '2025/26' && daysUntil('2027-01-31') >= 0 ? (
        <p className="mb-6 text-sm text-muted">
          The 2025/26 return is still due on 31 January 2027.{' '}
          <button type="button" className="underline" onClick={() => setTaxYear('2025/26')}>
            Switch to 2025/26
          </button>
        </p>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Turnover" value={formatGbp(totals.turnoverPence)} note="Net of VAT" />
        <Stat label="Allowable expenses" value={formatGbp(totals.allowableExpensesPence)} note="Including mileage and home office" />
        <Stat label="Trading profit" value={formatGbp(result.tradingProfitPounds * 100)} note="Whole pounds, as on the return" />
        <Stat label="Estimated bill" value={formatGbp(result.estimatedBillPence)} note="Tax, Class 4 and student loan" emphasize />
      </section>

      <section className="mt-4 grid gap-3 lg:grid-cols-2">
        <article className="rounded-2xl border border-line bg-card p-5">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted">Recommended set-aside</p>
          <p className="mt-2 font-display text-4xl tabular-nums text-pine-dark">{formatGbp(result.monthlySetAsidePence)}</p>
          <p className="mt-1 text-sm text-muted">A month, rounded up to the penny, across twelve months.</p>
          {totals.outputVatPence > 0 ? (
            <p className="mt-3 text-sm text-muted">
              Output VAT on these invoices is {formatGbp(totals.outputVatPence)}. That is not profit and this is not a VAT return.
            </p>
          ) : null}
        </article>
        <article className={`rounded-2xl border p-5 ${result.paymentsOnAccount ? 'border-brass-soft bg-brass-soft' : 'border-line bg-card'}`}>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-brass">Payments on account</p>
          {result.paymentsOnAccount ? (
            <>
              <p className="mt-2 text-sm leading-6">
                Income Tax and Class 4 come to {formatGbp((result.incomeTaxRoundedPounds + result.class4RoundedPounds) * 100)}, which is over £1,000, and less than 80% was paid at source. HMRC will usually want two advance payments.
              </p>
              <p className="mt-3 font-display text-2xl tabular-nums">
                {formatGbp(result.poaFirstPounds * 100)} and {formatGbp(result.poaSecondPounds * 100)}
              </p>
              <p className="mt-1 text-sm">
                First on {formatUkDate(range.deadline)}, with the balancing payment. Second on {formatUkDate(range.poaSecond)}.
                If nothing has been paid toward this year yet, budget {formatGbp(result.januaryWithFirstPoaPence)} on {formatUkDate(range.deadline)}.
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm leading-6 text-muted">
              Not indicated. HMRC asks when Income Tax and Class 4 are over £1,000 and no more than 80% was collected at source. Student loans are not part of that test.
            </p>
          )}
        </article>
      </section>

      <section className="mt-4 grid gap-3 lg:grid-cols-[0.9fr_1.1fr]">
        <article className="rounded-2xl border border-line bg-card p-5">
          <h2 className="font-display text-2xl">Expenses by box</h2>
          <ul className="mt-4 space-y-3">
            {CATEGORIES.map((category) => {
              const extra = (category.id === 'travel' ? totals.mileagePence : 0) + (category.id === 'premises' ? totals.homeOfficePence : 0)
              const amount = totals.expensesByCategory[category.id] + extra
              return (
                <li key={category.id}>
                  <div className="flex justify-between text-sm">
                    <span>{category.label}</span>
                    <span className="tabular-nums">{formatGbp(amount)}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-paper-deep">
                    <div
                      className="h-1.5 rounded-full bg-pine"
                      style={{ width: amount === 0 ? '0%' : `${Math.max(4, (amount / maxCategory) * 100)}%` }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
          <p className="mt-4 text-xs text-muted">
            {totals.mileageMiles.toLocaleString('en-GB')} business miles · home office {formatGbp(totals.homeOfficePence)} · SA103 box {categoryById('travel').sa103Box} includes mileage.
          </p>
        </article>
        <article className="rounded-2xl border border-line bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">Recent invoices</h2>
            <Link to="/app/invoices" className="text-sm text-pine">
              All invoices
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No invoices yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {recent.map((invoice) => {
                const status = displayStatus(invoice)
                return (
                  <li key={invoice.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <Link to={`/app/invoices/${invoice.id}`} className="font-medium hover:text-pine">
                        {invoice.number}
                      </Link>
                      <p className="text-sm text-muted">
                        {invoice.clientName || 'No client'} · {formatUkDate(invoice.issueDate)}
                      </p>
                    </div>
                    <Badge status={status} />
                  </li>
                )
              })}
            </ul>
          )}
        </article>
      </section>
    </div>
  )
}

function Stat({ label, value, note, emphasize = false }: { label: string; value: string; note: string; emphasize?: boolean }) {
  return (
    <article className={`rounded-2xl border p-4 ${emphasize ? 'border-pine bg-pine text-white' : 'border-line bg-card'}`}>
      <p className={`text-xs font-medium uppercase tracking-[0.14em] ${emphasize ? 'text-[#d7e4dc]' : 'text-muted'}`}>{label}</p>
      <p className="mt-2 font-display text-3xl tabular-nums tracking-tight">{value}</p>
      <p className={`mt-1 text-xs ${emphasize ? 'text-[#d7e4dc]' : 'text-muted'}`}>{note}</p>
    </article>
  )
}
