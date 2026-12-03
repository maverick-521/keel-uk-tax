import { useMemo, useState } from 'react'
import { CATEGORIES, categoryById } from '../lib/categories.ts'
import { EXPENSE_CSV_TEMPLATE, downloadText, parseExpenseCsv } from '../lib/csv.ts'
import { inTaxYear, TAX_YEAR_IDS, formatUkDate } from '../lib/dates.ts'
import { ledgerRows } from '../lib/aggregate.ts'
import { uid } from '../lib/id.ts'
import { formatGbp } from '../lib/money.ts'
import { homeOfficeAnnualPence, homeOfficeMonthlyPence, marginalCar, totalMileagePence } from '../lib/mileage.ts'
import type { CategoryId, Expense, TaxYearId, Vehicle } from '../lib/types.ts'
import { useBooks } from '../state/books.tsx'
import { Button, Field, PageHeader, PoundsField, SelectInput, TextInput, UkDateField } from '../components/ui.tsx'

export function ExpensesPage() {
  const { books, addExpenses, deleteExpense, addMileage, deleteMileage, addHomeOffice, deleteHomeOffice } = useBooks()
  const [year, setYear] = useState<TaxYearId | 'all'>(books.activeTaxYear)
  const [category, setCategory] = useState<CategoryId | 'all'>('all')
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const calcYear: TaxYearId = year === 'all' ? books.activeTaxYear : year

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return ledgerRows(books).filter((row) => {
      if (year !== 'all' && row.taxYear !== year) return false
      if (category !== 'all' && row.category !== category) return false
      if (!needle) return true
      const hay = `${row.supplier} ${row.description} ${categoryById(row.category).label}`.toLowerCase()
      return hay.includes(needle)
    })
  }, [books, year, category, query])

  return (
    <div>
      <PageHeader
        eyebrow="SA103"
        title="Expenses and mileage"
        lede="Categories follow the Self Assessment self-employment pages. Mileage and the home-office flat rate are added into travel and premises."
      />
      {notice ? <p className="mb-4 rounded-xl bg-moss px-4 py-3 text-sm text-pine-dark">{notice}</p> : null}
      <div className="grid gap-4 lg:grid-cols-2">
        <MileageCard
          year={calcYear}
          priorCarMiles={books.mileage
            .filter((trip) => trip.vehicle === 'car' && inTaxYear(trip.date, calcYear))
            .reduce((sum, trip) => sum + trip.miles, 0)}
          yearTotal={totalMileagePence(books.mileage.filter((trip) => inTaxYear(trip.date, calcYear)))}
          onAdd={(trip) => {
            addMileage(trip)
            setNotice(`Added ${trip.miles} miles on ${formatUkDate(trip.date)}.`)
          }}
        />
        <HomeOfficeCard
          year={calcYear}
          existing={books.homeOffice.filter((claim) => claim.taxYear === calcYear)}
          onAdd={(claim) => {
            addHomeOffice(claim)
            setNotice(`Saved a home-office claim for ${claim.taxYear}.`)
          }}
          onDelete={deleteHomeOffice}
        />
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <SelectInput aria-label="Tax year" className="max-w-40" value={year} onChange={(event) => setYear(event.target.value as TaxYearId | 'all')}>
          <option value="all">All years</option>
          {TAX_YEAR_IDS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </SelectInput>
        <SelectInput
          aria-label="Category"
          className="max-w-56"
          value={category}
          onChange={(event) => setCategory(event.target.value as CategoryId | 'all')}
        >
          <option value="all">All categories</option>
          {CATEGORIES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </SelectInput>
        <TextInput
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search supplier, description, category"
          aria-label="Search expenses"
          className="max-w-sm"
        />
      </div>
      <div className="mt-4 min-w-0 max-w-full overflow-x-auto rounded-2xl border border-line bg-card">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Details</th>
              <th className="px-4 py-3 text-right font-medium">Claim</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-muted">
                  Nothing in this filter. Add an expense, a trip, or import a CSV.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={`${row.kind}-${row.id}`} className="border-b border-line last:border-0">
                  <td className="px-4 py-3 tabular-nums">{row.kind === 'home-office' ? row.taxYear : formatUkDate(row.date)}</td>
                  <td className="px-4 py-3">
                    {categoryById(row.category).label}
                    {!row.allowable ? <span className="ml-2 text-xs text-clay">Not allowable</span> : null}
                  </td>
                  <td className="px-4 py-3">
                    <p>{row.supplier}</p>
                    <p className="text-muted">{row.description}</p>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatGbp(row.amountPence)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      className="text-clay"
                      onClick={() => {
                        if (row.kind === 'expense') deleteExpense(row.id)
                        if (row.kind === 'mileage') deleteMileage(row.id)
                        if (row.kind === 'home-office') deleteHomeOffice(row.id)
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <ExpenseForm
        onAdd={(expense) => {
          addExpenses([expense])
          setNotice(`Added ${formatGbp(Math.round(expense.amountPounds * 100))} to ${categoryById(expense.category).label}.`)
        }}
      />
      <ImportCsv
        onImport={(items) => {
          addExpenses(items)
          setNotice(`Imported ${items.length} expense${items.length === 1 ? '' : 's'}.`)
        }}
      />
    </div>
  )
}

function MileageCard({
  year,
  priorCarMiles,
  yearTotal,
  onAdd,
}: {
  year: TaxYearId
  priorCarMiles: number
  yearTotal: number
  onAdd: (trip: { id: string; date: string; vehicle: Vehicle; miles: number; from: string; to: string; purpose: string }) => void
}) {
  const [date, setDate] = useState(year === '2025/26' ? '2026-03-01' : '2026-12-01')
  const [vehicle, setVehicle] = useState<Vehicle>('car')
  const [miles, setMiles] = useState('40')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [purpose, setPurpose] = useState('')
  const parsed = Math.max(0, Number(miles) || 0)
  const prior = vehicle === 'car' ? priorCarMiles : 0
  const quote =
    vehicle === 'car'
      ? marginalCar(prior, parsed)
      : { pence: Math.round(parsed * (vehicle === 'motorcycle' ? 24 : 20)), highMiles: 0, lowMiles: parsed }

  return (
    <section className="rounded-2xl border border-line bg-card p-4">
      <h2 className="font-display text-2xl">Mileage</h2>
      <p className="mt-1 text-sm text-muted">
        Cars and vans: 45p for the first 10,000 business miles in {year}, then 25p. Motorcycles 24p. Bicycles 20p. Ordinary
        commuting does not count.
      </p>
      <p className="mt-2 text-sm">
        Already logged: <span className="tabular-nums">{priorCarMiles.toLocaleString('en-GB')}</span> car miles · year allowance{' '}
        <span className="tabular-nums">{formatGbp(yearTotal)}</span>
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Field label="Date" htmlFor="mile-date">
          <UkDateField id="mile-date" value={date} onChange={setDate} />
        </Field>
        <Field label="Vehicle" htmlFor="vehicle">
          <SelectInput id="vehicle" value={vehicle} onChange={(event) => setVehicle(event.target.value as Vehicle)}>
            <option value="car">Car or van</option>
            <option value="motorcycle">Motorcycle</option>
            <option value="bicycle">Bicycle</option>
          </SelectInput>
        </Field>
        <Field label="Miles" htmlFor="miles">
          <TextInput id="miles" inputMode="decimal" value={miles} onChange={(event) => setMiles(event.target.value)} />
        </Field>
        <Field label="Purpose" htmlFor="purpose">
          <TextInput id="purpose" value={purpose} onChange={(event) => setPurpose(event.target.value)} />
        </Field>
        <Field label="From" htmlFor="from">
          <TextInput id="from" value={from} onChange={(event) => setFrom(event.target.value)} />
        </Field>
        <Field label="To" htmlFor="to">
          <TextInput id="to" value={to} onChange={(event) => setTo(event.target.value)} />
        </Field>
      </div>
      <p className="mt-3 text-sm">
        This trip: <strong className="tabular-nums">{formatGbp(quote.pence)}</strong>
        {vehicle === 'car' && quote.lowMiles > 0
          ? ` · ${quote.highMiles} miles at 45p and ${quote.lowMiles} at 25p`
          : vehicle === 'car'
            ? ' · at 45p'
            : ''}
      </p>
      <Button
        className="mt-3"
        onClick={() => {
          if (parsed <= 0) return
          onAdd({ id: uid('mi'), date, vehicle, miles: parsed, from, to, purpose })
          setMiles('')
          setPurpose('')
        }}
      >
        Add trip
      </Button>
    </section>
  )
}

function HomeOfficeCard({
  year,
  existing,
  onAdd,
  onDelete,
}: {
  year: TaxYearId
  existing: { id: string; hoursPerMonth: number; months: number; notes: string }[]
  onAdd: (claim: { id: string; taxYear: TaxYearId; hoursPerMonth: number; months: number; notes: string }) => void
  onDelete: (id: string) => void
}) {
  const [hours, setHours] = useState('80')
  const [months, setMonths] = useState(year === '2026/27' ? '8' : '12')
  const [notes, setNotes] = useState('')
  const hoursNumber = Math.max(0, Number(hours) || 0)
  const monthCount = Math.max(0, Number(months) || 0)
  const monthly = homeOfficeMonthlyPence(hoursNumber)
  const annual = homeOfficeAnnualPence(hoursNumber, monthCount)
  return (
    <section className="rounded-2xl border border-line bg-card p-4">
      <h2 className="font-display text-2xl">Home office flat rate</h2>
      <p className="mt-1 text-sm text-muted">
        25–50 hours a month £10 · 51–100 hours £18 · 101 or more £26. Under 25 hours, use actual costs instead. Don’t also
        claim the heating and lighting for the same months.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Field label="Hours each month" htmlFor="hours">
          <TextInput id="hours" inputMode="decimal" value={hours} onChange={(event) => setHours(event.target.value)} />
        </Field>
        <Field label="Months in the year" htmlFor="months">
          <TextInput id="months" inputMode="numeric" value={months} onChange={(event) => setMonths(event.target.value)} />
        </Field>
      </div>
      <Field label="Note" htmlFor="ho-note">
        <TextInput id="ho-note" value={notes} onChange={(event) => setNotes(event.target.value)} />
      </Field>
      <p className="mt-3 text-sm">
        {monthly === 0 ? (
          'The flat rate is not available below 25 hours a month.'
        ) : (
          <>
            {formatGbp(monthly)} a month · <strong className="tabular-nums">{formatGbp(annual)}</strong> for {year}
          </>
        )}
      </p>
      <Button
        className="mt-3"
        disabled={annual === 0}
        onClick={() => onAdd({ id: uid('ho'), taxYear: year, hoursPerMonth: hoursNumber, months: monthCount, notes })}
      >
        Add claim for {year}
      </Button>
      {existing.length > 0 ? (
        <ul className="mt-3 space-y-1 text-sm">
          {existing.map((claim) => (
            <li key={claim.id} className="flex items-center justify-between gap-2">
              <span>
                {claim.hoursPerMonth} hrs × {claim.months} months · {formatGbp(homeOfficeAnnualPence(claim.hoursPerMonth, claim.months))}
              </span>
              <button type="button" className="text-clay" onClick={() => onDelete(claim.id)}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}

function ExpenseForm({ onAdd }: { onAdd: (expense: Expense) => void }) {
  const [date, setDate] = useState('2026-03-15')
  const [category, setCategory] = useState<CategoryId>('office')
  const [supplier, setSupplier] = useState('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState(0)
  const [vat, setVat] = useState(0)
  const [allowable, setAllowable] = useState(true)
  const selected = categoryById(category)
  return (
    <section className="mt-4 rounded-2xl border border-line bg-card p-4">
      <h2 className="font-display text-2xl">Add an expense</h2>
      <p className="mt-1 text-sm text-muted">{selected.hint}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Date" htmlFor="ex-date">
          <UkDateField id="ex-date" value={date} onChange={setDate} />
        </Field>
        <Field label="Category" htmlFor="ex-cat">
          <SelectInput id="ex-cat" value={category} onChange={(event) => setCategory(event.target.value as CategoryId)}>
            {CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label} · box {item.sa103Box}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Supplier" htmlFor="ex-supplier">
          <TextInput id="ex-supplier" value={supplier} onChange={(event) => setSupplier(event.target.value)} />
        </Field>
        <Field label="Description" htmlFor="ex-desc">
          <TextInput id="ex-desc" value={description} onChange={(event) => setDescription(event.target.value)} />
        </Field>
        <Field label="Amount to claim £" htmlFor="ex-amount" hint="If you are VAT registered, enter the net. If you are not, enter what you paid.">
          <PoundsField id="ex-amount" value={amount} onChange={setAmount} />
        </Field>
        <Field label="VAT in that amount £" htmlFor="ex-vat" hint="Recorded for your accountant. It does not change the claim.">
          <PoundsField id="ex-vat" value={vat} onChange={setVat} />
        </Field>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={allowable} onChange={(event) => setAllowable(event.target.checked)} />
        Allowable against profit
      </label>
      <Button
        className="mt-3"
        onClick={() => {
          if (!description.trim() && !supplier.trim()) return
          onAdd({
            id: uid('ex'),
            date,
            category,
            supplier,
            description,
            amountPounds: amount,
            vatPounds: vat,
            allowable,
          })
          setDescription('')
          setSupplier('')
          setAmount(0)
          setVat(0)
        }}
      >
        Add expense
      </Button>
    </section>
  )
}

function ImportCsv({ onImport }: { onImport: (items: Expense[]) => void }) {
  const [errors, setErrors] = useState<string[]>([])
  const [ready, setReady] = useState<Expense[]>([])
  return (
    <details className="mt-4 rounded-2xl border border-line bg-card p-4">
      <summary className="cursor-pointer font-medium">Import a CSV</summary>
      <p className="mt-2 text-sm text-muted">
        Columns: date, category, supplier, description, amount, vat, allowable. Dates can be DD/MM/YYYY.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button tone="secondary" onClick={() => downloadText('keel-expenses-template.csv', `\uFEFF${EXPENSE_CSV_TEMPLATE}`, 'text/csv;charset=utf-8')}>
          Download a template
        </Button>
        <label className="inline-flex cursor-pointer items-center rounded-full border border-line bg-sheet px-4 py-2 text-sm">
          Choose CSV
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={async (event) => {
              const file = event.target.files?.[0]
              if (!file) return
              const parsed = parseExpenseCsv(await file.text())
              setErrors(parsed.errors)
              setReady(parsed.rows.map((row) => ({ ...row, id: uid('ex') })))
            }}
          />
        </label>
        <Button disabled={ready.length === 0} onClick={() => { onImport(ready); setReady([]) }}>
          Import {ready.length || ''}
        </Button>
      </div>
      {errors.length > 0 ? (
        <ul className="mt-3 list-disc pl-5 text-sm text-clay">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}
    </details>
  )
}
