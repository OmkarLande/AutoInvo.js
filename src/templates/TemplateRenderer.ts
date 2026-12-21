import fs from 'node:fs';
import path from 'node:path';
import Handlebars from 'handlebars';
import { TemplateRenderError } from './TemplateRenderError.js';

export type BuiltInTemplate = 'minimal' | 'modern' | 'corporate';
export const BUILT_IN_TEMPLATES: readonly BuiltInTemplate[] = ['minimal', 'modern', 'corporate'];

/** Finds the package's templates folder: ../templates from dist/, ../../templates from src/templates/. */
function templatesDir(): string {
    const dir = [path.resolve(__dirname, '../templates'), path.resolve(__dirname, '../../templates')]
        .find((d) => fs.existsSync(path.join(d, 'invoice-minimal.html')));
    if (!dir) {
        throw new TemplateRenderError('Built-in templates folder not found in the autoinvo package.');
    }
    return dir;
}

/**
 * Loads a built-in invoice template with its stylesheet inlined, ready for `renderTemplate`.
 * The CSS is inlined because Puppeteer renders HTML strings without a base URL.
 */
export function loadBuiltInTemplate(name: BuiltInTemplate): string {
    if (!BUILT_IN_TEMPLATES.includes(name)) {
        throw new TemplateRenderError(`Unknown template "${name}". Use one of: ${BUILT_IN_TEMPLATES.join(', ')}.`);
    }
    const dir = templatesDir();
    const html = fs.readFileSync(path.join(dir, `invoice-${name}.html`), 'utf8');
    return html.replace(/<link[^>]*href=["']([^"':]+\.css)["'][^>]*>/gi, (tag, href: string) => {
        const cssPath = path.join(dir, href);
        return fs.existsSync(cssPath) ? `<style>\n${fs.readFileSync(cssPath, 'utf8')}\n</style>` : tag;
    });
}

/**
 * Renders a Handlebars template string with the given data.
 * @throws {TemplateRenderError} If the template has invalid syntax.
 */
export function renderTemplate(templateHtml: string, data: object): string {
    try {
        return Handlebars.compile(templateHtml)(data);
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw new TemplateRenderError(`Failed to render template: ${message}`, error);
    }
}
