'use client';

import { flexsearchStaticClient } from 'fumadocs-core/search/client/flexsearch-static';
import { useEffect } from 'react';

// The search toggles fumadocs-ui renders (the icon button and the full-width one).
const SEARCH_TOGGLE_SELECTOR = '[data-search], [data-search-full]';

// Must equal the `from` fumapress's default dialog passes (`resolveBaseUrl(BASE_URL, '/api/search')`): the static
// client caches its fetch per `from`, so a match means the dialog reuses this download instead of starting its own.
const SEARCH_INDEX_URL = `${import.meta.env.BASE_URL.replace(/\/$/, '')}/api/search`;

/**
 * Starts the search index download when a visitor points at or focuses a search button, so it is underway before the
 * dialog opens. Nothing is fetched at page load (`providerProps.search.preload: false`, BT-904).
 */
export function SearchWarmup() {
    useEffect(() => {
        const warm = (event: Event) => {
            if (event.target instanceof Element && event.target.closest(SEARCH_TOGGLE_SELECTOR)) {
                // Creating the client starts the fetch; later calls with the same `from` return the cached one.
                flexsearchStaticClient({ from: SEARCH_INDEX_URL });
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
