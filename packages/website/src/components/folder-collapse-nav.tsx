'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'fumadocs-core/framework';
import { handleMenuClick, updateMarks } from '../folder-scope';

/**
 * Collapsing a left-menu folder while reading a page inside it opens the folder's own page, so the menu never hides
 * where you are. fumadocs-ui's chevron only toggles, and takes no handler a server layout could pass, hence the
 * document listener (capture phase: it reads the folder before the library closes it). Mounted once, in the root layout.
 *
 * A folder with no page cannot be followed, and the narrow-screen drawer closes on every navigation, so both only
 * collapse and keep their color while the page read stays inside them. A folder closed before the page read was inside
 * it is marked on arrival. The rules live in `../folder-scope.ts`.
 */
export function FolderCollapseNav() {
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => updateMarks(document, pathname), [pathname]);

    useEffect(() => {
        const onClick = (event: MouseEvent) => {
            if (!(event.target instanceof Element)) {
                return;
            }

            const href = handleMenuClick(event.target, window.location.pathname);

            if (href) {
                router.push(href);
            }
        };

        document.addEventListener('click', onClick, true);

        return () => document.removeEventListener('click', onClick, true);
    }, [router]);

    return null;
}
