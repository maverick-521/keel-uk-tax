import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { InvoiceSheet } from '../components/InvoiceSheet.tsx'
import { Button, Field, PageHeader, PoundsField, SelectInput, TextArea, TextInput, UkDateField } from '../components/ui.tsx'
import { addDays } from '../lib/dates.ts'
import { uid } from '../lib/id.ts'
import { presentInvoice } from '../lib/invoiceView.ts'
import { formatInvoiceNumber, paymentTermsLabel } from '../lib/status.ts'
import type { Invoice, InvoiceLine, InvoiceStatus, VatRateCode } from '../lib/types.ts'
import { useBooks } from '../state/books.tsx'

const TERM_OPTIONS = [0, 7, 14, 30, 45]

function blankInvoice(books: ReturnType<typeof useBooks>['books']): Invoice {
  const seq = books.invoiceSeq + 1
  const issue = new Date()
  const iso = `${issue.getFullYear()}-${String(issue.getMonth() + 1).padStart(2, '0')}-${String(issue.getDate()).padStart(2, '0')}`
  return {
    id: uid('inv'),
    seq,
    number: formatInvoiceNumber(books.profile.invoicePrefix, seq, iso),
    clientId: '',
    clientName: '',
    clientEmail: '',
    clientAddress: ['', ''],
    issueDate: iso,
    dueDate: addDays(iso, books.profile.paymentTermsDays),
    taxPoint: iso,
    status: 'draft',
    paidDate: '',
    lines: [
      {
        id: uid('line'),
        description: '',
        quantity: 1,
        unitPounds: 0,
        vatRate: books.profile.vatRegistered ? books.profile.defaultVatRate : 'zero',
      },
    ],
    notes: '',
    paymentTerms: paymentTermsLabel(books.profile.paymentTermsDays),
    vatRegistered: books.profile.vatRegistered,
  }
}

