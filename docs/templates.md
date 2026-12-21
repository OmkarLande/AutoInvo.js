# Invoice templates

AutoInvo.js ships three print-ready Handlebars templates. Pick one by name:

```ts
const pdf = await autoinvo.generateInvoice('minimal', data); // or 'modern', 'corporate'
```

| Name | File | Look |
|---|---|---|
| `minimal` | `templates/invoice-minimal.html` | Plain black and white, compact. |
| `modern` | `templates/invoice-modern.html` | Colored header, status badge. |
| `corporate` | `templates/invoice-corporate.html` | Formal layout with terms and tax IDs. |

Each template links its stylesheet from `templates/styles/`. `generateInvoice` inlines that CSS before
rendering, because Puppeteer renders an HTML string without a base URL.

## Data

The `InvoiceData` type describes everything below. Every field is optional, and missing fields render
as empty. **Values are printed exactly as given**: format amounts and dates yourself
(for example with `Intl.NumberFormat`). AutoInvo does not calculate totals.

```ts
const data: InvoiceData = {
    company: { ... },
    invoice: { ... },
    billTo: { ... },
    shipTo: { ... },
    items: [{ description: 'Consulting', quantity: 10, unitPrice: '$120.00', amount: '$1,200.00' }],
    totals: { subtotal: '$1,200.00', taxRate: '10%', tax: '$120.00', total: '$1,320.00' },
};
```

### `company`

| Field | Used by |
|---|---|
| `name`, `email`, `phone` | all |
| `address` | minimal, modern |
| `cityStatePostal` | minimal |
| `website` | modern |
| `headquarters`, `fax`, `taxId` | corporate |

### `invoice`

| Field | Used by |
|---|---|
| `number`, `date`, `dueDate` | all |
| `poNumber`, `notes` | minimal |
| `notes`, `status`, `paymentMethod`, `poReference` | modern |
| `clientReference`, `purchaseOrder`, `terms` | corporate |

### `billTo`

| Field | Used by |
|---|---|
| `name`, `company`, `address`, `cityStatePostal`, `email` | all |
| `jobTitle`, `taxId`, `country` | corporate |

### `shipTo`

| Field | Used by |
|---|---|
| `company`, `address`, `cityStatePostal` | all |
| `name` | minimal, modern |
| `department`, `country` | corporate |

### `items`

Each line item has `description`, `quantity`, `unitPrice` and `amount`.

### `totals`

| Field | Notes |
|---|---|
| `subtotal`, `tax`, `total` | all templates |
| `taxRate` | shown in the tax label, e.g. `'10%'` |
| `shipping` | corporate only; the row is hidden when empty |

## From imported data

Imported column names are mapped to `description`, `quantity` and `unitPrice`, so imported rows can
become line items. See [examples/generate-invoice.mjs](../examples/generate-invoice.mjs) for a full
CSV-to-PDF script that formats the amounts.

## Your own templates

Any Handlebars template works with `generatePdfFromTemplate`. Put the CSS in a `<style>` tag:

```ts
const template = await readFile('my-invoice.html', 'utf8');
const pdf = await autoinvo.generatePdfFromTemplate(template, data);
```

`{{value}}` is HTML-escaped. Do not use triple braces `{{{value}}}` with customer data, because that
inserts raw HTML.
