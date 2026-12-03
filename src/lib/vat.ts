import { applyBps } from './money.ts'
import type { Invoice, VatRateCode } from './types.ts'

export const VAT_BPS: Record<VatRateCode, number> = {
  standard: 2000,
  reduced: 500,
  zero: 0,
}

export const VAT_LABEL: Record<VatRateCode, string> = {
  standard: '20%',
  reduced: '5%',
  zero: '0%',
}

export interface LineMoney {
  netPence: number
  vatPence: number
  grossPence: number
}

/** `rate` null means the trader is not VAT registered, so nothing is added. */
export function lineTotals(quantity: number, unitPounds: number, rate: VatRateCode | null): LineMoney {
  const qtyMilli = Number.isFinite(quantity) ? Math.round(quantity * 1000) : 0
  const unitPence = Number.isFinite(unitPounds) ? Math.round(unitPounds * 100) : 0
  const netPence = Math.round((qtyMilli * unitPence) / 1000)
  const vatPence = rate == null ? 0 : applyBps(netPence, VAT_BPS[rate])
  return { netPence, vatPence, grossPence: netPence + vatPence }
}

export function invoiceTotals(invoice: Pick<Invoice, 'vatRegistered' | 'lines'>): LineMoney {
  return invoice.lines.reduce<LineMoney>(
    (sum, line) => {
      const part = lineTotals(line.quantity, line.unitPounds, invoice.vatRegistered ? line.vatRate : null)
      return {
        netPence: sum.netPence + part.netPence,
        vatPence: sum.vatPence + part.vatPence,
        grossPence: sum.grossPence + part.grossPence,
      }
    },
    { netPence: 0, vatPence: 0, grossPence: 0 },
  )
}
