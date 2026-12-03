import { matchCategory } from './categories.ts'
import { parseUkOrIsoDate } from './dates.ts'
import { parsePounds } from './money.ts'
import type { CategoryId } from './types.ts'

export function csvEscape(value: string | number): string {
  const text = String(value)
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

export function toCsv(rows: (string | number)[][]): string {
  return rows.map((row) => row.map(csvEscape).join(',')).join('\n')
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false
  const src = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  for (let i = 0; i < src.length; i += 1) {
    const char = src[i]
    if (inQuotes) {
      if (char === '"') {
        if (src[i + 1] === '"') {
          cell += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        cell += char
      }
    } else if (char === '"') {
      inQuotes = true
    } else if (char === ',') {
      row.push(cell)
      cell = ''
    } else if (char === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else {
      cell += char
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((entry) => entry.some((value) => value.trim() !== ''))
}

export interface ParsedExpense {
  date: string
  category: CategoryId
  supplier: string
  description: string
  amountPounds: number
  vatPounds: number
  allowable: boolean
}

export const EXPENSE_CSV_TEMPLATE = [
  'date,category,supplier,description,amount,vat,allowable',
  '06/05/2025,Office/admin,Ryman,"Printer paper, ink",24.50,4.08,yes',
  '12/06/2025,Travel,Trainline,Bristol client visit,86.40,0,yes',
  '02/09/2025,Marketing,The Eagle,Client lunch,48.00,8.00,no',
].join('\n')

function headerIndex(headers: string[], names: string[]): number {
  return headers.findIndex((header) => names.includes(header.trim().toLowerCase()))
}

function parseAllowable(raw: string | undefined): boolean {
  const value = (raw ?? 'yes').trim().toLowerCase()
  if (['no', 'n', 'false', '0', 'disallowable'].includes(value)) return false
  return true
}

export function parseExpenseCsv(text: string): { rows: ParsedExpense[]; errors: string[] } {
  const table = parseCsv(text)
  if (table.length === 0) return { rows: [], errors: ['The file is empty.'] }
  const headers = table[0].map((header) => header.trim().toLowerCase())
  const dateCol = headerIndex(headers, ['date'])
  const categoryCol = headerIndex(headers, ['category'])
  const supplierCol = headerIndex(headers, ['supplier', 'payee', 'vendor'])
  const descriptionCol = headerIndex(headers, ['description', 'details', 'memo'])
  const amountCol = headerIndex(headers, ['amount', 'amount_gbp', 'claim', 'gross'])
  const vatCol = headerIndex(headers, ['vat', 'vat_gbp'])
  const allowableCol = headerIndex(headers, ['allowable', 'allowable?'])
  if (dateCol < 0 || categoryCol < 0 || amountCol < 0) {
    return { rows: [], errors: ['The header row needs date, category and amount columns.'] }
  }

  const rows: ParsedExpense[] = []
  const errors: string[] = []
  table.slice(1).forEach((cells, index) => {
    const line = index + 2
    const date = parseUkOrIsoDate(cells[dateCol] ?? '')
    const category = matchCategory(cells[categoryCol] ?? '')
    const amount = parsePounds(cells[amountCol] ?? '')
    if (!date) {
      errors.push(`Row ${line}: “${cells[dateCol] ?? ''}” is not a DD/MM/YYYY or YYYY-MM-DD date.`)
      return
    }
    if (!category) {
      errors.push(`Row ${line}: “${cells[categoryCol] ?? ''}” is not an HMRC category.`)
      return
    }
    if (!Number.isFinite(amount) || amount < 0) {
      errors.push(`Row ${line}: amount must be a number of pounds.`)
      return
    }
    rows.push({
      date,
      category,
      supplier: (cells[supplierCol] ?? '').trim(),
      description: (cells[descriptionCol] ?? '').trim(),
      amountPounds: amount,
      vatPounds: Math.max(0, parsePounds(cells[vatCol] ?? '0')),
      allowable: parseAllowable(cells[allowableCol]),
    })
  })
  return { rows, errors }
}

export function downloadText(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
