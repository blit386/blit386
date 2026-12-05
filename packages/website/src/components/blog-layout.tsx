import { getPressContext } from 'fumapress';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { DOCS_SIDEBAR_PROPS } from './docs-sidebar';
import type { ReactNode } from 'react';
import { addAllPostsLink } from '../blog-menu';

export async function BlogLayout({ lang, children }: { lang?: string; children: ReactNode }) {
    const ctx = getPressContext();
    const source = await ctx.getLoader();
    const inherited = await ctx.layouts.defaultProps?.call(ctx, { lang });

    return (
        <DocsLayout tree={addAllPostsLink(source.getPageTree(lang))} {...inherited} {...DOCS_SIDEBAR_PROPS}>
            {children}
        </DocsLayout>
    );
}
