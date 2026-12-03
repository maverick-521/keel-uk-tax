import { useState } from 'react'
import { normaliseBooks } from '../lib/books.ts'
import { downloadText } from '../lib/csv.ts'
import { todayIso } from '../lib/dates.ts'
import { buildAccountantPackCsv, buildSa103ForBooks } from '../lib/sa103.ts'
import { useBooks } from '../state/books.tsx'
import { Button, PageHeader } from '../components/ui.tsx'

export function ExportPage() {
  const { books, replaceBooks, loadDemo, clearData } = useBooks()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const year = books.activeTaxYear

  return (
    <div>
      <PageHeader
        eyebrow="Take the numbers with you"
        title="Export and backup"
        lede="The SA103 summary is for the tax year selected in the sidebar. The accountant pack and the JSON backup cover everything on this device."
      />
      {message ? <p className="mb-4 rounded-xl bg-moss px-4 py-3 text-sm text-pine-dark">{message}</p> : null}
      {error ? <p className="mb-4 rounded-xl bg-clay-soft px-4 py-3 text-sm text-clay">{error}</p> : null}
      <div className="grid gap-4 md:grid-cols-3">
        <article className="rounded-2xl border border-line bg-card p-5">
          <h2 className="font-display text-2xl">SA103 summary</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Turnover, allowable expenses, trading profit, each category, and the rolled-up SA103 boxes for {year}. Mileage sits in box 20 and the home-office flat rate in box 21.
          </p>
          <Button
            className="mt-4"
            onClick={() => {
              downloadText(`keel-sa103-${year.replace('/', '-')}.csv`, `\uFEFF${buildSa103ForBooks(books, year)}`, 'text/csv;charset=utf-8')
              setMessage(`Downloaded the ${year} SA103 summary.`)
              setError('')
            }}
          >
            Download {year} CSV
          </Button>
        </article>
        <article className="rounded-2xl border border-line bg-card p-5">
          <h2 className="font-display text-2xl">Accountant pack</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            One CSV of invoices, expenses, mileage, home-office claims and a tax summary for both years. Open it in a spreadsheet and filter by record type.
          </p>
          <Button
            className="mt-4"
            tone="secondary"
            onClick={() => {
              downloadText('keel-accountant-pack.csv', `\uFEFF${buildAccountantPackCsv(books)}`, 'text/csv;charset=utf-8')
              setMessage('Downloaded the accountant pack.')
              setError('')
            }}
          >
            Download pack
          </Button>
        </article>
        <article className="rounded-2xl border border-line bg-card p-5">
          <h2 className="font-display text-2xl">JSON backup</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            The full books: business details, invoices, expenses, mileage and tax choices. Restoring replaces what is on this device.
          </p>
          <Button
            className="mt-4"
            tone="secondary"
            onClick={() => {
              downloadText(`keel-backup-${todayIso()}.json`, JSON.stringify(books, null, 2), 'application/json')
              setMessage('Downloaded a JSON backup.')
              setError('')
            }}
          >
            Download backup
          </Button>
        </article>
      </div>

      <section className="mt-4 rounded-2xl border border-line bg-card p-5">
        <h2 className="font-display text-2xl">Restore a backup</h2>
        <p className="mt-2 text-sm text-muted">Choose a file this desk exported. Other JSON is refused.</p>
        <label className="mt-4 inline-flex cursor-pointer items-center rounded-full border border-line bg-sheet px-4 py-2 text-sm">
          Choose JSON
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={async (event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (!file) return
              try {
                const parsed = normaliseBooks(JSON.parse(await file.text()))
                if (!parsed) {
                  setError('That file is not a Keel backup.')
                  setMessage('')
                  return
                }
                if (!window.confirm('Replace the books on this device with this backup?')) return
                replaceBooks(parsed)
                setMessage('Backup restored on this device.')
                setError('')
              } catch {
                setError('Could not read that file.')
                setMessage('')
              }
            }}
          />
        </label>
      </section>

      <section className="mt-4 grid gap-4 md:grid-cols-2">
        <article className="rounded-2xl border border-line bg-card p-5">
          <h2 className="font-display text-2xl">Demo data</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Northline Studio is a fictional VAT-registered designer with a full 2025/26 year and a few open 2026/27 invoices. Removing the demo clears every book on this device.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={loadDemo}>Load demo UK freelancer data</Button>
            <Button tone="danger" onClick={clearData}>
              Remove everything
            </Button>
          </div>
        </article>
        <article className="rounded-2xl border border-line bg-moss/50 p-5 text-sm leading-6">
          <h2 className="font-display text-2xl">Digital records, local ones</h2>
          <p className="mt-2 text-muted">
            Invoices, expenses and mileage are kept in IndexedDB, with a copy in localStorage. That is a digital record you can export. It is not Making Tax Digital bridging software and it does not send quarterly updates to HMRC. Hand the CSV to your accountant or to software that does submit.
          </p>
        </article>
      </section>
    </div>
  )
}
