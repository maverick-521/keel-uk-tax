# Selling Keel for £15

Keel is a one-time toolkit. The buyer gets a static site. Their invoices and expenses stay in their browser, so you never pay for a database, a login server, or a seat.

Price it at **£15 once**. Do not meter it. Do not take a percentage of an invoice.

## What you are actually selling

A public URL is a demo, not a lock. Anyone who can open the site can use it, because there is no account. Sell the **download**:

1. `npm run build`
2. Zip `dist/` (the site they can host themselves) and, if you want, the source without `node_modules`.
3. Attach that zip to the Gumroad product.

Use the hosted URL as the demo. Put a line in the listing: “Open the demo, load the sample studio, then download the files for your own copy.”

A licence key would need a server, which this product is built to avoid. The invoice footer is where a buyer puts their own trading name.

Suggested terms, in plain language: one sole trader, their own machines, they can host their own copy. They don’t resell the source or the built site.

## Listing copy you can paste

**Title:** Keel — Self Assessment desk for UK sole traders

**Price:** £15

**Short description:**

Invoices, allowable expenses, HMRC mileage and a live 2025/26 and 2026/27 tax estimate. It runs in the browser. Nothing is uploaded. Pay once.

**Description:**

Keel is a local desk for sole traders getting ready for Self Assessment and for Making Tax Digital record-keeping.

- Write, duplicate and download PDF invoices in pounds, with UK dates, VAT at 20%, 5% or 0%, your UTR, sort code and account number.
- Log expenses in the SA103 categories, import a CSV, and claim mileage at 45p then 25p, or the home-office flat rate.
- See Income Tax, Class 4 National Insurance and a student loan update as the books change, including the £100,000 personal allowance taper and a payments-on-account warning when the bill is over £1,000.
- Export an SA103 summary, an accountant pack, and a full JSON backup.
- Load a sample studio if you want to click around before entering your own year.

There is no subscription. Hosting the demo is free because the site is static. Keel estimates tax for England, Wales and Northern Ireland. It does not file your return and it does not submit Making Tax Digital updates to HMRC.

## Host the demo for nothing

The production build is the `dist/` folder. Routes are hash URLs (`/#/app`, `/#/app?demo=1`), and the asset paths are relative, so the same folder works at a domain root or under a GitHub Pages project path.

### GitHub Pages

1. `npx vite build --base=./`
2. `cp dist/index.html dist/404.html`
3. Push the contents of `dist/` to the `gh-pages` branch (or a `/docs` folder) of a public repository.
4. In the repository settings, set Pages to that branch. A project site is served at `https://<user>.github.io/<repo>/`.
5. Open `/#/app?demo=1` on that URL. A visit to `/<repo>/app` is redirected to `/<repo>/#/app`.

### Cloudflare Pages

1. Push the project to Git, or upload `dist/` as a direct upload.
2. Build command: `npm run build`
3. Build output directory: `dist`
4. The file `public/_redirects` is copied into `dist` and already contains `/* /index.html 200`.

Pages on the free plan is enough. There is no function and no database.

### Netlify

1. New site from Git, or drag the `dist/` folder onto Netlify Drop.
2. If it builds from Git: build command `npm run build`, publish directory `dist`. `netlify.toml` in the repo says the same thing.
3. `public/_redirects` handles the client-side routes.

### Vercel

1. Import the Git repository.
2. Framework preset: Vite. Build command `npm run build`, output `dist`.
3. `vercel.json` rewrites every path to `/index.html`.

After the first deploy, open `/` and `/#/app?demo=1`. The second should show Northline Studio without you typing anything.

## Before you publish the listing

- Click through the demo: dashboard, tax estimate, an invoice with the PDF preview, and the expense table.
- Download the SA103 CSV and open it in a spreadsheet.
- Say, in the listing, that the figures are an estimate for England, Wales and Northern Ireland, not a submission to HMRC.
- Don’t promise Making Tax Digital filing. Keel keeps digital records and exports them. Quarterly updates still need software HMRC has recognised, or an accountant.

## What the buyer does with the zip

Unzip it and either open the built site on one of the hosts above, or run it themselves:

```bash
npm install
npm run dev
```

Their books are created in that browser the first time they type. They should export a JSON backup from Export & backup. That file is the thing to keep, not a folder on your server — you don’t have one.
