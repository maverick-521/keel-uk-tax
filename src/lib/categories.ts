import type { CategoryId } from './types.ts'

export interface Category {
  id: CategoryId
  label: string
  sa103Box: string
  hint: string
}

/** SA103F boxes these categories roll into. Names follow the full self-employment pages. */
export const SA103_BOXES: Record<string, string> = {
  '17': 'Cost of goods bought for resale or goods used',
  '19': 'Wages, salaries and other staff costs',
  '20': 'Car, van and travel expenses',
  '21': 'Rent, rates, power and insurance costs',
  '23': 'Phone, fax, stationery and other office costs',
  '24': 'Advertising costs',
  '28': 'Accountancy, legal and other professional fees',
  '30': 'Other business expenses',
}

export const CATEGORIES: readonly Category[] = [
  {
    id: 'office',
    label: 'Office/admin',
    sa103Box: '23',
    hint: 'Stationery, postage, phone and the business share of broadband.',
  },
  {
    id: 'travel',
    label: 'Travel',
    sa103Box: '20',
    hint: 'Trains, buses, parking and mileage. Ordinary commuting is not allowable.',
  },
  {
    id: 'clothing',
    label: 'Clothing',
    sa103Box: '30',
    hint: 'Uniforms, protective clothing and costumes only. Everyday clothes are not allowable.',
  },
  {
    id: 'staff',
    label: 'Staff',
    sa103Box: '19',
    hint: 'Wages, subcontractor costs you treat as staff, employer National Insurance and pensions.',
  },
  {
    id: 'goods',
    label: 'Reselling goods',
    sa103Box: '17',
    hint: 'Stock and materials you buy to resell or to use up in the job.',
  },
  {
    id: 'legal',
    label: 'Legal & financial',
    sa103Box: '28',
    hint: 'Accountant, solicitor, professional indemnity and bank charges. Fines are not allowable.',
  },
  {
    id: 'marketing',
    label: 'Marketing',
    sa103Box: '24',
    hint: 'Advertising and promotion. Client entertaining is not allowable.',
  },
  {
    id: 'subscriptions',
    label: 'Subscriptions/software',
    sa103Box: '23',
    hint: 'Software, domains, journals and trade subscriptions.',
  },
  {
    id: 'premises',
    label: 'Premises',
    sa103Box: '21',
    hint: 'Studio rent, insurance, or the HMRC flat rate for working from home. Do not claim both the flat rate and the actual heating for the same months.',
  },
]

const ALIASES: Record<string, CategoryId> = {
  office: 'office',
  admin: 'office',
  'office/admin': 'office',
  'office / admin': 'office',
  travel: 'travel',
  clothing: 'clothing',
  staff: 'staff',
  goods: 'goods',
  'reselling goods': 'goods',
  legal: 'legal',
  'legal & financial': 'legal',
  'legal and financial': 'legal',
  marketing: 'marketing',
  subscriptions: 'subscriptions',
  software: 'subscriptions',
  'subscriptions/software': 'subscriptions',
  'subscriptions / software': 'subscriptions',
  premises: 'premises',
}

export function categoryById(id: CategoryId): Category {
  const found = CATEGORIES.find((category) => category.id === id)
  if (!found) throw new Error(`Unknown category ${id}`)
  return found
}

export function matchCategory(raw: string): CategoryId | null {
  const key = raw.trim().toLowerCase()
  if (!key) return null
  const direct = CATEGORIES.find((category) => category.id === key || category.label.toLowerCase() === key)
  if (direct) return direct.id
  return ALIASES[key] ?? null
}

export function emptyCategoryTotals(): Record<CategoryId, number> {
  return {
    office: 0,
    travel: 0,
    clothing: 0,
    staff: 0,
    goods: 0,
    legal: 0,
    marketing: 0,
    subscriptions: 0,
    premises: 0,
  }
}
