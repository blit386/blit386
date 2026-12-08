import type { AppContext } from 'fumapress';
import { FEDIVERSE_HANDLE } from '../data/site';
import { pageTitle } from '../page-title.mjs';

/** Dimensions of the hand-rolled `/blog.webp` OG image (press.config.tsx); must match the
 * `width`/`height` passed to its `ImageResponse` call, the same coupling `takumiPlugin` keeps
 * internally for every content-loader page. */
export const BLOG_INDEX_OG_IMAGE_WIDTH = 1200;
export const BLOG_INDEX_OG_IMAGE_HEIGHT = 630;

interface ListingMetaOptions {
    /** Only `/blog` itself carries this: `takumiPlugin` generates an OG image per content-loader
     * page (`packages/blit386/docs/...`, `content/blog/...`), and every route this file covers -
     * the index, the tags listing, and each tag - is a plugin-created route rather than one of
     * those. `/blog` gets a hand-rolled equivalent (`press.config.tsx`, `/blog.webp`); the tags
     * routes do not, since no template exists for what a per-tag card should show. */
    ogImage?: { width: number; height: number };

    /** Only `/blog` carries a JSON-LD `Blog` block; the tags listing and per-tag pages are
     * navigational, not content the site wants indexed as structured data. */
    jsonLd?: boolean;

    /** The tags listing and per-tag pages: thin lists of links to posts that are indexed on their
     * own, so they ask search engines not to index them but still follow their links. */
    noindex?: boolean;
}

/**
 * Shared by `renderBlogIndexMeta`, `renderBlogTagsMeta`, and `renderBlogTagMeta` below: none of
 * `/blog`, `/blog/tags`, or `/blog/tags/<tag>` key off a single `Page`, so neither fumapress's own
 * `renderPageMeta` nor ours (`src/page-meta.tsx`) has anything to call for any of them -
 * `createBlogIndexPage()`/`createBlogTagsPage()`/`createBlogTagPage()` never call it either, which
 * left all three shipping with no `<title>` at all.
 */
function renderListingMeta(
    ctx: AppContext,
    path: string,
    title: string,
    description: string,
    options: ListingMetaOptions = {},
) {
    const url = ctx.siteConfig.baseUrl ? `${ctx.siteConfig.baseUrl}${path}` : path;
    const fullTitle = pageTitle(title, path);

    // Escape </ so a field value containing "</script>" cannot terminate the tag, mirroring
    // press.config.tsx's meta.page(). \/ is a valid JSON escape, so parsers handle it correctly.
    const jsonLd = options.jsonLd
        ? JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Blog',
              name: title,
              description,
              url,
          }).replaceAll('</', '<\\/')
        : undefined;

    return (
        <>
            <title>{fullTitle}</title>
            <meta name="description" content={description} />

            <meta property="og:title" content={fullTitle} />
            <meta property="og:description" content={description} />
            <meta property="og:url" content={url} />
            <meta property="og:type" content="website" />
            <meta property="og:site_name" content={ctx.siteConfig.name} />

            {options.noindex && <meta name="robots" content="noindex, follow" />}

            {options.ogImage && (
                <>
                    <meta
                        property="og:image"
                        content={
                            ctx.siteConfig.baseUrl
                                ? new URL(`${path}.webp`, ctx.siteConfig.baseUrl).href
                                : `${path}.webp`
                        }
                    />
                    <meta property="og:image:width" content={String(options.ogImage.width)} />
                    <meta property="og:image:height" content={String(options.ogImage.height)} />
                    <meta property="twitter:card" content="summary_large_image" />
                </>
            )}

            <meta name="fediverse:creator" content={FEDIVERSE_HANDLE} />

            <link rel="canonical" href={url} />

            {jsonLd && (
                // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD requires raw script content; data is static site copy, not user input
                <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
            )}
        </>
    );
}

/** `/blog` - see `renderListingMeta`'s doc comment for why this doesn't call fumapress's own
 * `renderPageMeta`. Carries the JSON-LD `Blog` block and, now that `/blog.webp` exists
 * (`press.config.tsx`), the same `og:image`/`width`/`height`/`twitter:card` set `takumiPlugin`
 * emits for a real content-loader page. */
export function renderBlogIndexMeta(ctx: AppContext, indexPath: string, title: string, description: string) {
    return renderListingMeta(ctx, indexPath, title, description, {
        jsonLd: true,
        ogImage: { width: BLOG_INDEX_OG_IMAGE_WIDTH, height: BLOG_INDEX_OG_IMAGE_HEIGHT },
    });
}

/** `/blog/tags` - see `renderListingMeta`'s doc comment. No OG image: out of scope, no template
 * exists for what a tags-listing card should show. */
export function renderBlogTagsMeta(ctx: AppContext, tagsPath: string, title: string, description: string) {
    return renderListingMeta(ctx, tagsPath, title, description, { noindex: true });
}

/** Meta descriptions stay within 70-160 characters (BT-898); scripts/__tests__/page-description-length.test.mjs
 * repeats the ceiling for the hand-authored pages. */
export const DESCRIPTION_MAX_LENGTH = 160;

/** The full wording for short tag names; a long tag name drops the generic tail instead of passing the ceiling.
 * shortcut: a tag name of 128 or more characters still passes the ceiling, since tags are short slugs. */
export function blogTagDescription(siteName: string, tag: string) {
    const lead = `All ${siteName} blog posts tagged "${tag}"`;
    const full = `${lead}: release notes, feature write-ups, and engine updates filed under this topic.`;

    return full.length <= DESCRIPTION_MAX_LENGTH ? full : `${lead}.`;
}

/** `/blog/tags/<tag>` - see `renderListingMeta`'s doc comment. `title`/`description` are synthetic
 * (there is no `Page` backing a tag), and, like `renderBlogTagsMeta`, there is no OG image. */
export function renderBlogTagMeta(ctx: AppContext, tagsPath: string, tag: string) {
    const title = `Tag "${tag}"`;
    const description = blogTagDescription(ctx.siteConfig.name, tag);

    return renderListingMeta(ctx, `${tagsPath}/${tag}`, title, description, { noindex: true });
}
