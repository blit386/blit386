import { Children, cloneElement, Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';
import type { AppContext } from 'fumapress';
import { pageTitle } from './page-title.mjs';

type MetaPage = AppContext['$context']['page'];

/**
 * A page's head block: `<title>` and `og:title` through `pageTitle` (`src/page-title.mjs`), then what fumapress's
 * internal `renderPageMeta` renders after them - `og:description`, the site's `meta.page()` block from
 * `press.config.tsx`, and every `ctx.data['core:page-meta']` hook (notably `takumiPlugin`'s
 * `og:image`/`width`/`height`). fumapress's own version puts the raw `page.data.title` in `<title>`, and since React
 * renders it from the RSC payload, no HTML post-processing can change what the live tab shows (BT-893).
 *
 * Used by `BlogPage` (which replaces fumapress's blog layout) and, through `replaceFrameworkPageMeta`, by the docs
 * layout. `getPressContext()`'s public `AppContext` exposes both pieces (`metaConfig` and `data`), so nothing here
 * reaches into fumapress internals.
 */
export function renderPageMeta(page: MetaPage, ctx: AppContext) {
    if (!page.data.title) throw new Error(`[page-meta] ${page.url} has no title`);
    const title = pageTitle(page.data.title, page.url);

    return (
        <>
            <title>{title}</title>
            <meta property="og:title" content={title} />
            {page.data.description && <meta property="og:description" content={page.data.description} />}
            {ctx.metaConfig?.page?.call(ctx, page)}
            {ctx.data['core:page-meta']?.map((hook, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: hooks come from the static plugin chain (press.config.tsx .plugins(...)), never reordered at runtime
                <Fragment key={i}>{hook(page)}</Fragment>
            ))}
        </>
    );
}

/** fumapress's `renderPageMeta` returns a Fragment whose first child is the `<title>`. */
const isFrameworkPageMeta = (node: ReactNode): boolean => {
    if (!isValidElement<{ children?: ReactNode }>(node) || node.type !== Fragment) return false;
    const [first] = Children.toArray(node.props.children);

    return isValidElement(first) && first.type === 'title';
};

/**
 * A `layoutProps.children` transformer for `createDocsLayoutPage`, which renders fumapress's `renderPageMeta(page)`
 * as the docs layout's first child: swaps that child for `meta` (`renderPageMeta` above). Throws when the first child
 * is not fumapress's meta, so a fumapress upgrade that moves it fails the build instead of shipping two titles.
 * fumapress still builds the discarded block, so `meta.page()` and the `core:page-meta` hooks run twice per docs page:
 * keep them free of side effects.
 */
export const replaceFrameworkPageMeta =
    (meta: ReactElement) =>
    (nodes: ReactNode): ReactNode => {
        const [first, ...rest] = Children.toArray(nodes);

        if (!isFrameworkPageMeta(first)) {
            throw new Error(
                '[page-meta] createDocsLayoutPage no longer renders its page meta as the first layout child; re-check BT-893',
            );
        }

        return [<Fragment key="page-meta">{meta}</Fragment>, ...rest];
    };

/**
 * A `pageProps.children` transformer for `createDocsLayoutPage`, whose first page child is the heading
 * (`<DocsTitle>{page.data.title}</DocsTitle>`): replaces that heading's text with `heading` (`headingTitle` in
 * `src/page-title.mjs`), leaving `page.data.title` - and so the sidebar - alone. `DocsTitle` is a client component,
 * so the heading is recognized by its text, `title`; anything else in first place throws and fails the build.
 */
export const replaceDocsHeading =
    (title: string, heading: string) =>
    (nodes: ReactNode): ReactNode => {
        const [first, ...rest] = Children.toArray(nodes);

        if (!isValidElement<{ children?: ReactNode }>(first) || first.props.children !== title) {
            throw new Error(
                '[page-meta] createDocsLayoutPage no longer renders the page heading as the first page child; re-check BT-893',
            );
        }

        return [cloneElement(first, undefined, heading), ...rest];
    };
