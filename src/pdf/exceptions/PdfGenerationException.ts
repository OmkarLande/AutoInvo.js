import { AutoInvoError } from '../../errors/AutoInvoError.js';

/**
 * Exception thrown when PDF generation fails.
 * The underlying cause, if any, is available on `originalError`.
 */
export class PdfGenerationException extends AutoInvoError {
    constructor(message: string, originalError?: unknown) {
        super(message, originalError);
        this.name = 'PdfGenerationException';
    }
}
