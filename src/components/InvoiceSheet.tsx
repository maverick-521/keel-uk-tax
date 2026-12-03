import type { InvoiceView } from '../lib/invoiceView.ts'

export function InvoiceSheet({ view }: { view: InvoiceView }) {
  return (
    <article className="invoice-sheet mx-auto w-full min-w-0 max-w-[820px] bg-sheet px-4 py-8 text-ink shadow-[0_18px_50px_rgba(27,25,20,0.08)] sm:px-10 sm:py-10">
      <div className="mb-6 h-2 w-full bg-pine" />
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
        <div>
          <h2 className="font-display text-3xl text-pine-dark">{view.tradingName}</h2>
          <p className="text-sm text-muted">{view.legalName && view.legalName !== view.tradingName ? 'Sole trader' : 'Invoice'}</p>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Invoice</p>
          <p className="font-display text-2xl">{view.number}</p>
          <p className="text-sm text-pine">{view.status}</p>
        </div>
      </header>
      <div className="grid gap-6 py-5 sm:grid-cols-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted">From</p>
          <p className="mt-1 font-medium">{view.tradingName}</p>
          {view.fromLines.map((line) => (
            <p key={line} className="text-sm text-muted">
              {line}
            </p>
          ))}
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted">Bill to</p>
          <p className="mt-1 font-medium">{view.toName}</p>
          {view.toEmail ? <p className="text-sm text-muted">{view.toEmail}</p> : null}
          {view.toLines.map((line) => (
            <p key={line} className="text-sm text-muted">
              {line}
            </p>
          ))}
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-3 rounded-xl bg-paper px-4 py-3 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs uppercase tracking-[0.12em] text-muted">Invoice date</dt>
          <dd>{view.issue}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.12em] text-muted">Tax point</dt>
          <dd>{view.taxPoint}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.12em] text-muted">Due date</dt>
          <dd>{view.due}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.12em] text-muted">Terms</dt>
          <dd>{view.paymentTerms || '—'}</dd>
        </div>
      </dl>
      <div className="mt-6 min-w-0 max-w-full overflow-x-auto">
        <table className="w-full min-w-[32rem] text-sm">
          <thead className="bg-pine text-left text-xs uppercase tracking-[0.12em] text-white">
            <tr>
              <th className="px-3 py-2 font-medium">Description</th>
              <th className="px-3 py-2 text-right font-medium">Qty</th>
              <th className="px-3 py-2 text-right font-medium">Unit</th>
              {view.showVat ? <th className="px-3 py-2 text-right font-medium">VAT</th> : null}
              <th className="px-3 py-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {view.rows.map((row, index) => (
              <tr key={`${row.description}-${index}`} className={index % 2 === 0 ? 'bg-paper/60' : ''}>
                <td className="px-3 py-2">{row.description}</td>
                <td className="px-3 py-2 text-right tabular-nums">{row.qty}</td>
                <td className="px-3 py-2 text-right tabular-nums">{row.unit}</td>
                {view.showVat ? <td className="px-3 py-2 text-right tabular-nums">{row.vatRate}</td> : null}
                <td className="px-3 py-2 text-right tabular-nums">{row.amount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 ml-auto w-full max-w-xs space-y-1 text-sm">
        {view.showVat ? (
          <>
            <p className="flex justify-between text-muted">
              <span>Net</span>
              <span className="tabular-nums text-ink">{view.net}</span>
            </p>
            <p className="flex justify-between text-muted">
              <span>VAT</span>
              <span className="tabular-nums text-ink">{view.vat}</span>
            </p>
          </>
        ) : null}
        <p className="flex justify-between border-t border-line pt-2 font-display text-xl text-pine-dark">
          <span>Total due</span>
          <span className="tabular-nums">{view.gross}</span>
        </p>
      </div>
      <footer className="mt-8 grid gap-4 border-t border-line pt-5 text-sm sm:grid-cols-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted">How to pay</p>
          <p className="mt-1">{view.accountName}</p>
          {view.bankName ? <p>{view.bankName}</p> : null}
          {view.sortCode ? <p>Sort code {view.sortCode}</p> : null}
          {view.accountNumber ? <p>Account {view.accountNumber}</p> : null}
          <p className="text-muted">Please quote the invoice number.</p>
        </div>
        <div className="text-sm text-muted">
          {view.utr ? <p>UTR {view.utr}</p> : null}
          {view.vatNumber ? <p>VAT {view.vatNumber}</p> : null}
          {view.footer ? <p className="mt-2">{view.footer}</p> : null}
          {view.sample ? <p className="mt-2 font-medium text-brass">Sample invoice. Not a request for payment.</p> : null}
        </div>
      </footer>
    </article>
  )
}
