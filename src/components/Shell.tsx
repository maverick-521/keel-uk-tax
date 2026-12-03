import { useState } from 'react'
import { Calculator, Download, FileText, Landmark, LayoutDashboard, Menu, ReceiptPoundSterling, X } from 'lucide-react'
import { NavLink, Outlet, Link } from 'react-router-dom'
import { TAX_YEAR_IDS } from '../lib/dates.ts'
import type { TaxYearId } from '../lib/types.ts'
import { useBooks } from '../state/books.tsx'
import { Button, Mark } from './ui.tsx'

const NAV = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/invoices', label: 'Invoices', icon: FileText, end: false },
  { to: '/app/expenses', label: 'Expenses', icon: ReceiptPoundSterling, end: false },
  { to: '/app/tax', label: 'Tax estimate', icon: Calculator, end: false },
  { to: '/app/export', label: 'Export & backup', icon: Download, end: false },
  { to: '/app/settings', label: 'Business details', icon: Landmark, end: false },
]

export function Shell() {
  const { ready, books, setTaxYear, loadDemo, clearData, saveError, demoSkipped } = useBooks()
  const [open, setOpen] = useState(false)
  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center text-sm text-muted">
        <p>Opening your desk…</p>
      </div>
    )
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link to="/" className="flex items-center gap-2 px-4 py-5" onClick={() => setOpen(false)}>
        <Mark />
        <span>
          <span className="block font-display text-2xl leading-none">Keel</span>
          <span className="text-xs text-muted">Self Assessment desk</span>
        </span>
      </Link>
      <nav className="flex flex-col gap-1 px-3" aria-label="Desk">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-moss font-medium text-pine-dark' : 'text-ink hover:bg-paper-deep'}`
            }
          >
            <item.icon className="h-4 w-4" aria-hidden="true" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto space-y-3 px-4 py-4">
        <label className="block text-xs font-medium uppercase tracking-[0.14em] text-muted" htmlFor="tax-year">
          Tax year
        </label>
        <select
          id="tax-year"
          className="w-full rounded-lg border border-line bg-sheet px-3 py-2 text-sm"
          value={books.activeTaxYear}
          onChange={(event) => setTaxYear(event.target.value as TaxYearId)}
        >
          {TAX_YEAR_IDS.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
        {books.demoLoaded ? (
          <Button tone="secondary" className="w-full" onClick={clearData}>
            Remove demo data
          </Button>
        ) : (
          <Button tone="secondary" className="w-full" onClick={loadDemo}>
            Load demo UK freelancer data
          </Button>
        )}
        <p className="text-xs leading-5 text-muted">{saveError ?? 'Saved on this device. Nothing is uploaded.'}</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="no-print sticky top-0 hidden h-screen border-r border-line bg-card md:block">{sidebar}</aside>
      <div className="min-w-0">
        <header className="no-print flex items-center justify-between border-b border-line bg-card px-4 py-3 md:hidden">
          <Link to="/app" className="flex items-center gap-2 font-display text-xl">
            <Mark className="h-7 w-7" /> Keel
          </Link>
          <button type="button" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((value) => !value)}>
            {open ? <X /> : <Menu />}
          </button>
        </header>
        {open ? <div className="border-b border-line bg-card md:hidden">{sidebar}</div> : null}
        <main className="mx-auto min-w-0 max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          {demoSkipped ? (
            <p className="mb-4 rounded-xl border border-brass-soft bg-brass-soft px-4 py-3 text-sm text-brass">
              The demo link was left alone because this browser already has books. Use “Load demo UK freelancer data” if you
              mean to replace them.
            </p>
          ) : null}
          <Outlet />
        </main>
      </div>
    </div>
  )
}
