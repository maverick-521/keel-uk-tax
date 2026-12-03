import { describe, expect, it } from 'vitest'
import type { Invoice } from './types.ts'
import { invoiceTotals, lineTotals } from './vat.ts'

function invoice(vatRegistered: boolean, lines: Invoice['lines']): Invoice {
  return {
    id: 'inv',
    seq: 1,
    number: 'INV-2026-001',
    clientId: '',
    clientName: 'Client',
    clientEmail: '',
    clientAddress: [],
    issueDate: '2026-04-06',
    dueDate: '2026-04-20',
    taxPoint: '2026-04-06',
    status: 'sent',
    paidDate: '',
    lines,
    notes: '',
    paymentTerms: 'Due within 14 days',
    vatRegistered,
  }
}

describe('VAT', () => {
  it('calculates 20%, 5% and 0%', () => {
    expect(lineTotals(1, 100, 'standard')).toEqual({ netPence: 10_000, vatPence: 2_000, grossPence: 12_000 })
    expect(lineTotals(1, 100, 'reduced')).toEqual({ netPence: 10_000, vatPence: 500, grossPence: 10_500 })
    expect(lineTotals(1, 100, 'zero')).toEqual({ netPence: 10_000, vatPence: 0, grossPence: 10_000 })
  })

  it('adds no VAT when the trader is not registered', () => {
    expect(lineTotals(1, 100, null)).toEqual({ netPence: 10_000, vatPence: 0, grossPence: 10_000 })
    const mixed = invoice(false, [
      { id: 'a', description: 'A', quantity: 1, unitPounds: 100, vatRate: 'standard' },
      { id: 'b', description: 'B', quantity: 1, unitPounds: 100, vatRate: 'reduced' },
    ])
    expect(invoiceTotals(mixed).vatPence).toBe(0)
    expect(invoiceTotals(mixed).grossPence).toBe(20_000)
  })

  it('rounds VAT to the nearest penny', () => {
    expect(lineTotals(1, 99.99, 'standard').vatPence).toBe(2_000)
    expect(lineTotals(1, 10.01, 'standard').vatPence).toBe(200)
    expect(lineTotals(1, 0.1, 'reduced').vatPence).toBe(1)
  })

  it('handles quantity and mixed rates on one invoice', () => {
    expect(lineTotals(2.5, 40, 'standard')).toEqual({ netPence: 10_000, vatPence: 2_000, grossPence: 12_000 })
    const mixed = invoice(true, [
      { id: 'a', description: 'Standard', quantity: 1, unitPounds: 100, vatRate: 'standard' },
      { id: 'b', description: 'Reduced', quantity: 1, unitPounds: 100, vatRate: 'reduced' },
      { id: 'c', description: 'Zero', quantity: 1, unitPounds: 50, vatRate: 'zero' },
    ])
    expect(invoiceTotals(mixed)).toEqual({ netPence: 25_000, vatPence: 2_500, grossPence: 27_500 })
  })
})
