# Changelog

## 0.1.2

Security release. No API changes.

- Excel files are now read with SheetJS 0.20.3 (`@e965/xlsx`, SheetJS's own release republished on npm). The old
  `xlsx` 0.18.5 let a crafted file cause prototype pollution or hang the process, and has no fix on npm.
- Raised the minimum `handlebars`, `papaparse` and `puppeteer` versions to ones without known vulnerabilities.

## 0.1.1

- README: link to the PyPI package, npm version badge. No code changes.

## 0.1.0

First release.

- `AutoInvo` facade: `importCsv`, `importXlsx`, `generateInvoice`, `generatePdfFromTemplate`, `generatePdf`, `close`.
- CSV and XLSX importers that return flat rows (`ImportResult`).
- Column mapping: common header names are normalized to standard keys (`customHeaderMap`, `mapHeaders`).
- Three built-in Handlebars invoice templates: `minimal`, `modern`, `corporate`.
- In-memory HTML-to-PDF rendering with Puppeteer, sharing one headless Chrome.
- Errors: `AutoInvoError` base, `ImportError`, `TemplateRenderError`, `PdfGenerationException`.
- Ships ESM and CommonJS builds with TypeScript types.
