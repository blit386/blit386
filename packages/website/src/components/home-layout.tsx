import type { ReactNode } from 'react';
import { getPressContext } from 'fumapress';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { addAllPostsLink } from '../blog-menu';
import { DOCS_SIDEBAR_PROPS } from './docs-sidebar';
import styles from './home-layout.module.css';

/**
 * The container for `/`: the docs left menu and a content area with no title block or table of contents. Passed to
 * fumapress's `createHomeLayoutPage` as `layout` in `press.config.tsx` - a `DocsPage` would cap the width, which the
 * full-width game band cannot live with.
 */
export async function HomeContainer({ lang, children }: { lang?: string | undefined; children: ReactNode }) {
    const source = await getPressContext().getLoader();

    return (
        <DocsLayout
            {...DOCS_SIDEBAR_PROPS}
            tree={addAllPostsLink(source.getPageTree(lang))}
            themeSwitch={{ enabled: false }}
        >
            <main className={`prose ${styles.home}`}>{children}</main>
        </DocsLayout>
    );
}
