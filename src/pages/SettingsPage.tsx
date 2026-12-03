import { formatAccountNumber, formatSortCode } from '../lib/money.ts'
import type { VatRateCode } from '../lib/types.ts'
import { useBooks } from '../state/books.tsx'
import { Field, PageHeader, SelectInput, TextArea, TextInput } from '../components/ui.tsx'

export function SettingsPage() {
  const { books, updateProfile } = useBooks()
  const profile = books.profile
  const utrDigits = profile.utr.replace(/\D/g, '')
  return (
    <div>
      <PageHeader
        eyebrow="On the invoice"
        title="Business details"
        lede="These print on every PDF. They stay in this browser with the books."
      />
      <form className="grid gap-4 rounded-2xl border border-line bg-card p-4 sm:grid-cols-2 sm:p-5" onSubmit={(event) => event.preventDefault()}>
        <Field label="Your name" htmlFor="legal">
          <TextInput id="legal" value={profile.legalName} onChange={(event) => updateProfile({ legalName: event.target.value })} />
        </Field>
        <Field label="Trading name" htmlFor="trading">
          <TextInput id="trading" value={profile.tradingName} onChange={(event) => updateProfile({ tradingName: event.target.value })} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Address" htmlFor="address" hint="One line each.">
            <TextArea
              id="address"
              value={profile.addressLines.join('\n')}
              onChange={(event) => updateProfile({ addressLines: event.target.value.split('\n') })}
            />
          </Field>
        </div>
        <Field label="Email" htmlFor="email">
          <TextInput id="email" type="email" value={profile.email} onChange={(event) => updateProfile({ email: event.target.value })} />
        </Field>
        <Field label="Phone" htmlFor="phone">
          <TextInput id="phone" value={profile.phone} onChange={(event) => updateProfile({ phone: event.target.value })} />
        </Field>
        <Field label="UTR" htmlFor="utr" hint={utrDigits && utrDigits.length !== 10 ? 'A UTR is usually 10 digits.' : 'Unique Taxpayer Reference. Optional on the invoice.'}>
          <TextInput id="utr" inputMode="numeric" value={profile.utr} onChange={(event) => updateProfile({ utr: event.target.value })} />
        </Field>
        <Field label="Invoice prefix" htmlFor="prefix">
          <TextInput id="prefix" value={profile.invoicePrefix} onChange={(event) => updateProfile({ invoicePrefix: event.target.value })} />
        </Field>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input
            type="checkbox"
            checked={profile.vatRegistered}
            onChange={(event) => updateProfile({ vatRegistered: event.target.checked })}
          />
          VAT registered
        </label>
        {profile.vatRegistered ? (
          <>
            <Field label="VAT number" htmlFor="vat">
              <TextInput id="vat" value={profile.vatNumber} onChange={(event) => updateProfile({ vatNumber: event.target.value })} />
            </Field>
            <Field label="Default VAT rate" htmlFor="vat-rate">
              <SelectInput
                id="vat-rate"
                value={profile.defaultVatRate}
                onChange={(event) => updateProfile({ defaultVatRate: event.target.value as VatRateCode })}
              >
                <option value="standard">20%</option>
                <option value="reduced">5%</option>
                <option value="zero">0%</option>
              </SelectInput>
            </Field>
          </>
        ) : null}
        <Field label="Bank" htmlFor="bank">
          <TextInput id="bank" value={profile.bankName} onChange={(event) => updateProfile({ bankName: event.target.value })} />
        </Field>
        <Field label="Account name" htmlFor="account-name">
          <TextInput id="account-name" value={profile.accountName} onChange={(event) => updateProfile({ accountName: event.target.value })} />
        </Field>
        <Field label="Sort code" htmlFor="sort">
          <TextInput
            id="sort"
            inputMode="numeric"
            placeholder="00-00-00"
            value={profile.sortCode}
            onChange={(event) => updateProfile({ sortCode: formatSortCode(event.target.value) })}
          />
        </Field>
        <Field label="Account number" htmlFor="account">
          <TextInput
            id="account"
            inputMode="numeric"
            value={profile.accountNumber}
            onChange={(event) => updateProfile({ accountNumber: formatAccountNumber(event.target.value) })}
          />
        </Field>
        <Field label="Default payment terms, days" htmlFor="terms">
          <TextInput
            id="terms"
            inputMode="numeric"
            value={String(profile.paymentTermsDays)}
            onChange={(event) => updateProfile({ paymentTermsDays: Math.max(0, Number(event.target.value) || 0) })}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Footer on the invoice" htmlFor="footer">
            <TextArea id="footer" value={profile.invoiceFooter} onChange={(event) => updateProfile({ invoiceFooter: event.target.value })} />
          </Field>
        </div>
        <p className="text-xs text-muted sm:col-span-2">Changes save on this device as you type.</p>
      </form>
    </div>
  )
}
