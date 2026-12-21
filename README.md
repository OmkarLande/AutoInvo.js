# AutoInvo.js

Automated invoice generation for Node.js: import line items from CSV/XLSX, map any column names to
standard keys, render one of three print-ready invoice templates with Handlebars, and get the PDF back
as a `Buffer`, all in memory.

> Status: **0.1.0 (alpha)**. Saving to disk and SMTP delivery are planned for 1.2.0.
> Python version: [AutoInvo](https://github.com/OmkarLande/AutoInvo).

## Install

```bash
npm install autoinvo
```

Requires Node.js 22.12 or newer. PDFs are rendered with [Puppeteer](https://pptr.dev), which downloads
a headless Chrome on install.

## Quick start

```ts
import { readFile, writeFile } from 'node:fs/promises';
import { AutoInvo } from 'autoinvo';

const autoinvo = new AutoInvo();

// 1. Import line items. Headers like "Item", "Qty", "Rate" become description/quantity/unitPrice.
const { rows } = await autoinvo.importCsv(await readFile('items.csv'));   // or importXlsx(buffer)

// 2. Render a built-in template ('minimal', 'modern' or 'corporate') straight to a PDF Buffer.
const pdf = await autoinvo.generateInvoice('modern', {
    company: { name: 'ACME Corp', address: '1 Main St', cityStatePostal: 'Austin, TX 78701',
               email: 'billing@acme.com', phone: '(512) 555-0100' },
    invoice: { number: 'INV-001', date: 'Dec 1, 2026', dueDate: 'Dec 31, 2026', notes: 'Thank you!' },
    billTo: { name: 'Jane Doe', company: 'Sunrise Tech', email: 'jane@sunrise.io' },
    items: [{ description: 'Consulting', quantity: 10, unitPrice: '$120.00', amount: '$1,200.00' }],
    totals: { subtotal: '$1,200.00', taxRate: '10%', tax: '$120.00', total: '$1,320.00' },
});

await writeFile('invoice.pdf', pdf);

// 3. Close the shared headless browser so your process can exit.
await autoinvo.close();
```

Template values are printed as given, so pass amounts already formatted. All fields are described by
the exported `InvoiceData` type.

CommonJS works too: `const { AutoInvo } = require('autoinvo');`

## API

### `new AutoInvo(pdfEngine?: IPdfEngine)`

| Method | Returns | Description |
|---|---|---|
| `generateInvoice(template, data, options?)` | `Promise<Buffer>` | Renders a built-in template (`'minimal' \| 'modern' \| 'corporate'`) and converts it to PDF. |
| `generatePdfFromTemplate(templateHtml, data, options?)` | `Promise<Buffer>` | Same, with your own Handlebars template string. |
| `generatePdf(html, options?)` | `Promise<Buffer>` | Converts any HTML string to PDF. |
| `importCsv(source, options?)` | `Promise<ImportResult>` | `source`: CSV `string` or `Buffer`. |
| `importXlsx(source, options?)` | `Promise<ImportResult>` | `source`: XLSX `Buffer`. |
| `close()` | `Promise<void>` | Closes the shared Puppeteer browser. |

`ImportResult` has `headers`, `rows` (array of objects), `rowCount` and `sourceType`.

### Options

```ts
interface PdfOptions {
    format?: 'A4' | 'Letter' | 'Legal' | 'A3' | 'A5' | string;  // default 'A4'
    landscape?: boolean;                                         // default false
    printBackground?: boolean;                                   // default true
    margins?: { top?: string; right?: string; bottom?: string; left?: string };
    timeout?: number;                                            // ms, default 30000
}

interface ImportOptions {
    // CSV
    delimiter?: string;
    encoding?: 'utf8' | 'utf16' | 'latin1';
    quoteChar?: string;
    escapeChar?: string;
    // XLSX
    sheetIndex?: number;
    sheetName?: string;
    // Column mapping
    customHeaderMap?: Record<string, string>;
    mapHeaders?: boolean;                                        // default true
}
```

### Column mapping

Spreadsheet headers are matched ignoring case, spaces, `_`, `-`, `.` and punctuation, and mapped to
standard keys such as `description`, `quantity`, `unitPrice`, `amount`, `subtotal`, `tax`, `total`,
`invoiceNumber`, `invoiceDate`, `dueDate`, `poNumber`, `company*`, `billTo*` and `shipTo*`.
Headers with no match are kept as they are.

```ts
// Your own names win over the built-in aliases.
await autoinvo.importCsv(csv, { customHeaderMap: { 'SKU Title': 'description' } });

// Keep headers exactly as they are in the file.
await autoinvo.importCsv(csv, { mapHeaders: false });

import { normalizeHeaders } from 'autoinvo';
normalizeHeaders(['Item', 'Qty', 'Unit Cost']); // ['description', 'quantity', 'unitPrice']
```

### Errors

Every error AutoInvo throws extends `AutoInvoError`, and keeps the underlying cause in `originalError`.

| Error | Thrown when |
|---|---|
| `ImportError` | The input is empty or unreadable, or has blank/duplicate headers. |
| `TemplateRenderError` | A template is unknown or fails to render. |
| `PdfGenerationException` | HTML is empty or the PDF engine fails. |

### Custom PDF engine

```ts
import { AutoInvo, type IPdfEngine } from 'autoinvo';

const engine: IPdfEngine = { generate: async (html, options) => Buffer.from('...') };
new AutoInvo(engine);
```

## Development

```bash
npm install
npm test
npm run typecheck
npm run build
```

## Releasing to npm

1. Bump `version` in `package.json`.
2. Check the package contents: `npm pack --dry-run`.
3. `npm login` then `npm publish --access public` (`prepublishOnly` typechecks and builds first).
   Or push a `v*` tag: [.github/workflows/publish.yml](.github/workflows/publish.yml) publishes using
   the `NPM_TOKEN` repository secret.

## Authors

- Omkar Lande
- Siddhesh Wayal
- Sharayu Nagre

## License

[MIT](LICENSE)
