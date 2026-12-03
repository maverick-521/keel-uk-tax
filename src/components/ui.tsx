import { useEffect, useState, type ReactNode } from 'react'
import { formatUkDate, parseUkOrIsoDate } from '../lib/dates.ts'
import { parsePounds } from '../lib/money.ts'

export const controlClass =
  'w-full rounded-lg border border-line bg-sheet px-3 py-2 text-sm text-ink shadow-none outline-none focus:border-pine focus:ring-2 focus:ring-pine/30'

type ButtonTone = 'primary' | 'secondary' | 'ghost' | 'danger'

const tones: Record<ButtonTone, string> = {
  primary: 'bg-pine text-white hover:bg-pine-dark',
  secondary: 'border border-line bg-card text-ink hover:bg-paper-deep',
  ghost: 'text-ink hover:bg-paper-deep',
  danger: 'bg-clay-soft text-clay hover:bg-clay hover:text-white',
}

export function Button({
  tone = 'primary',
  className = '',
  type = 'button',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: ButtonTone }) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${tones[tone]} ${className}`}
      {...props}
    />
  )
}

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string
  htmlFor: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {hint ? <p className="mt-1 text-xs leading-5 text-muted">{hint}</p> : null}
    </div>
  )
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${controlClass} ${props.className ?? ''}`} />
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${controlClass} min-h-24 ${props.className ?? ''}`} />
}

export function SelectInput(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${controlClass} ${props.className ?? ''}`} />
}

export function PoundsField({
  id,
  value,
  onChange,
}: {
  id: string
  value: number
  onChange: (pounds: number) => void
}) {
  const [text, setText] = useState(() => value.toFixed(2))
  const [focused, setFocused] = useState(false)
  useEffect(() => {
    if (!focused) setText(value.toFixed(2))
  }, [value, focused])
  return (
    <input
      id={id}
      inputMode="decimal"
      className={controlClass}
      value={text}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        const next = Math.max(0, parsePounds(text))
        setFocused(false)
        onChange(next)
        setText(next.toFixed(2))
      }}
      onChange={(event) => {
        setText(event.target.value)
        onChange(Math.max(0, parsePounds(event.target.value)))
      }}
    />
  )
}

export function UkDateField({ id, value, onChange }: { id: string; value: string; onChange: (iso: string) => void }) {
  const [text, setText] = useState(() => formatUkDate(value))
  const [invalid, setInvalid] = useState(false)
  useEffect(() => {
    setText(formatUkDate(value))
    setInvalid(false)
  }, [value])
  return (
    <input
      id={id}
      inputMode="numeric"
      placeholder="DD/MM/YYYY"
      aria-invalid={invalid}
      className={controlClass}
      value={text}
      onChange={(event) => {
        const next = event.target.value
        setText(next)
        const iso = parseUkOrIsoDate(next)
        if (iso) {
          setInvalid(false)
          onChange(iso)
        } else if (next.trim()) {
          setInvalid(true)
        }
      }}
    />
  )
}

export function PageHeader({
  eyebrow,
  title,
  lede,
  actions,
}: {
  eyebrow?: string
  title: string
  lede?: string
  actions?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow ? <p className="text-xs font-medium uppercase tracking-[0.16em] text-brass">{eyebrow}</p> : null}
        <h1 className="mt-1 font-display text-3xl tracking-tight text-ink sm:text-4xl">{title}</h1>
        {lede ? <p className="mt-2 text-sm leading-6 text-muted">{lede}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  )
}

export function Badge({ status }: { status: 'draft' | 'sent' | 'paid' | 'overdue' }) {
  const tone = {
    draft: 'bg-paper-deep text-muted',
    sent: 'bg-brass-soft text-brass',
    paid: 'bg-moss text-pine-dark',
    overdue: 'bg-clay-soft text-clay',
  }[status]
  const label = { draft: 'Draft', sent: 'Sent', paid: 'Paid', overdue: 'Overdue' }[status]
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>{label}</span>
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-full border border-line bg-card p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`rounded-full px-3 py-1 text-sm ${value === option.value ? 'bg-pine text-white' : 'text-muted hover:text-ink'}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function Mark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#1b4d3e" />
      <path d="M6 21c4.2 3.2 15.8 3.2 20 0" fill="none" stroke="#f3eee4" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M16 7.5v12" fill="none" stroke="#e4c48a" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}
