// Imports line items from items.csv and writes invoice.pdf.
// Run from the repository root after `npm run build`:  node examples/generate-invoice.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { AutoInvo } from '../dist/index.mjs';

const money = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const TAX_RATE = 0.1;
const autoinvo = new AutoInvo();

try {
    // "Item", "Qty" and "Rate" are mapped to description, quantity and unitPrice.
    const { rows } = await autoinvo.importCsv(await readFile(new URL('items.csv', import.meta.url)));
    const lines = rows.map((r) => ({ ...r, total: Number(r.quantity) * Number(r.unitPrice) }));
    const subtotal = lines.reduce((sum, l) => sum + l.total, 0);
    const tax = subtotal * TAX_RATE;

    const pdf = await autoinvo.generateInvoice('modern', {
        company: { name: 'ACME Corp', address: '1 Main St', email: 'billing@acme.example', phone: '(512) 555-0100', website: 'acme.example' },
        invoice: { number: 'INV-0001', date: 'Dec 1, 2026', dueDate: 'Dec 31, 2026', status: 'DUE', notes: 'Thank you for your business!' },
        billTo: { name: 'Jane Doe', company: 'Sunrise Tech', address: '200 Mission St', cityStatePostal: 'San Francisco, CA 94105' },
        items: lines.map((l) => ({
            description: l.description,
            quantity: l.quantity,
            unitPrice: money(Number(l.unitPrice)),
            amount: money(l.total),
        })),
        totals: { subtotal: money(subtotal), taxRate: '10%', tax: money(tax), total: money(subtotal + tax) },
    });

    const out = new URL('invoice.pdf', import.meta.url);
    await writeFile(out, pdf);
    console.log(`Wrote ${fileURLToPath(out)} (${pdf.length} bytes)`);
} finally {
    await autoinvo.close();
}
