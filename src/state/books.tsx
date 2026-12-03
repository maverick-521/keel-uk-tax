import { useEffect, useRef, useState, type ReactNode } from 'react'
import { emptyBooks, isPristine } from '../lib/books.ts'
import { createDemoBooks } from '../lib/demo.ts'
import { uid } from '../lib/id.ts'
import { addDays, todayIso } from '../lib/dates.ts'
import { formatInvoiceNumber } from '../lib/status.ts'
import { loadIdb, loadLocal, pickNewer, saveIdb, saveLocal } from '../lib/storage.ts'
import type {
  Books,
  BusinessProfile,
  Expense,
  HomeOfficeClaim,
  Invoice,
  InvoiceStatus,
  MileageTrip,
  TaxYearId,
  YearProfile,
} from '../lib/types.ts'
import { createContext, useContext } from 'react'

type Patch = (current: Books) => Books

type Action = { type: 'hydrate'; books: Books } | { type: 'patch'; fn: Patch }

function reducer(state: Books, action: Action): Books {
  if (action.type === 'hydrate') return action.books
  const next = action.fn(state)
  if (next === state) return state
  return { ...next, updatedAt: new Date().toISOString() }
}

interface BooksApi {
  books: Books
  ready: boolean
  saveError: string | null
  demoSkipped: boolean
  patch: (fn: Patch) => void
  setTaxYear: (year: TaxYearId) => void
  setBasis: (basis: Books['basis']) => void
  updateProfile: (patch: Partial<BusinessProfile>) => void
  updateYear: (year: TaxYearId, patch: Partial<YearProfile>) => void
  saveInvoice: (invoice: Invoice) => void
  deleteInvoice: (id: string) => boolean
  duplicateInvoice: (id: string) => Invoice | null
  setInvoiceStatus: (id: string, status: InvoiceStatus) => void
  addExpenses: (items: Expense[]) => void
  deleteExpense: (id: string) => void
  addMileage: (trip: MileageTrip) => void
  deleteMileage: (id: string) => void
  addHomeOffice: (claim: HomeOfficeClaim) => void
  deleteHomeOffice: (id: string) => void
  loadDemo: () => void
  clearData: () => void
  replaceBooks: (next: Books) => void
}

const BooksContext = createContext<BooksApi | null>(null)

function upsertClient(books: Books, invoice: Invoice): Books['clients'] {
  const name = invoice.clientName.trim()
  if (!name) return books.clients
  const existing = books.clients.find((client) => client.name.toLowerCase() === name.toLowerCase())
  if (!existing) {
    return [
      ...books.clients,
      { id: invoice.clientId || uid('cli'), name, email: invoice.clientEmail, addressLines: invoice.clientAddress },
    ]
  }
  return books.clients.map((client) =>
    client.id === existing.id
      ? {
          ...client,
          email: invoice.clientEmail || client.email,
          addressLines: invoice.clientAddress.some((line) => line.trim()) ? invoice.clientAddress : client.addressLines,
        }
      : client,
  )
}

