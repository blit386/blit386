import { getAuthor } from './data/authors';
import { getPostDate } from './blog-post-date';
import { pageTitle } from './page-title.mjs';

/** A blog post lives under this prefix; the listing and tag pages are not posts and carry no date. */
const BLOG_PREFIX = '/blog/';

/** The blog listing is a page of its own (`blogPlugin`) with no `index.mdx` behind it. */
const BLOG_INDEX_URL = '/blog';

export interface PageJsonLdInput {
    siteName: string;
    baseUrl: string;
    page: { url: string; data: { title?: string | undefined; description?: string | undefined; author?: unknown } };

    /** `page.data.lastModified` as read by `rawLastModified` in `press.config.tsx`; synced docs pages only. */
    lastModified?: Date | undefined;

    /** Raw page data for the post date reader (`getPostDate`); only consulted on blog posts. */
    postData?: unknown;

    /** Folder URL (`/docs/api`) to its `meta.json` title (`API`), see `folderUrlsFromGlob`. */
    folderTitles: Readonly<Record<string, string>>;

    /** URLs of folder index pages; a folder without one has no page to link a breadcrumb to. */
    folderIndexUrls: ReadonlySet<string>;
}

const validDate = (date: Date | undefined): Date | undefined =>
    date && !Number.isNaN(date.getTime()) ? date : undefined;

/** `./content/docs/api/meta.json` -> `/docs/api`. */
export function folderUrlFromContentPath(path: string): string {
    return `/${path.replace(/^\.\/content\//, '').replace(/\/?(meta\.json|index\.mdx)$/, '')}`.replace(/\/$/, '');
}

function breadcrumbs({ siteName, baseUrl, page, folderTitles, folderIndexUrls }: PageJsonLdInput) {
    const segments = page.url.split('/').filter(Boolean);
    const trail: Array<{ name: string; url: string }> = [{ name: siteName, url: '/' }];

    for (let i = 1; i < segments.length; i++) {
        const url = `/${segments.slice(0, i).join('/')}`;
        const name = folderTitles[url];

        if (name && (folderIndexUrls.has(url) || url === BLOG_INDEX_URL)) trail.push({ name, url });
    }

    trail.push({ name: page.data.title ?? segments.at(-1) ?? '', url: page.url });

    return {
        '@type': 'BreadcrumbList',
        itemListElement: trail.map(({ name, url }, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name,
            item: `${baseUrl}${url}`,
        })),
    };
}

/**
 * The page's JSON-LD, serialized for a `<script type="application/ld+json">` body.
 *
 * Every field comes from page data: `dateModified` from the synced docs `lastModified`, `datePublished` and
 * `author` from a blog post's frontmatter (the author through the same registry as the byline). A missing or
 * invalid date, or an author with no registry entry, is left out rather than guessed.
 */
export function buildPageJsonLd(input: PageJsonLdInput): string {
    const { siteName, baseUrl, page, lastModified, postData } = input;
    const description = page.data.description ?? '';
    const url = `${baseUrl}${page.url}`;

    const isHome = page.url === '/';
    const isPost = page.url.startsWith(BLOG_PREFIX);
    const published = isPost ? validDate(getPostDate({ data: postData })) : undefined;
    const modified = validDate(lastModified);
    const authorEntry = isPost && typeof page.data.author === 'string' ? getAuthor(page.data.author) : undefined;

    const graph = {
        '@context': 'https://schema.org',
        '@type': isHome ? 'WebSite' : isPost ? 'BlogPosting' : 'TechArticle',
        ...(isHome ? { name: siteName } : { headline: pageTitle(page.data.title ?? '', page.url) }),
        ...(description && { description }),
        url,
        ...(published && { datePublished: published.toISOString() }),
        ...(modified && { dateModified: modified.toISOString() }),
        ...(authorEntry && {
            author: { '@type': 'Person', name: authorEntry.name, ...(authorEntry.url && { url: authorEntry.url }) },
        }),
        ...(!isHome && {
            isPartOf: { '@type': 'WebSite', name: siteName, url: baseUrl },
            breadcrumb: breadcrumbs(input),
        }),
    };

    // Escape </ so a field value containing "</script>" cannot terminate the tag.
    // `\/` is a valid JSON escape, so parsers handle the output correctly.
    return JSON.stringify(graph).replaceAll('</', '<\\/');
}
