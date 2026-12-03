/** Integer pence, so tax and invoice totals do not drift through binary floats. */

export function toPence(pounds: number): number {
  if (!Number.isFinite(pounds)) return 0
  return Math.round(pounds * 100)
}

/** Drop leftover pence. Self Assessment boxes are whole pounds. */
export function wholePounds(pence: number): number {
  if (!Number.isFinite(pence)) return 0
  return Math.trunc(pence / 100)
}

/**
 * Apply a rate in basis points (20% = 2000) to an integer amount.
 * Half a penny rounds away from zero.
 */
export function applyBps(amount: number, bps: number): number {
  if (!Number.isFinite(amount) || !Number.isFinite(bps)) return 0
  const negative = amount < 0
  const num = Math.abs(Math.trunc(amount)) * Math.trunc(bps)
  const rounded = Math.floor((num + 5000) / 10000)
  return negative ? -rounded : rounded
}

/**
 * HMRC rounds a final tax figure to the nearest pound.
 * 50p or less is ignored; more than 50p rounds up.
 */
export function roundHmrcPounds(pence: number): number {
  if (!Number.isFinite(pence)) return 0
  const negative = pence < 0
  const abs = Math.abs(Math.trunc(pence))
  const pounds = Math.floor(abs / 100)
  const rem = abs % 100
  const rounded = rem > 50 ? pounds + 1 : pounds
  return negative ? -rounded : rounded
}

export function formatGbp(pence: number): string {
  const negative = pence < 0
  const abs = Math.abs(Math.trunc(pence))
  const pounds = Math.floor(abs / 100)
  const rem = abs % 100
  const grouped = pounds.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${negative ? '−' : ''}£${grouped}.${String(rem).padStart(2, '0')}`
}

export function formatAmount(pence: number): string {
  const negative = pence < 0
  const abs = Math.abs(Math.trunc(pence))
  const pounds = Math.floor(abs / 100)
  const rem = abs % 100
  return `${negative ? '-' : ''}${pounds}.${String(rem).padStart(2, '0')}`
}

export function parsePounds(raw: string): number {
  const cleaned = raw.replace(/£/g, '').replace(/,/g, '').trim()
  if (!cleaned || cleaned === '.') return 0
  const n = Number(cleaned)
  if (!Number.isFinite(n)) return 0
  return Math.round(n * 100) / 100
}

export function formatSortCode(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 6)
  if (digits.length <= 2) return digits
  if (digits.length <= 4) return `${digits.slice(0, 2)}-${digits.slice(2)}`
  return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`
}

export function formatAccountNumber(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 8)
}