export function BooksProvider({ children }: { children: ReactNode }) {
  const [books, dispatch] = useStateReducer()
  const [ready, setReady] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [demoSkipped, setDemoSkipped] = useState(false)
  const dirty = useRef(false)

  const patch = (fn: Patch) => {
    dirty.current = true
    dispatch({ type: 'patch', fn })
  }

  useEffect(() => {
    let live = true
    loadIdb()
      .then((stored) => {
        if (!live || dirty.current) return
        let next = pickNewer(loadLocal(), stored) ?? emptyBooks()
        const demo = wantsDemo()
        if (demo && isPristine(next)) next = { ...createDemoBooks(), updatedAt: new Date().toISOString() }
        if (demo && !isPristine(next) && !next.demoLoaded) setDemoSkipped(true)
        dispatch({ type: 'hydrate', books: next })
      })
      .finally(() => {
        if (live) setReady(true)
      })
    return () => {
      live = false
    }
  }, [])

  useEffect(() => {
    const onHash = () => {
      if (!wantsDemo()) return
      patch((current) => {
        if (!isPristine(current)) {
          if (!current.demoLoaded) setDemoSkipped(true)
          return current
        }
        return { ...createDemoBooks(), updatedAt: new Date().toISOString() }
      })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (!ready) return
    try {
      saveLocal(books)
      setSaveError(null)
    } catch {
      setSaveError('This browser blocked local storage. Export a backup before you close the tab.')
    }
    saveIdb(books).catch(() => {
      setSaveError('IndexedDB could not save. A localStorage copy is still on this device.')
    })
  }, [books, ready])

  const api: BooksApi = {
    books,
    ready,
    saveError,
    demoSkipped,
    patch,
    setTaxYear: (year) => patch((current) => ({ ...current, activeTaxYear: year })),
    setBasis: (basis) => patch((current) => ({ ...current, basis })),
    updateProfile: (profile) => patch((current) => ({ ...current, profile: { ...current.profile, ...profile } })),
    updateYear: (year, profile) =>
      patch((current) => ({
        ...current,
        yearProfiles: { ...current.yearProfiles, [year]: { ...current.yearProfiles[year], ...profile } },
      })),
    saveInvoice: (invoice) =>
      patch((current) => {
        const exists = current.invoices.some((item) => item.id === invoice.id)
        return {
          ...current,
          invoiceSeq: Math.max(current.invoiceSeq, invoice.seq),
          invoices: exists ? current.invoices.map((item) => (item.id === invoice.id ? invoice : item)) : [invoice, ...current.invoices],
          clients: upsertClient(current, invoice),
        }
      }),
    deleteInvoice: (id) => {
      if (!window.confirm('Delete this invoice from this device?')) return false
      patch((current) => ({ ...current, invoices: current.invoices.filter((item) => item.id !== id) }))
      return true
    },
    duplicateInvoice: (id) => {
      const source = books.invoices.find((item) => item.id === id)
      if (!source) return null
      const seq = books.invoiceSeq + 1
      const issue = todayIso()
      const copy: Invoice = {
        ...source,
        id: uid('inv'),
        seq,
        number: formatInvoiceNumber(books.profile.invoicePrefix, seq, issue),
        issueDate: issue,
        taxPoint: issue,
        dueDate: addDays(issue, books.profile.paymentTermsDays),
        status: 'draft',
        paidDate: '',
        lines: source.lines.map((line) => ({ ...line, id: uid('line') })),
        notes: source.notes,
      }
      patch((current) => ({
        ...current,
        invoiceSeq: Math.max(current.invoiceSeq, seq),
        invoices: [copy, ...current.invoices],
      }))
      return copy
    },
    setInvoiceStatus: (id, status) =>
      patch((current) => ({
        ...current,
        invoices: current.invoices.map((item) => {
          if (item.id !== id) return item
          if (status === 'paid') return { ...item, status, paidDate: item.paidDate || todayIso() }
          return { ...item, status, paidDate: '' }
        }),
      })),
    addExpenses: (items) => patch((current) => ({ ...current, expenses: [...items, ...current.expenses] })),
    deleteExpense: (id) => patch((current) => ({ ...current, expenses: current.expenses.filter((item) => item.id !== id) })),
    addMileage: (trip) => patch((current) => ({ ...current, mileage: [trip, ...current.mileage] })),
    deleteMileage: (id) => patch((current) => ({ ...current, mileage: current.mileage.filter((item) => item.id !== id) })),
    addHomeOffice: (claim) => patch((current) => ({ ...current, homeOffice: [claim, ...current.homeOffice] })),
    deleteHomeOffice: (id) =>
      patch((current) => ({ ...current, homeOffice: current.homeOffice.filter((item) => item.id !== id) })),
    loadDemo: () => {
      if (!isPristine(books) && !books.demoLoaded) {
        const ok = window.confirm('Replace the invoices and expenses stored in this browser with the Northline Studio demo?')
        if (!ok) return
      }
      patch(() => createDemoBooks())
    },
    clearData: () => {
      const ok = window.confirm('Remove all books from this browser? Export a JSON backup first if you still need them.')
      if (!ok) return
      patch(() => emptyBooks())
    },
    replaceBooks: (next) => patch(() => next),
  }

  return <BooksContext.Provider value={api}>{children}</BooksContext.Provider>
}

function wantsDemo(): boolean {
  if (new URLSearchParams(window.location.search).get('demo') === '1') return true
  const hash = window.location.hash
  const queryAt = hash.indexOf('?')
  if (queryAt === -1) return false
  return new URLSearchParams(hash.slice(queryAt + 1)).get('demo') === '1'
}

function useStateReducer(): [Books, (action: Action) => void] {
  const [books, setBooks] = useState<Books>(() => loadLocal() ?? emptyBooks())
  const dispatch = (action: Action) => setBooks((current) => reducer(current, action))
  return [books, dispatch]
}

export function useBooks(): BooksApi {
  const value = useContext(BooksContext)
  if (!value) throw new Error('useBooks must be used inside BooksProvider')
  return value
}
