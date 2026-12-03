import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { formatUkDate } from '../lib/dates.ts'
import { formatGbp } from '../lib/money.ts'
import { displayStatus } from '../lib/status.ts'
import type { InvoiceStatus } from '../lib/types.ts'
import { invoiceTotals } from '../lib/vat.ts'
import { useBooks } from '../state/books.tsx'
import { Badge, Button, PageHeader, TextInput } from '../components/ui.tsx'

const FILTERS: Array<InvoiceStatus | 'all'> = ['all', 'draft', 'sent', 'paid', 'overdue']

export function InvoicesPage() {
  const { books, duplicateInvoice, setInvoiceStatus, deleteInvoice } = useBooks()
  const navigate = useNavigate()
  const [status, setStatus] = useState<InvoiceStatus | 'all'>('all')
  const [query, setQuery] = useState('')
  const rows = useMemo(() => {
    return books.invoices
      .map((invoice) => ({ invoice, status: displayStatus(invoice), money: invoiceTotals(invoice) }))
      .filter((row) => (status === 'all' ? true : row.status === status))
      .filter((row) => {
        const hay = `${row.invoice.number} ${row.invoice.clientName}`.toLowerCase()
        return hay.includes(query.trim().toLowerCase())
      })
      .sort((a, b) => b.invoice.issueDate.localeCompare(a.invoice.issueDate) || b.invoice.number.localeCompare(a.invoice.number))
  }, [books.invoices, query, status])

  return (
    <div>
      <PageHeader
        eyebrow="Sales"
        title="Invoices"
        lede="Numbered in pounds, with UK dates. Turnover for the estimate uses the net amount, on the cash or accruals basis you pick."
        actions={
          <Link to="/app/invoices/new">
            <Button>New invoice</Button>
          </Link>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setStatus(item)}
            className={`rounded-full px-3 py-1 text-sm ${status === item ? 'bg-pine text-white' : 'bg-card text-muted ring-1 ring-line'}`}
          >
            {item === 'all' ? 'All' : item[0].toUpperCase() + item.slice(1)}
          </button>
        ))}
        <TextInput
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search number or client"
          aria-label="Search invoices"
          className="max-w-xs"
        />
      </div>
      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-card p-8 text-sm text-muted">
          No invoices match. Create one, or load the demo from the sidebar.
        </div>
      ) : (
        <div className="min-w-0 max-w-full overflow-x-auto rounded-2xl border border-line bg-card">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-[0.12em] text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Invoice</th>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Issued</th>
                <th className="px-4 py-3 font-medium">Due</th>
                <th className="px-4 py-3 text-right font-medium">Net</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium"> </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ invoice, status: rowStatus, money }) => (
                <tr key={invoice.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">
                    <Link to={`/app/invoices/${invoice.id}`} className="font-medium hover:text-pine">
                      {invoice.number}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{invoice.clientName || '—'}</td>
                  <td className="px-4 py-3 tabular-nums">{formatUkDate(invoice.issueDate)}</td>
                  <td className="px-4 py-3 tabular-nums">{formatUkDate(invoice.dueDate)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatGbp(money.netPence)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatGbp(money.grossPence)}</td>
                  <td className="px-4 py-3">
                    <Badge status={rowStatus} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-2">
                      {rowStatus !== 'paid' ? (
                        <button type="button" className="text-pine" onClick={() => setInvoiceStatus(invoice.id, 'paid')}>
                          Mark paid
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="text-ink"
                        onClick={() => {
                          const copy = duplicateInvoice(invoice.id)
                          if (copy) navigate(`/app/invoices/${copy.id}`)
                        }}
                      >
                        Duplicate
                      </button>
                      <button type="button" className="text-clay" onClick={() => deleteInvoice(invoice.id)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
