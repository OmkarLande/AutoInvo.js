import { HeaderMapping } from '../HeaderMappingEngine.js';

export interface ImportOptions {
    /** CSV only. Auto-detected when omitted. */
    delimiter?: string;
    /** CSV only, used when the source is a Buffer. Defaults to 'utf8'. */
    encoding?: 'utf8' | 'utf16le' | 'latin1';
    /** CSV only. Auto-detected when omitted. */
    newline?: '\r' | '\n' | '\r\n';
    /** CSV only. Defaults to '"'. */
    quoteChar?: string;
    /** CSV only. Defaults to '"'. */
    escapeChar?: string;
    /** Your own header -> standard key mappings. These win over the built-in aliases. */
    customHeaderMap?: HeaderMapping;
    /** Map common header names to standard keys (e.g. "Qty" -> "quantity"). Defaults to true. */
    mapHeaders?: boolean;

    /** XLSX only. Defaults to the first sheet. */
    sheetIndex?: number;
    /** XLSX only. Wins over sheetIndex. */
    sheetName?: string;
}
