import type { Options as FlexsearchServerOptions } from 'fumadocs-core/search/flexsearch';
import type { ConfigContext, ServerPlugin } from 'fumapress';
import { type FlexsearchOptions, flexsearchPlugin } from 'fumapress/plugins/flexsearch';
import { SEARCH_INDEX_PATH } from './csp';

// A word with a lowercase-to-capital step (`drawSprite`) or an acronym run before a word (`IBTDemo`, `GPUDevice`).
const MIXED_CASE_WORD = /[A-Za-z0-9]*(?:[a-z0-9][A-Z]|[A-Z][A-Z][a-z]{2})[A-Za-z0-9]*/gu;
const CASE_BOUNDARY = /([a-z0-9])([A-Z])/gu;
// Two lowercase letters at least, so a plural acronym (`APIs`, `URLs`) stays whole.
const ACRONYM_BOUNDARY = /([A-Z])([A-Z][a-z]{2})/gu;
const COMBINING_MARKS = /[\u0300-\u036f]/gu;

/**
 * Index-time text normalization: every mixed-case word is followed by its parts (`drawSprite` becomes
 * `drawSprite draw Sprite`, `IBTDemo` becomes `IBTDemo IBT Demo`), so a `forward` index still finds `noise` in
 * `PerlinNoise`, then the result goes through FlexSearch's default normalize.
 *
 * Queries are still encoded by the browser client's default encoder, so for text without camelCase this must return
 * exactly what that default returns. Manual-sync hazard: it copies the `normalize` branch of `Encoder.encode` in
 * flexsearch's `src/encoder.js` (NFKD, strip combining marks, lowercase); `search-index.test.ts` pins the round trip.
 */
export function normalizeSearchText(text: string): string {
    return text
        .replace(
            MIXED_CASE_WORD,
            (word) => `${word} ${word.replace(CASE_BOUNDARY, '$1 $2').replace(ACRONYM_BOUNDARY, '$1 $2')}`,
        )
        .normalize('NFKD')
        .replace(COMBINING_MARKS, '')
        .toLowerCase();
}

/**
 * fumadocs-core's default `tokenize: 'full'` indexes every substring of every word, which made the static
 * `/api/search` asset 24.54 MiB against Cloudflare's 25 MiB per-asset limit (BT-885). `forward` indexes prefixes
 * only. The stock static client imports the result unchanged: FlexSearch never reads `tokenize` when searching.
 */
const SEARCH_DOCUMENT_OPTIONS = {
    tokenize: 'forward',
    encoder: { normalize: normalizeSearchText },
} satisfies NonNullable<FlexsearchServerOptions['document']>;

/**
 * `flexsearchPlugin` with `SEARCH_DOCUMENT_OPTIONS`. fumapress 0.7.3's plugin does not forward FlexSearch document
 * options, so `createPages` repeats its own six lines with them added; `init`, which registers the static search
 * dialog, is the stock one.
 */
export function staticSearchPlugin<C extends ConfigContext = ConfigContext>({
    buildIndex,
}: Required<FlexsearchOptions<NoInfer<C>>>): ServerPlugin<C> {
    return {
        ...flexsearchPlugin<C>({ buildIndex }),
        async createPages({ createApiIsomorphic }) {
            const { flexsearchFromSource } = await import('fumadocs-core/search/flexsearch');
            const render = this.mode === 'default' ? 'dynamic' : this.mode;

            const server = flexsearchFromSource(this.getLoader, {
                buildIndex: buildIndex.bind(this),
                document: SEARCH_DOCUMENT_OPTIONS,
            });

            createApiIsomorphic({
                render,
                path: SEARCH_INDEX_PATH,
                handler: render === 'static' ? server.staticGET : server.GET,
            });
        },
    };
}
