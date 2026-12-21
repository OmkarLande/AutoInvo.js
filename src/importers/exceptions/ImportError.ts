import { AutoInvoError } from '../../errors/AutoInvoError.js';

/**
 * Exception thrown when CSV/XLSX import fails.
 * The underlying cause, if any, is available on `originalError`.
 */
export class ImportError extends AutoInvoError {
    constructor(message: string, originalError?: unknown) {
        super(message, originalError);
        this.name = 'ImportError';
    }
}
