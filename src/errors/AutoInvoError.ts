/**
 * Base class for every error AutoInvo throws. Catch this to handle all library errors.
 */
export class AutoInvoError extends Error {
    constructor(message: string, public readonly originalError?: unknown) {
        super(message);
        this.name = 'AutoInvoError';
        Object.setPrototypeOf(this, new.target.prototype);
    }
}
