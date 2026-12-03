import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { estimateFromBooks } from '../lib/aggregate.ts'
import { daysUntil } from '../lib/dates.ts'
import { createDemoBooks } from '../lib/demo.ts'
import { formatGbp } from '../lib/money.ts'
import { TAX_YEAR_RATES } from '../lib/tax.ts'
import { Button, Mark } from '../components/ui.tsx'

const demo = estimateFromBooks(createDemoBooks(), '2025/26')

export function Landing() {
  const days = daysUntil('2027-01-31')
  const rates = TAX_YEAR_RATES['2025/26']
  return (
    <div>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <Mark />
          <span className="font-display text-2xl">Keel</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <a href="#desk" className="hidden text-muted hover:text-ink sm:inline">
            What’s inside
          </a>
          <a href="#price" className="hidden text-muted hover:text-ink sm:inline">
            £15
          </a>
          <Link to="/app" className="font-medium text-pine">
            Open the desk
          </Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-6 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:pt-10">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-brass">
              {days >= 0
                ? `${days} days to the 31 January 2027 deadline`
                : 'Online Self Assessment deadline: 31 January'}
            </p>
            <h1 className="mt-3 font-display text-4xl leading-[1.05] tracking-tight text-ink sm:text-6xl">
              Keep the tax year on your own computer.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-muted">
              Keel is a local desk for UK sole traders. Write invoices in pounds, log allowable expenses, run the HMRC
              mileage rates, and watch Income Tax, Class 4 and a student loan update as you type. No account. No
              subscription. Nothing leaves the browser.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/app?demo=1">
                <Button>
                  Load the Northline Studio demo <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/app">
                <Button tone="secondary">Open an empty desk</Button>
              </Link>
            </div>
            <p className="mt-4 max-w-xl text-sm text-muted">
              England, Wales and Northern Ireland rates for 2025/26 and 2026/27. Keel estimates. It does not file, and
              it is not HMRC software.
            </p>
          </div>
          <aside className="rounded-2xl border border-line bg-card p-6 shadow-[0_24px_60px_rgba(27,25,20,0.08)] lg:-rotate-1">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-brass">Sample · Northline Studio</p>
            <p className="mt-2 text-sm text-muted">2025/26 cash basis, Plan 2 student loan</p>
            <p className="mt-6 font-display text-5xl tabular-nums tracking-tight text-pine-dark">
              {formatGbp(demo.result.estimatedBillPence)}
            </p>
            <p className="mt-1 text-sm text-muted">Estimated Self Assessment bill</p>
            <dl className="mt-6 space-y-3 border-t border-line pt-4 text-sm">
              <div className="flex justify-between gap-4">
                <dt>Trading profit</dt>
                <dd className="tabular-nums">{formatGbp(demo.result.tradingProfitPounds * 100)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Set aside each month</dt>
                <dd className="tabular-nums">{formatGbp(demo.result.monthlySetAsidePence)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Each payment on account</dt>
                <dd className="tabular-nums">{formatGbp(demo.result.poaFirstPounds * 100)}</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs leading-5 text-muted">
              Payments on account are likely: the Income Tax and Class 4 bill is over £1,000. Figures from the demo
              books, rounded the way Self Assessment rounds.
            </p>
          </aside>
        </section>

        <section id="desk" className="border-y border-line bg-card/70">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-3">
            <article>
              <p className="font-display text-2xl">Invoices in pounds</p>
              <p className="mt-2 text-sm leading-6 text-muted">
                Draft, send, duplicate and mark paid. UK dates, automatic numbering, VAT at 20%, 5%, 0% or none, UTR,
                sort code and account number. Download a printable PDF from the browser.
              </p>
            </article>
            <article>
              <p className="font-display text-2xl">Expenses HMRC already named</p>
              <p className="mt-2 text-sm leading-6 text-muted">
                Office, travel, clothing, staff, goods, legal, marketing, software and premises, mapped to SA103 boxes.
                Mileage at 45p then 25p. Home office at £10, £18 or £26 a month. Import a CSV.
              </p>
            </article>
            <article>
              <p className="font-display text-2xl">A bill you can see coming</p>
              <p className="mt-2 text-sm leading-6 text-muted">
                Personal allowance £{rates.personalAllowance.toLocaleString('en-GB')} with the £100,000 taper, then 20%,
                40% and 45%. Class 4 at 6% and 2%. Plan 1, 2, 4, 5 or a postgraduate loan. A monthly set-aside, and a
                warning when payments on account apply.
              </p>
            </article>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <h2 className="font-display text-3xl">Making Tax Digital, without a server</h2>
              <p className="mt-3 text-sm leading-6 text-muted">
                From April 2026, Making Tax Digital for Income Tax covers many sole traders with qualifying income over
                £50,000, and from April 2027 those over £30,000. Keel keeps digital records — invoices, expenses and
                mileage — in IndexedDB and localStorage on this device, and exports them as CSV.
              </p>
              <p className="mt-3 text-sm leading-6 text-muted">
                It does not connect to HMRC and it is not recognised bridging software. Quarterly updates still go
                through compatible software or your accountant. The JSON backup is the copy you can move between
                computers.
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-moss/60 p-6">
              <h2 className="font-display text-2xl">What the estimate leaves out</h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-muted">
                <li>Scottish Income Tax bands. This version uses England, Wales and Northern Ireland.</li>
                <li>Gift Aid, pension contributions and Marriage Allowance.</li>
                <li>Savings, dividends and capital gains.</li>
                <li>Class 2, which no longer increases the bill for most people above the small profits threshold.</li>
                <li>Payments on account you already made toward this year. The January figure assumes you have not.</li>
              </ul>
            </div>
          </div>
        </section>

        <section id="price" className="border-t border-line bg-pine-dark text-paper">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-[0.8fr_1.2fr] md:items-center">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#e4c48a]">One payment</p>
              <p className="mt-2 font-display text-6xl">£15</p>
              <p className="mt-2 text-sm text-[#d7e4dc]">Once. Not a seat, not a month, not a percentage of the invoice.</p>
            </div>
            <div className="text-sm leading-6 text-[#d7e4dc]">
              <p>
                You get the static app: invoice PDFs, the expense and mileage desk, both tax years, SA103 and accountant
                CSV exports, and JSON backup. Host the files free on Cloudflare Pages, Netlify or Vercel, or just open
                them locally. There is no database to pay for because the books stay in the browser.
              </p>
              <p className="mt-3">
                The public URL is a demo anyone can open. Sell the download — the built site or the source — rather than
                a login. See <span className="text-white">GUMROAD.md</span> in the project for the listing and the deploy
                steps.
              </p>
              <div className="mt-6">
                <Link to="/app?demo=1">
                  <Button className="bg-sheet text-pine-dark hover:bg-white">Try the demo</Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="font-display text-3xl">Before you rely on a number</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <details className="rounded-xl border border-line bg-card p-4" open>
              <summary className="cursor-pointer font-medium">Does this file my return?</summary>
              <p className="mt-2 text-sm leading-6 text-muted">
                No. It prepares figures and a CSV your accountant can read. You, or they, still submit to HMRC.
              </p>
            </details>
            <details className="rounded-xl border border-line bg-card p-4" open>
              <summary className="cursor-pointer font-medium">Where do the books live?</summary>
              <p className="mt-2 text-sm leading-6 text-muted">
                In this browser, in IndexedDB, with a localStorage copy. Clearing site data deletes them. Export a JSON
                backup when the numbers matter.
              </p>
            </details>
            <details className="rounded-xl border border-line bg-card p-4">
              <summary className="cursor-pointer font-medium">Which mileage and home-office rates?</summary>
              <p className="mt-2 text-sm leading-6 text-muted">
                Cars and vans: 45p a mile for the first 10,000 business miles in the tax year, then 25p. Motorcycles 24p,
                bicycles 20p. Working from home: £10 a month for 25–50 hours, £18 for 51–100, £26 above that. Under 25
                hours, the flat rate is not available.
              </p>
            </details>
            <details className="rounded-xl border border-line bg-card p-4">
              <summary className="cursor-pointer font-medium">Can I start from someone else’s books?</summary>
              <p className="mt-2 text-sm leading-6 text-muted">
                Load the demo to click through a populated year, then remove it before you enter your own. A backup
                restore replaces whatever is on the device.
              </p>
            </details>
          </div>
        </section>
      </main>
      <footer className="border-t border-line px-4 py-6 text-center text-xs text-muted sm:px-6">
        Keel is an estimate for UK sole traders, not advice and not a submission to HMRC.
      </footer>
    </div>
  )
}
