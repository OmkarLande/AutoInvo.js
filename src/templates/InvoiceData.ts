/**
 * Data accepted by the built-in invoice templates.
 * Every field is optional; values are printed as given, so pass amounts already
 * formatted (e.g. "$1,500.00"). Extra fields are allowed for custom templates.
 */
export interface InvoiceParty {
    name?: string;
    company?: string;
    address?: string;
    cityStatePostal?: string;
    email?: string;
    phone?: string;
    country?: string;
    [key: string]: unknown;
}

export interface InvoiceLineItem {
    description: string;
    quantity: string | number;
    unitPrice: string | number;
    amount: string | number;
    [key: string]: unknown;
}

export interface InvoiceData {
    company?: InvoiceParty & {
        website?: string;
        tagline?: string;
        headquarters?: string;
        fax?: string;
        taxId?: string;
    };
    invoice?: {
        number?: string;
        date?: string;
        dueDate?: string;
        poNumber?: string;
        poReference?: string;
        purchaseOrder?: string;
        clientReference?: string;
        status?: string;
        paymentMethod?: string;
        notes?: string;
        terms?: string;
        [key: string]: unknown;
    };
    billTo?: InvoiceParty & { jobTitle?: string; taxId?: string };
    shipTo?: InvoiceParty & { department?: string };
    items?: InvoiceLineItem[];
    totals?: {
        subtotal?: string | number;
        /** Shown next to the tax label, e.g. "10%". */
        taxRate?: string;
        tax?: string | number;
        /** Corporate template only; the row is hidden when empty. */
        shipping?: string | number;
        total?: string | number;
    };
    [key: string]: unknown;
}
