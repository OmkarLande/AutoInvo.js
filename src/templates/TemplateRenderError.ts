import { AutoInvoError } from '../errors/AutoInvoError.js';

/**
 * Exception thrown when a template cannot be found or rendered.
 */
export class TemplateRenderError extends AutoInvoError {
    constructor(message: string, originalError?: unknown) {
        super(message, originalError);
        this.name = 'TemplateRenderError';
    }
}
