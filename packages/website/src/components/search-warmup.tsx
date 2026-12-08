'use client';

import { useEffect } from 'react';
import { SEARCH_INDEX_PATH } from '../csp';

// The search toggles fumadocs-ui renders (the icon button and the full-width one).
const SEARCH_TOGGLE_SELECTOR = '[data-search], [data-search-full]';

// Must equal the `from` fumapress's default dialog passes (`resolveBaseUrl(BASE_URL, '/api/search')`): the static
// client caches its fetch per `from`, so a match means the dialog reuses this download instead of starting its own.
const SEARCH_INDEX_URL = `${import.meta.env.BASE_URL.replace(/\/$/, '')}${SEARCH_INDEX_PATH}`;

/**
 * Starts the search index download when a visitor points at or focuses a search button, so it is underway before the
 * dialog opens. Nothing is fetched at page load (`providerProps.search.preload: false`, BT-904).
 */
export function SearchWarmup() {
    useEffect(() => {
        const warm = (event: Event) => {
            // A touch that scrolls past the button also fires pointerover; only a mouse, pen or focus shows intent.
            if (event instanceof PointerEvent && event.pointerType === 'touch') return;

            if (event.target instanceof Element && event.target.closest(SEARCH_TOGGLE_SELECTOR)) {
                // Imported on demand so the FlexSearch client code stays out of every page's eager bundle. Creating
                // the client starts the fetch; later calls with the same `from` return the cached one. The empty search
                // awaits that fetch, so a failed download is caught here instead of surfacing as an unhandled rejection.
                import('fumadocs-core/search/client/flexsearch-static')
                    .then(({ flexsearchStaticClient }) => flexsearchStaticClient({ from: SEARCH_INDEX_URL }).search(''))
                    .catch((error: unknown) => console.warn('Search index warm-up failed', error));
            }
        };

        document.addEventListener('pointerover', warm);
        document.addEventListener('focusin', warm);

        return () => {
            document.removeEventListener('pointerover', warm);
            document.removeEventListener('focusin', warm);
        };
    }, []);

    return null;
}