export function InvoiceEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { books, saveInvoice, deleteInvoice, duplicateInvoice } = useBooks()
  const existing = id ? books.invoices.find((invoice) => invoice.id === id) : undefined
  const [draft, setDraft] = useState<Invoice>(() => existing ?? blankInvoice(books))
  const [numberTouched, setNumberTouched] = useState(Boolean(existing))
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')
  const [pane, setPane] = useState<'paper' | 'pdf'>('paper')
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const view = presentInvoice(draft, books.profile, books.demoLoaded)
  const pdfKey = JSON.stringify([pane, draft, books.demoLoaded, books.profile])

  useEffect(() => {
    if (id && existing && draft.id !== id) setDraft(structuredClone(existing))
  }, [id, existing, draft.id])

  useEffect(() => {
    if (pane !== 'pdf') return
    let cancelled = false
    let objectUrl = ''
    void import('../lib/pdf.ts')
      .then(({ invoicePdfBlob }) => {
        if (cancelled) return null
        const blob = invoicePdfBlob(presentInvoice(draft, books.profile, books.demoLoaded))
        objectUrl = URL.createObjectURL(blob)
        if (cancelled) {
          URL.revokeObjectURL(objectUrl)
          return null
        }
        setPdfUrl(objectUrl)
        return objectUrl
      })
      .catch(() => {
        if (!cancelled) setError('The PDF could not be built in this browser.')
      })
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
    // pdfKey is the snapshot of the invoice the blob was built from.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfKey])

  if (id && !existing && draft.id !== id) {
    return (
      <div>
        <p>That invoice is not on this device.</p>
        <Link to="/app/invoices" className="text-pine">
          Back to invoices
        </Link>
      </div>
    )
  }

  const update = (patch: Partial<Invoice>) => setDraft((current) => ({ ...current, ...patch }))

  const setIssueDate = (iso: string) => {
    setDraft((current) => ({
      ...current,
      issueDate: iso,
      taxPoint: iso,
      dueDate: addDays(iso, termDays(current.paymentTerms)),
      number: numberTouched ? current.number : formatInvoiceNumber(books.profile.invoicePrefix, current.seq, iso),
    }))
  }

  const setTerms = (days: number) => {
    setDraft((current) => ({
      ...current,
      paymentTerms: paymentTermsLabel(days),
      dueDate: addDays(current.issueDate, days),
    }))
  }

  const updateLine = (lineId: string, patch: Partial<InvoiceLine>) => {
    setDraft((current) => ({
      ...current,
      lines: current.lines.map((line) => (line.id === lineId ? { ...line, ...patch } : line)),
    }))
  }

  return (
    <div>
      <PageHeader
        eyebrow={id ? 'Edit invoice' : 'New invoice'}
        title={draft.number || 'Invoice'}
        lede="The paper preview matches the PDF. Dates stay in DD/MM/YYYY."
        actions={
          <>
            <Button
              onClick={() => {
                if (!draft.clientName.trim()) {
                  setError('Add a client name before saving.')
                  setSaved('')
                  return
                }
                saveInvoice({ ...draft, clientName: draft.clientName.trim() })
                setError('')
                setSaved('Saved on this device.')
                if (!id) navigate(`/app/invoices/${draft.id}`)
              }}
            >
              Save
            </Button>
            <Button
              tone="secondary"
              onClick={() => {
                void import('../lib/pdf.ts').then(({ downloadInvoicePdf }) => downloadInvoicePdf(view))
              }}
            >
              Download PDF
            </Button>
            <Button tone="ghost" className="no-print" onClick={() => window.print()}>
              Print
            </Button>
          </>
        }
      />
      {error ? <p className="mb-4 text-sm text-clay">{error}</p> : null}
      {saved ? <p className="mb-4 text-sm text-pine">{saved}</p> : null}
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <form
          className="no-print min-w-0 space-y-4 rounded-2xl border border-line bg-card p-4 sm:p-5"
          onSubmit={(event) => event.preventDefault()}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Invoice number" htmlFor="number">
              <TextInput
                id="number"
                value={draft.number}
                onChange={(event) => {
                  setNumberTouched(true)
                  update({ number: event.target.value })
                }}
              />
            </Field>
            <Field label="Status" htmlFor="status">
              <SelectInput
                id="status"
                value={draft.status}
                onChange={(event) => {
                  const status = event.target.value as InvoiceStatus
                  update({ status, paidDate: status === 'paid' ? draft.paidDate || draft.issueDate : '' })
                }}
              >
                <option value="draft">Draft</option>
                <option value="sent">Sent</option>
                <option value="paid">Paid</option>
                <option value="overdue">Overdue</option>
              </SelectInput>
            </Field>
          </div>
          <Field label="Saved client" htmlFor="client-picker" hint="Fills the bill-to lines. You can still edit them.">
            <SelectInput
              id="client-picker"
              value=""
              onChange={(event) => {
                const client = books.clients.find((item) => item.id === event.target.value)
                if (!client) return
                update({
                  clientId: client.id,
                  clientName: client.name,
                  clientEmail: client.email,
                  clientAddress: client.addressLines.length ? client.addressLines : [''],
                })
              }}
            >
              <option value="">Choose a client</option>
              {books.clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </SelectInput>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Client" htmlFor="client">
              <TextInput id="client" value={draft.clientName} onChange={(event) => update({ clientName: event.target.value })} />
            </Field>
            <Field label="Client email" htmlFor="email">
              <TextInput id="email" type="email" value={draft.clientEmail} onChange={(event) => update({ clientEmail: event.target.value })} />
            </Field>
          </div>
          <Field label="Client address" htmlFor="address" hint="One line each.">
            <TextArea
              id="address"
              value={draft.clientAddress.join('\n')}
              onChange={(event) => update({ clientAddress: event.target.value.split('\n') })}
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Invoice date" htmlFor="issued">
              <UkDateField id="issued" value={draft.issueDate} onChange={setIssueDate} />
            </Field>
            <Field label="Tax point" htmlFor="taxpoint">
              <UkDateField id="taxpoint" value={draft.taxPoint} onChange={(iso) => update({ taxPoint: iso })} />
            </Field>
            <Field label="Due date" htmlFor="due">
              <UkDateField id="due" value={draft.dueDate} onChange={(iso) => update({ dueDate: iso })} />
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Payment terms" htmlFor="terms">
              <SelectInput id="terms" value={termDays(draft.paymentTerms)} onChange={(event) => setTerms(Number(event.target.value))}>
                {TERM_OPTIONS.map((days) => (
                  <option key={days} value={days}>
                    {paymentTermsLabel(days)}
                  </option>
                ))}
              </SelectInput>
            </Field>
            <Field label="VAT" htmlFor="vat" hint={draft.vatRegistered ? 'Each line can use 20%, 5% or 0%.' : 'Not VAT registered. Totals have no VAT.'}>
              <SelectInput
                id="vat"
                value={draft.vatRegistered ? 'yes' : 'no'}
                onChange={(event) => update({ vatRegistered: event.target.value === 'yes' })}
              >
                <option value="no">Not VAT registered</option>
                <option value="yes">Charge VAT</option>
              </SelectInput>
            </Field>
          </div>
          {draft.status === 'paid' ? (
            <Field label="Date paid" htmlFor="paid">
              <UkDateField id="paid" value={draft.paidDate || draft.issueDate} onChange={(iso) => update({ paidDate: iso })} />
            </Field>
          ) : null}

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-medium">Lines</h2>
              <Button
                tone="secondary"
                onClick={() =>
                  update({
                    lines: [
                      ...draft.lines,
                      {
                        id: uid('line'),
                        description: '',
                        quantity: 1,
                        unitPounds: 0,
                        vatRate: draft.vatRegistered ? books.profile.defaultVatRate : 'zero',
                      },
                    ],
                  })
                }
              >
                Add line
              </Button>
            </div>
            {draft.lines.map((line, index) => (
              <div key={line.id} className="grid gap-2 rounded-xl border border-line bg-sheet p-3 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <Field label={index === 0 ? 'Description' : 'Description'} htmlFor={`desc-${line.id}`}>
                    <TextInput
                      id={`desc-${line.id}`}
                      value={line.description}
                      onChange={(event) => updateLine(line.id, { description: event.target.value })}
                    />
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field label="Qty" htmlFor={`qty-${line.id}`}>
                    <TextInput
                      id={`qty-${line.id}`}
                      inputMode="decimal"
                      value={String(line.quantity)}
                      onChange={(event) => updateLine(line.id, { quantity: Number(event.target.value) || 0 })}
                    />
                  </Field>
                </div>
                <div className="sm:col-span-3">
                  <Field label="Unit price £" htmlFor={`unit-${line.id}`}>
                    <PoundsField id={`unit-${line.id}`} value={line.unitPounds} onChange={(unitPounds) => updateLine(line.id, { unitPounds })} />
                  </Field>
                </div>
                {draft.vatRegistered ? (
                  <div className="sm:col-span-2">
                    <Field label="VAT" htmlFor={`rate-${line.id}`}>
                      <SelectInput
                        id={`rate-${line.id}`}
                        value={line.vatRate}
                        onChange={(event) => updateLine(line.id, { vatRate: event.target.value as VatRateCode })}
                      >
                        <option value="standard">20%</option>
                        <option value="reduced">5%</option>
                        <option value="zero">0%</option>
                      </SelectInput>
                    </Field>
                  </div>
                ) : null}
                {draft.lines.length > 1 ? (
                  <div className="sm:col-span-12">
                    <button type="button" className="text-sm text-clay" onClick={() => update({ lines: draft.lines.filter((item) => item.id !== line.id) })}>
                      Remove line
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
          <Field label="Notes" htmlFor="notes">
            <TextArea id="notes" value={draft.notes} onChange={(event) => update({ notes: event.target.value })} />
          </Field>
          {id ? (
            <div className="flex flex-wrap gap-2">
              <Button
                tone="secondary"
                onClick={() => {
                  const copy = duplicateInvoice(draft.id)
                  if (copy) navigate(`/app/invoices/${copy.id}`)
                }}
              >
                Duplicate
              </Button>
              <Button
                tone="danger"
                onClick={() => {
                  if (deleteInvoice(draft.id)) navigate('/app/invoices')
                }}
              >
                Delete
              </Button>
            </div>
          ) : null}
          <p className="text-xs text-muted">
            Bank details, UTR and VAT number come from{' '}
            <Link to="/app/settings" className="underline">
              business details
            </Link>
            .
          </p>
        </form>
        <div className="min-w-0 space-y-3 xl:sticky xl:top-4">
          <div className="no-print flex gap-2">
            <Button tone={pane === 'paper' ? 'primary' : 'secondary'} onClick={() => setPane('paper')}>
              Paper
            </Button>
            <Button tone={pane === 'pdf' ? 'primary' : 'secondary'} onClick={() => setPane('pdf')}>
              PDF preview
            </Button>
          </div>
          {pane === 'paper' ? (
            <InvoiceSheet view={view} />
          ) : pdfUrl ? (
            <iframe title="PDF preview" src={pdfUrl} className="h-[760px] w-full rounded-xl border border-line bg-white" />
          ) : (
            <p className="text-sm text-muted">Preparing the PDF…</p>
          )}
        </div>
      </div>
    </div>
  )
}

export function InvoiceEditorRoute() {
  const { id } = useParams()
  return <InvoiceEditor key={id ?? 'new'} />
}

function termDays(label: string): number {
  if (label.toLowerCase().includes('receipt')) return 0
  const match = /(\d+)/.exec(label)
  return match ? Number(match[1]) : 14
}
