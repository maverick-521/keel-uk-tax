# Keel

A local-first Self Assessment desk for UK sole traders. Invoices, allowable expenses, HMRC mileage, the home-office flat rate, and a live Income Tax estimate for 2025/26 and 2026/27. The books stay in the browser. There is no server.

Keel estimates. It does not file a return, it is not HMRC software, and it is not Making Tax Digital bridging software.

## Run it

```bash
npm install
npm run dev
```

The dev server listens on port 4721. Production:

```bash
npm test
npm run build
npm run preview
```

`dist/` is a static site. Routes live in the hash (`/#/app`, `/#/app?demo=1`) so the same build works at a domain root or under a GitHub Pages subpath. Asset URLs are relative.

GitHub Pages, for example `https://maverick-521.github.io/keel-uk-tax/`:

```bash
npx vite build --base=./
cp dist/index.html dist/404.html
```

Publish the contents of `dist/` from the `gh-pages` branch, or with GitHub’s “deploy from a branch” on a `/docs` folder. `404.html` sends a path such as `/keel-uk-tax/app` back to `/keel-uk-tax/#/app`. `public/_redirects` covers Cloudflare Pages and Netlify. `vercel.json` covers Vercel.

## What’s in the desk

- Invoices in pounds, UK dates, VAT at 20%, 5%, 0% or not registered, UTR, sort code and account number, automatic numbering, and Draft / Sent / Paid / Overdue. PDF download is generated in the browser.
- Expense categories mapped to SA103 boxes, CSV import, search, and a tax-year filter.
- Mileage at 45p a mile for the first 10,000 business miles, then 25p. Motorcycles 24p, bicycles 20p.
- Simplified home office: £10, £18 or £26 a month.
- Income Tax with the £12,570 personal allowance and the £100,000 taper, Class 4 at 6% and 2%, and Plan 1, 2, 4, 5 or a postgraduate loan. Payments on account are flagged when the Income Tax and Class 4 bill is over £1,000.
- SA103 CSV, an accountant pack CSV, and a JSON backup you can restore.
- One click loads the fictional Northline Studio books so the desk is not empty.

Rates are the published England, Wales and Northern Ireland figures for 2025/26 and 2026/27. Scottish Income Tax is not calculated. Gift Aid, pension contributions and Marriage Allowance are not applied. Check the figures before you file.

## Where the data lives

IndexedDB is the main copy. localStorage keeps a second copy so the desk can open immediately. Clearing site data deletes both. Export a JSON backup when the numbers matter.

## Tests

```bash
npm test
```

The suite covers Income Tax, the personal allowance taper, Class 4, student loans, mileage tiers, the home-office bands, VAT, and the SA103 CSV.
