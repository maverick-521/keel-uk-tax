import type { TaxYearId } from './types.ts'

export interface TaxYearRange {
  id: TaxYearId
  label: string
  start: string
  end: string
  deadline: string
  poaSecond: string
}

export const TAX_YEARS: Record<TaxYearId, TaxYearRange> = {
  '2025/26': {
    id: '2025/26',
    label: '2025/26',
    start: '2025-04-06',
    end: '2026-04-05',
    deadline: '2027-01-31',
    poaSecond: '2027-07-31',
  },
  '2026/27': {
    id: '2026/27',
    label: '2026/27',
    start: '2026-04-06',
    end: '2027-04-05',
    deadline: '2028-01-31',
    poaSecond: '2028-07-31',
  },
}

export const TAX_YEAR_IDS: TaxYearId[] = ['2025/26', '2026/27']

/** Until 31 January 2027 the return in front of people is 2025/26. */
export function defaultActiveTaxYear(today = new Date()): TaxYearId {
  const iso = todayIso(today)
  if (iso <= '2027-01-31') return '2025/26'
  return '2026/27'
}

export function todayIso(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function formatUkDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return ''
  return `${match[3]}/${match[2]}/${match[1]}`
}

export function isRealDate(iso: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return false
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

export function parseUkOrIsoDate(raw: string): string | null {
  const s = raw.trim()
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (iso && isRealDate(s)) return s
  const uk = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s)
  if (!uk) return null
  const candidate = `${uk[3]}-${uk[2].padStart(2, '0')}-${uk[1].padStart(2, '0')}`
  return isRealDate(candidate) ? candidate : null
}

export function addDays(iso: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return iso
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  dt.setUTCDate(dt.getUTCDate() + days)
  return dt.toISOString().slice(0, 10)
}

export function daysUntil(iso: string, today = todayIso()): number {
  const a = Date.parse(`${today}T00:00:00Z`)
  const b = Date.parse(`${iso}T00:00:00Z`)
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0
  return Math.round((b - a) / 86_400_000)
}

export function inTaxYear(iso: string, year: TaxYearId): boolean {
  const range = TAX_YEARS[year]
  return iso >= range.start && iso <= range.end
}

export function taxYearForDate(iso: string): TaxYearId | null {
  for (const year of TAX_YEAR_IDS) {
    if (inTaxYear(iso, year)) return year
  }
  return null
}
