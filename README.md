# AutoInvo.js

[![npm](https://img.shields.io/npm/v/autoinvo)](https://www.npmjs.com/package/autoinvo)

Invoice generation for Node.js. Import line items from CSV or Excel, map any column names to standard
keys, fill one of three print-ready invoice templates, and get the PDF back as a `Buffer`. Everything
runs in memory. Works with **TypeScript and JavaScript**, ESM and CommonJS.

> **Status: 0.1.2 (alpha).** Saving to disk and email delivery are planned for 1.2.0.
> Using Python? Install [`autoinvo` from PyPI](https://pypi.org/project/autoinvo/) ([source](https://github.com/OmkarLande/AutoInvo)).

- [Install](#install)
- [Quick start](#quick-start)
- [TypeScript](#typescript)
- [Importing data](#importing-data)
- [Column mapping](#column-mapping)
- [Templates](#templates)
- [PDF options](#pdf-options)
- [Errors](#errors)
- [Extending](#extending)
- [Running in Docker or CI](#running-in-docker-or-ci)
- [Security](#security)
- [Development](#development)

## Install

```bash
npm install autoinvo
```

Node.js 22.12 or newer. PDFs are rendered by [Puppeteer](https://pptr.dev), which downloads a headless
Chrome when you install.

## Quick start

```ts
import { writeFile } from 'node:fs/promises';
import { AutoInvo } from 'autoinvo';

const autoinvo = new AutoInvo();

const pdf = await autoinvo.generateInvoice('modern', {
    company: { name: 'ACME Corp', email: 'billing@acme.example', phone: '(512) 555-0100' },
    invoice: { number: 'INV-0001', date: 'Dec 1, 2026', dueDate: 'Dec 31, 2026', notes: 'Thank you!' },
    billTo: { name: 'Jane Doe', company: 'Sunrise Tech', email: 'jane@sunrise.example' },
    items: [{ description: 'Consulting', quantity: 10, unitPrice: '$120.00', amount: '$1,200.00' }],
    totals: { subtotal: '$1,200.00', taxRate: '10%', tax: '$120.00', total: '$1,320.00' },
});

await writeFile('invoice.pdf', pdf);

// Close the shared headless browser when you are done, so the process can exit.
await autoinvo.close();
```

CommonJS: `const { AutoInvo } = require('autoinvo');`

A complete script that reads items from a CSV is in [examples/generate-invoice.mjs](examples/generate-invoice.mjs).

## TypeScript

The package is written in TypeScript and ships its own type declarations, so no `@types` package is
needed. Every option, result and error is typed:

```ts
import {
    AutoInvo,
    type InvoiceData,
    type BuiltInTemplate,
    type ImportOptions,
    type ImportResult,
    type PdfOptions,
} from 'autoinvo';

const data: InvoiceData = { invoice: { number: 'INV-0001' }, items: [] };
const template: BuiltInTemplate = 'corporate';   // 'minimal' | 'modern' | 'corporate'
const pdf: Buffer = await new AutoInvo().generateInvoice(template, data);
```

Exported types: `InvoiceData`, `InvoiceLineItem`, `InvoiceParty`, `BuiltInTemplate`, `PdfOptions`,
`IPdfEngine`, `ImportOptions`, `ImportResult`, `ImportRow`, `IDataImporter`, `HeaderMapping`,
`HeaderNormalizationOptions`.

## Importing data

```ts
import { readFile } from 'node:fs/promises';

const result = await autoinvo.importCsv(await readFile('items.csv'));   // Buffer or CSV string
const book = await autoinvo.importXlsx(await readFile('items.xlsx'));   // Buffer

result.headers;   // ['description', 'quantity', 'unitPrice']
result.rows;      // [{ description: 'Web design', quantity: '1', unitPrice: '1500' }, ...]
result.rowCount;  // 3
```

- Blank rows are skipped. A UTF-8 BOM is removed.
- CSV values are strings; XLSX keeps numbers and booleans.
- Empty files, blank headers and duplicate headers throw `ImportError`.

| `ImportOptions` | Applies to | Default |
|---|---|---|
| `delimiter` | CSV | auto-detected |
| `encoding` (`'utf8' \| 'utf16le' \| 'latin1'`) | CSV Buffer | `'utf8'` |
| `newline` (`'\n' \| '\r\n' \| '\r'`) | CSV | auto-detected |
| `quoteChar`, `escapeChar` | CSV | `'"'` |
| `sheetIndex` | XLSX | `0` |
| `sheetName` | XLSX | first sheet (wins over `sheetIndex`) |
| `customHeaderMap` | both | none, see [column mapping](#column-mapping) |
| `mapHeaders` | both | `true` |

## Column mapping

Spreadsheets name their columns in many ways. On import, AutoInvo maps common names to fixed keys,
ignoring case, spaces, `_`, `-`, `.` and punctuation:

| Key | Matches (examples) |
|---|---|
| `description` | Item, Product, Service, Line Item |
| `quantity` | Qty, Count |
| `unitPrice` | Price, Rate, Unit Cost |
| `amount` | Line Total, Line Amount |
| `subtotal`, `tax`, `total` | Sub-total, VAT, Grand Total, Amount Due |
| `invoiceNumber`, `invoiceDate`, `dueDate`, `poNumber` | Invoice #, Date, Due, PO |
| `company*`, `billTo*`, `shipTo*` | Vendor Name, Customer, Billing Address, Ship To |

The full list is in [`HeaderMappingEngine.ts`](src/importers/HeaderMappingEngine.ts). Headers that match
nothing are kept as they are.

```ts
// Your own names win over the built-in ones.
await autoinvo.importCsv(csv, { customHeaderMap: { 'SKU Title': 'description' } });

// Keep the file's headers untouched.
await autoinvo.importCsv(csv, { mapHeaders: false });

// Use the mapper on its own.
import { normalizeHeaders } from 'autoinvo';
normalizeHeaders(['Item', 'Qty', 'Unit Cost']); // ['description', 'quantity', 'unitPrice']
```

If two columns map to the same key (for example "Qty" and "Quantity"), the import throws `ImportError`.

## Templates

| Name | Look |
|---|---|
| `minimal` | Plain black and white, compact. |
| `modern` | Colored header, status badge. |
| `corporate` | Formal layout with terms and tax IDs. |

Every field each template reads is listed in [docs/templates.md](docs/templates.md) and typed as
`InvoiceData`. Values are printed exactly as given, so format amounts and dates yourself. AutoInvo does
not calculate totals.

Your own Handlebars template:

```ts
const pdf = await autoinvo.generatePdfFromTemplate('<h1>Invoice {{invoice.number}}</h1>', data);
```

Any HTML without a template: `await autoinvo.generatePdf(html)`.

## PDF options

```ts
await autoinvo.generateInvoice('minimal', data, { format: 'Letter', margins: { top: '20mm' } });
```

| `PdfOptions` | Default | |
|---|---|---|
| `format` | `'A4'` | `'A4'`, `'Letter'`, `'Legal'`, `'A3'`, `'A5'`, ... |
| `landscape` | `false` | |
| `printBackground` | `true` | Keeps template colors. |
| `margins` | none | `{ top, right, bottom, left }` as CSS lengths. |
| `timeout` | `30000` | Milliseconds to wait for the page and the PDF. |

## Errors

Every error AutoInvo throws extends `AutoInvoError`, and keeps the underlying error in `originalError`.

```ts
import { AutoInvoError } from 'autoinvo';

try {
    await autoinvo.generateInvoice('modern', data);
} catch (e) {
    if (e instanceof AutoInvoError) console.error(e.message, e.originalError);
}
```

| Error | Thrown when |
|---|---|
| `ImportError` | The input is empty or unreadable, or has blank or duplicate headers. |
| `TemplateRenderError` | The template name is unknown or the template has invalid syntax. |
| `PdfGenerationException` | The HTML is empty or the PDF engine fails. |

## Extending

Swap the PDF engine by implementing `IPdfEngine`:

```ts
import { AutoInvo, type IPdfEngine } from 'autoinvo';

const engine: IPdfEngine = {
    async generate(html, options) {
        return Buffer.from(/* PDF bytes */ '');
    },
};

const autoinvo = new AutoInvo(engine);
```

## Running in Docker or CI

Chrome runs with its sandbox on. As root (common in Docker and CI), the sandbox cannot start and
launching fails. If you can, run as a non-root user. Otherwise set:

```bash
AUTOINVO_CHROME_NO_SANDBOX=1
```

Chrome also needs system libraries. On Debian or Ubuntu, `npx puppeteer browsers install chrome --install-deps`
installs them.

## Security

- Template values written as `{{value}}` are HTML-escaped, so customer data cannot inject markup.
  Do not use triple braces `{{{value}}}` with customer data.
- `generatePdf(html)` loads whatever the HTML references (images, stylesheets, scripts). Do not pass HTML
  from untrusted users without sanitizing it.
- Keep the Chrome sandbox on unless you have to turn it off (see above).

To report a vulnerability, contact the maintainers privately instead of opening a public issue.

## Development

```bash
git clone https://github.com/OmkarLande/AutoInvo.js.git
cd AutoInvo.js
npm install
npm run typecheck
npm test
npm run build
```

Project layout:

```
src/
  core/        AutoInvo facade
  importers/   CSV/XLSX readers and column mapping
  templates/   Handlebars rendering and the InvoiceData type
  pdf/         PDF engine (Puppeteer), shared browser and options
  errors/      AutoInvoError base class
templates/     built-in invoice templates and their CSS
tests/         Vitest suite
examples/      runnable example
docs/          template reference
```

### Releasing

Releases are published by the [veronica.yml](veronica.yml) pipeline on Veronica. Every push runs the
type check and tests; the Publish stage runs `npm publish` only when the version is not on npm yet.

1. Update `version` in `package.json` and [CHANGELOG.md](CHANGELOG.md).
2. Check what will be published: `npm pack --dry-run`.
3. Merge to `main`. Veronica tests and publishes the new version.
4. Tag it: `git tag v0.1.2 && git push origin v0.1.2`.

One-time setup: create an npm granular access token with publish rights for `autoinvo` (an automation
token if your account uses 2FA) and add it to the Veronica project's environment as `NPM_TOKEN`.
Never commit it.

To publish by hand instead: `npm login`, then `npm publish --access public` (`prepublishOnly`
type-checks and builds first).

## Authors

- Omkar Lande
- Siddhesh Wayal
- Sharayu Nagre

## License

[MIT](LICENSE)
