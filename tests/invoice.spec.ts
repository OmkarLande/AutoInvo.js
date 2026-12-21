import { describe, it, expect, afterAll } from 'vitest';
import {
    AutoInvo,
    AutoInvoError,
    ImportError,
    PdfGenerationException,
    TemplateRenderError,
    BUILT_IN_TEMPLATES,
    normalizeHeaders,
    type InvoiceData,
} from '../src/index.js';
import { loadBuiltInTemplate, renderTemplate } from '../src/templates/TemplateRenderer.js';
import { BrowserManager } from '../src/pdf/browser/BrowserManager.js';

const data: InvoiceData = {
    company: { name: 'ACME Corp', email: 'billing@acme.com', taxId: '12-345' },
    invoice: { number: 'INV-1', notes: 'Pay within 30 days', terms: 'Net 30' },
    billTo: { name: 'Jane Doe' },
    items: [
        { description: 'Widget', quantity: 2, unitPrice: '$10.00', amount: '$20.00' },
        { description: 'Gadget', quantity: 1, unitPrice: '$5.00', amount: '$5.00' },
    ],
    totals: { subtotal: '$25.00', taxRate: '10%', tax: '$2.50', total: '$27.50' },
};

describe('Built-in invoice templates', () => {
    const autoinvo = new AutoInvo();
    afterAll(() => autoinvo.close());

    it.each(BUILT_IN_TEMPLATES)('%s renders items, totals and inlined CSS', (name) => {
        const html = renderTemplate(loadBuiltInTemplate(name), data);
        expect(html).toContain('<style>');
        expect(html).not.toMatch(/<link[^>]*\.css/);
        expect(html).toContain('Widget');
        expect(html).toContain('Gadget');
        expect(html).toContain('$27.50');
        expect(html).toContain('10%');
        expect(html).not.toContain('$15,000.00'); // no leftover sample rows
    });

    it('hides the corporate shipping row when no shipping is given', () => {
        const html = renderTemplate(loadBuiltInTemplate('corporate'), data);
        expect(html).not.toContain('Shipping & Handling');
    });

    it('generateInvoice returns a PDF buffer', async () => {
        const pdf = await autoinvo.generateInvoice('modern', data, { timeout: 20000 });
        expect(pdf.toString('latin1', 0, 5)).toBe('%PDF-');
    }, 45000);

    it('throws TemplateRenderError for an unknown template', async () => {
        await expect(autoinvo.generateInvoice('fancy' as never, data)).rejects.toBeInstanceOf(TemplateRenderError);
    });
});

describe('Errors', () => {
    it('all library errors extend AutoInvoError', () => {
        for (const E of [ImportError, PdfGenerationException, TemplateRenderError]) {
            const err = new E('boom', new Error('cause'));
            expect(err).toBeInstanceOf(AutoInvoError);
            expect(err).toBeInstanceOf(E);
            expect(err.name).toBe(E.name);
            expect((err.originalError as Error).message).toBe('cause');
        }
    });

    it('wraps unexpected engine errors in PdfGenerationException', async () => {
        const failing = new AutoInvo({ generate: async () => { throw new TypeError('engine down'); } });
        await expect(failing.generatePdf('<p>x</p>')).rejects.toThrow(/PDF engine failed: engine down/);
    });
});

describe('Column mapping options', () => {
    it('mapHeaders: false keeps headers as they are', async () => {
        const result = await new AutoInvo().importCsv('Qty,Date\n1,2025-01-01', { mapHeaders: false });
        expect(result.headers).toEqual(['Qty', 'Date']);
    });

    it('normalizeHeaders is exported and can skip default aliases', () => {
        expect(normalizeHeaders(['Qty', 'Unit Cost'])).toEqual(['quantity', 'unitPrice']);
        expect(normalizeHeaders(['Qty'], { useDefaultAliases: false })).toEqual(['Qty']);
    });
});

describe('Shared browser', () => {
    it('launches Chrome once for concurrent first calls and relaunches after close', async () => {
        const [a, b] = await Promise.all([BrowserManager.getBrowser(), BrowserManager.getBrowser()]);
        expect(a).toBe(b);
        await BrowserManager.closeBrowser();
        const c = await BrowserManager.getBrowser();
        expect(c).not.toBe(a);
        expect(c.connected).toBe(true);
        await BrowserManager.closeBrowser();
    }, 60000);
});

describe('CSV encodings', () => {
    it('decodes utf16le and latin1 buffers', async () => {
        const autoinvo = new AutoInvo();
        const utf16 = await autoinvo.importCsv(Buffer.from('Name\nZoë', 'utf16le'), { encoding: 'utf16le' });
        const latin1 = await autoinvo.importCsv(Buffer.from('Name\nZoë', 'latin1'), { encoding: 'latin1' });
        expect(utf16.rows[0]).toEqual({ Name: 'Zoë' });
        expect(latin1.rows[0]).toEqual({ Name: 'Zoë' });
    });
});
