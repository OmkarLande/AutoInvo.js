import { HeaderMapping } from '../HeaderMappingEngine.js';

export interface ImportOptions {
    // CSV Options
    delimiter?: string;
    encoding?: 'utf8' | 'utf16' | 'latin1';
    newline?: string;
    quoteChar?: string;
    escapeChar?: string;
    /** Your own header -> standard key mappings. These win over the built-in aliases. */
    customHeaderMap?: HeaderMapping;
    /** Map common header names to standard keys (e.g. "Qty" -> "quantity"). Defaults to true. */
    mapHeaders?: boolean;

    // XLSX Options
    sheetIndex?: number;
    sheetName?: string;
    range?: string | number;
}
