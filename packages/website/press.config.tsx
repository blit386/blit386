import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentProps, ReactNode } from 'react';
import type { Page, PageData } from 'fumadocs-core/source';
import { defineConfig } from 'fumapress';
import type { ConfigContext, ServerPlugin } from 'fumapress';
import { ImageResponse } from 'takumi-js/response';
import { fumadocsMdx } from 'fumapress/adapters/mdx';
import { linkValidationPlugin } from 'fumapress/plugins/link-validation';
import { llmsPlugin } from 'fumapress/plugins/llms.txt';
import { sitemapPlugin } from 'fumapress/plugins/sitemap';
import { blogPlugin } from 'fumapress/plugins/blog';
import { takumiPlugin } from 'fumapress/plugins/takumi';
import { createRootLayout } from 'fumapress/layouts/root';
import { createDocsLayoutPage } from 'fumapress/layouts/docs';
import { createHomeLayoutPage } from 'fumapress/layouts/home';
import { createLayoutSwitch } from 'fumapress/layouts/switch';
import { blogPostDateAdapter } from './src/blog-post-date';
import { buildPageJsonLd, folderUrlFromContentPath } from './src/page-json-ld';
import { CHANNEL_DESCRIPTION, feedPlugin } from './src/feed';
import { markdownNegotiationPlugin } from './src/markdown-negotiation';
import { mcpServerPlugin } from './src/mcp-server';
import { methodGuardPlugin } from './src/method-guard';
import { staticSearchPlugin } from './src/search-index';
import { channelHeadersPlugin } from './src/channel-headers';
import { cspNoncePlugin } from './src/csp-nonce';
import { analyticsProxyPlugin, EVENT_PATH, SITE_SCRIPT_PATH } from './src/analytics-proxy';
import { AuthorByline } from './src/components/author-byline';
import { BLOG_TITLE, BlogIndexPage } from './src/components/blog-index';
import { BlogLayout } from './src/components/blog-layout';
import { BlogPage } from './src/components/blog-page';
import { BlogTagPage, BlogTagsPage } from './src/components/blog-tags-page';
import { BLOG_INDEX_OG_IMAGE_HEIGHT, BLOG_INDEX_OG_IMAGE_WIDTH } from './src/components/blog-page-meta';
import { DOCS_SIDEBAR_PROPS } from './src/components/docs-sidebar';
import { addAllPostsLink, BLOG_URL } from './src/blog-menu';
import { FolderCollapseNav } from './src/components/folder-collapse-nav';
import { CommunityConnect } from './src/components/community-connect';
import { ChannelBanner } from './src/components/channel-banner';
import { SearchWarmup } from './src/components/search-warmup';
import { DemoEmbed } from './src/components/demo-embed';
import { DemoShowcase } from './src/components/demo-showcase';
import { VideoEmbed } from './src/components/video-embed';
import { HomeContainer } from './src/components/home-layout';
import { HomeStart } from './src/components/home-start';
import { NotFound } from './src/components/not-found';
import { PromptBox } from './src/components/prompt-box';
import { ApiAvailability } from './src/components/api-availability';
import { PageChangelog } from './src/components/page-changelog';
import { Since } from './src/components/since-badge';
import { TwoslashPopupContent } from './src/components/twoslash-popup';
import { FEDIVERSE_HANDLE, SITE_NAME } from './src/data/site';
import defaultMdxComponents, { createRelativeLink } from 'fumadocs-ui/mdx';
import { Accordion, Accordions } from 'fumadocs-ui/components/accordion';
import { File, Files, Folder } from 'fumadocs-ui/components/files';
import { InlineTOC } from 'fumadocs-ui/components/inline-toc';
import { Step, Steps } from 'fumadocs-ui/components/steps';
import { Tab, Tabs } from 'fumadocs-ui/components/tabs';
import { TypeTable } from 'fumadocs-ui/components/type-table';
import { Popup, PopupTrigger } from 'fumadocs-twoslash/ui';
import { blog, docs } from './.source/server';
import { NEXT_CHANNEL } from './src/channel-vars.mjs';
import { headingTitle, pageTitle } from './src/page-title.mjs';
import { renderPageMeta, replaceDocsHeading, replaceFrameworkPageMeta } from './src/page-meta';

// Set in the deploy-website-next CI job (see .github/workflows/deploy.yml), which bakes it into the
// static HTML. The deployed next Worker sees it again at run time: scripts/patch-wrangler.mjs writes it
// as a var and nodejs_compat copies vars into process.env, which is why the request-time /feed.xml
// links to next.blit386.dev. Plugins that run per request read c.env instead (src/channel-headers.ts).
const IS_NEXT_CHANNEL = process.env.BLIT386_CHANNEL === NEXT_CHANNEL;

const SITE_BASE_URL = IS_NEXT_CHANNEL ? 'https://next.blit386.dev' : 'https://blit386.dev';
const PRODUCTION_SITE_URL = 'https://blit386.dev';
// The generated Build a Game subpages. Manual-sync hazard: the section name is SECTION in
// scripts/sync-kit-pages.mjs, which is a build script with import-time side effects, so it is not imported here.
const KIT_PAGES_PREFIX = '/docs/build-a-game/';

// Reads and caches the Departure Mono font file used for Open Graph image generation
// (`takumiPlugin` below), so disk access happens once per Worker isolate rather than per request.
const getDepartureMono = (() => {
    let cache: Buffer | undefined;
    return () => (cache ??= readFileSync(join(process.cwd(), 'public/fonts/DepartureMono-Regular.otf')));
})();

// Reads and caches the Open Graph logo as a base64 data URL, for the same reason as
// `getDepartureMono` above - Takumi needs it inline, not as a file path.
const getOgLogoDataUrl = (() => {
    let cache: string | undefined;
    return () => {
        if (!cache) {
            const data = readFileSync(join(process.cwd(), 'public/logo/og.png'));
            cache = `data:image/png;base64,${data.toString('base64')}`;
        }
        return cache;
    };
})();

const rootLayout = createRootLayout({
    providerProps: {
        // fumadocs turns `disableTransitionOnChange` on, which adds and removes a `* { transition: none }` style on
        // every load, not only on a theme change, and each step restyles the whole page (#1313).
        theme: { defaultTheme: 'system', disableTransitionOnChange: false },

        // Mount the search dialog on first open, not at load: mounting creates the static client, which
        // fetches the whole /api/search index (about 2.2 MB compressed) on every page view otherwise.
        search: { preload: false },
    },
});

// Twoslash popovers open on hover with no wait. `delay` also times the close, so `TwoslashPopupContent` sits flush
// against its token: entering it cancels the pending close before it fires.
const InstantPopup = (props: ComponentProps<typeof Popup>) => <Popup {...props} delay={0} />;

/**
 * Page-data shape carried by the `docs` collection's schema `.extend()` in `source.config.ts`:
 * `lastModified` is injected into every synced page's frontmatter by
 * `scripts/sync-docs-from-engine.mjs`. `createDocsLayoutPage` is generic over `ConfigContext`
 * but defaults to a bare `PageData`, so this narrows `page.data` for the `render()` callback
 * below without threading the full multi-source (`docs` + `blog`) content type through it.
 */
interface DocsPageData extends PageData {
    /**
     * Declared `z.coerce.date()` in the schema, so this is `Date | undefined` per the
     * generated `Page` type - but `async: true` collections expose `page.data` from the raw
     * frontmatter object without running that coercion, so the ACTUAL runtime value is the ISO
     * string from the MDX frontmatter (confirmed by logging it during a real build), never a
     * `Date` instance. This field's static type does not match its runtime value; read it via
     * `rawLastModified(page)` below rather than trusting `page.data.lastModified` directly.
     */
    lastModified?: Date | undefined;
}

/**
 * Reads `page.data.lastModified` as the string it actually is at runtime (see the field's
 * doc comment on `DocsPageData` for why its declared `Date` type is not trustworthy), coercing
 * defensively in case a future fix makes the declared type accurate.
 */
const rawLastModified = (page: { data: DocsPageData }): Date | undefined => {
    const value = page.data.lastModified as unknown as Date | string | undefined;

    if (value === undefined || value === null || value === '') {
        return undefined;
    }

    return value instanceof Date ? value : new Date(value);
};

/** Folder titles from the content tree's `meta.json` files (`/docs/api` -> `API`) for the JSON-LD breadcrumbs. */
const FOLDER_TITLES: Record<string, string> = Object.fromEntries(
    Object.entries(import.meta.glob<{ title: string }>('./content/*/**/meta.json', { eager: true, import: 'default' }))
        .filter(([, meta]) => typeof meta.title === 'string')
        .map(([path, meta]) => [folderUrlFromContentPath(path), meta.title]),
);

/** Folders with a page of their own: an `index.mdx`, plus the blog listing, which `blogPlugin` serves with none. */
const FOLDER_INDEX_URLS: ReadonlySet<string> = new Set([
    '/blog',
    ...Object.keys(import.meta.glob('./content/**/index.mdx')).map(folderUrlFromContentPath),
]);

interface DocsLayoutContext extends ConfigContext {
    page: Page<string | undefined, DocsPageData>;
}

const docsPageLayout = createDocsLayoutPage<DocsLayoutContext>({
    /**
     * Renders the doc body directly (instead of leaving it to the default `render-body`
     * fallback) so the last-updated date can be appended after it.
     *
     * There is deliberately no "Edit on GitHub" link here: this is a single-maintainer site,
     * so the link's only ever audience already has the source open locally, and the
     * framework's built-in resolver (`getGitHubFileUrl`) would have pointed at this package's
     * generated MDX rather than the true source in `packages/blit386` regardless.
     */
    async render(page) {
        let body: ReactNode;

        for (const adapter of this.adapters) {
            const rendered = await adapter['core:render-body']?.call(this, page);

            if (rendered !== undefined) {
                body = rendered;
                break;
            }
        }

        if (body === undefined) {
            throw new Error('[press.config] docsPageLayout: no adapter could render this page body');
        }

        // Deliberately NOT returning `lastModified` here to feed the framework's own
        // `<PageLastUpdate>` (rendered automatically by `createDocsLayoutPage` whenever
        // `result.lastModified` is truthy): that component keeps the date in client state
        // (`useState` + `useEffect`) and calls `value.toLocaleDateString()` on it directly with
        // no coercion, unconditionally assuming a real `Date` instance. `page.data.lastModified`
        // is declared `z.coerce.date()` in the schema, but `async: true` collections expose
        // `page.data` from the raw frontmatter object without running that coercion - confirmed
        // by logging the value during a real build: it is the ISO string from the MDX
        // frontmatter (e.g. `"2026-07-06T19:37:01.000Z"`), never a `Date`. Calling
        // `.toLocaleDateString()` on that string throws (a string has no such method) - this
        // crashed client-side hydration with `TypeError: e.toLocaleDateString is not a function`
        // before this fix. Coerce explicitly with `new Date(...)` and render the formatted
        // result as plain server-rendered text below, bypassing the built-in component (and the
        // client/serialization boundary) entirely.
        const lastModified = rawLastModified(page);
        // `timeZone: 'UTC'` keeps the formatted date reproducible across build machines - this
        // is a static build, so the date is baked in once at build time, not reformatted
        // per-viewer; without it, a commit within ~12h of UTC midnight could render as a
        // different calendar day depending on which timezone the build happened to run in.
        const formattedLastModified =
            lastModified && !Number.isNaN(lastModified.getTime())
                ? lastModified.toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      timeZone: 'UTC',
                  })
                : undefined;

        const { title } = page.data;

        if (!title) {
            throw new Error(`[press.config] docsPageLayout: ${page.url} has no title`);
        }

        return {
            layoutProps: {
                ...DOCS_SIDEBAR_PROPS,
                tree: addAllPostsLink((await this.getLoader()).getPageTree(page.locale)),
                // fumapress's own page meta puts the raw `page.data.title` in `<title>`; swap in ours (BT-893).
                children: [replaceFrameworkPageMeta(renderPageMeta(page, this))],
            },
            // An API page's heading says "Audio API reference" too; the sidebar keeps the raw title.
            pageProps: {
                children: [replaceDocsHeading(title, headingTitle(title, page.url))],
            },
            body: (
                <>
                    {body}
                    {formattedLastModified && (
                        <p className="text-sm text-fd-muted-foreground">Last updated on {formattedLastModified}</p>
                    )}
                </>
            ),
        };
    },
});

/**
 * The layout for `/` alone: the docs left menu, no title block or table of contents (`HomeContainer`). The page still
 * comes from `content/index.mdx`, so llms.txt, markdown negotiation, the sitemap, the MCP server and the share image read it
 * like any other page.
 */
const homePageLayout = createHomeLayoutPage({ layout: HomeContainer });

/**
 * Global head.
 *
 * Font preloads, analytics, and feed link injected into every page's <head>.
 *
 * Keep the fonts.vancura.dev preloads: without them body text flashes in the fallback font. See "First paint" in
 * CLAUDE.md.
 */
const GLOBAL_HEAD = (
    <>
        {IS_NEXT_CHANNEL && <meta name="robots" content="noindex" />}

        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />

        <link rel="preconnect" href="https://fonts.vancura.dev" crossOrigin="" />
        <link rel="dns-prefetch" href="https://fonts.vancura.dev" />
        <link
            rel="preload"
            href="https://fonts.vancura.dev/PragmataPro-R.woff2"
            as="font"
            type="font/woff2"
            crossOrigin=""
        />
        <link
            rel="preload"
            href="https://fonts.vancura.dev/DegularText-Regular.woff2"
            as="font"
            type="font/woff2"
            crossOrigin=""
        />
        <link
            rel="preload"
            href="https://fonts.vancura.dev/DegularText-Semibold.woff2"
            as="font"
            type="font/woff2"
            crossOrigin=""
        />

        <link rel="preload" href="/fonts/DepartureMono-Regular.woff2" as="font" type="font/woff2" crossOrigin="" />

        <script async={true} src={SITE_SCRIPT_PATH} />
        <script>
            {`window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};plausible.init({endpoint:'${EVENT_PATH}'})`}
        </script>

        <script defer={true} src="/webmcp.js" />
        <link rel="alternate" type="application/rss+xml" title="BLIT386 Blog" href="/feed.xml" />
        <link rel="me" href="https://mastodon.gamedev.place/@blit386" />
    </>
);

/**
 * Builds the Open Graph image content rendered by `takumiPlugin` below.
 *
 * Takumi renders this tree through a Satori-like layout engine, not a browser, so only inline
 * styles work here - Tailwind classes and `src/app.css` do not apply.
 */
function buildOgNode(title: string | undefined, description: string | undefined) {
    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '60px 72px',
                width: '100%',
                height: '100%',
                background: '#c2c3c7',
                fontFamily: 'DepartureMono',
            }}
        >
            <img
                src={getOgLogoDataUrl()}
                width={180}
                height={156}
                style={{ display: 'flex', marginTop: '10px' }}
                alt="BLIT386 Logo"
            />

            <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div
                    style={{
                        fontSize: 64,
                        color: '#000000',
                        lineHeight: 1.1,
                        marginBottom: 24,
                        textWrap: 'balance',
                    }}
                >
                    {title ?? 'BLIT386'}
                </div>

                {description && (
                    <div
                        style={{
                            fontSize: 22,
                            color: '#555',
                            lineHeight: 1.4,
                            textWrap: 'balance',
                            marginLeft: '-2px',
                        }}
                    >
                        {description}
                    </div>
                )}
            </div>
        </div>
    );
}

/**
 * Hand-rolled equivalent of `takumiPlugin`'s own `core:page-meta` OG-image route (below), for
 * `/blog` specifically. `takumiPlugin` only builds images for pages returned by
 * `this.getLoader().getPages()` (`packages/blit386/docs/...`, `content/blog/...`); `/blog` is a
 * route `blogPlugin` registers itself, not a loader page, so it never gets one - confirmed via
 * `curl -sI https://blit386.dev/blog.webp` returning 404 where a real content page's `.webp`
 * returns 200. `takumiPlugin` exposes no option to register an extra image page, so this
 * registers its own `createApiIsomorphic` route with the same signature takumi.js uses for a
 * single page: same 1200x630 geometry (`BLOG_INDEX_OG_IMAGE_WIDTH`/`HEIGHT`, shared with the
 * `og:image:width`/`height` meta tags in `blog-page-meta.tsx` so the two can't drift), same
 * `format: 'webp'`, reusing `buildOgNode` so the card looks like every other page's.
 */
function blogIndexOgImagePlugin<C extends ConfigContext = ConfigContext>(): ServerPlugin<C> {
    return {
        name: 'core:blog-index-og-image',
        createPages({ createApiIsomorphic }) {
            createApiIsomorphic({
                render: this.mode === 'default' ? 'static' : this.mode,
                path: '/blog.webp',
                handler: async () =>
                    new ImageResponse(buildOgNode(BLOG_TITLE, CHANNEL_DESCRIPTION), {
                        width: BLOG_INDEX_OG_IMAGE_WIDTH,
                        height: BLOG_INDEX_OG_IMAGE_HEIGHT,
                        fonts: [{ name: 'DepartureMono', data: getDepartureMono() }],
                        format: 'webp',
                    }),
            });
        },
    };
}

// Top-level Fumapress config: content sources, build mode, and SEO meta here; plugins,
// MDX adapters, and layouts are chained on below via `.plugins()`, `.adapters()`, `.layouts()`.
export default defineConfig({
    content: {
        docs: docs.toFumadocsSource(),
        blog: blog.toFumadocsSource({ baseDir: 'blog' }),
    },

    /**
     * Build a fully static site. On Cloudflare Workers the dynamic FlexSearch
     * endpoint rebuilt the entire index per cold isolate, exceeding the Worker
     * resource limits (error 1102) and intermittently 503-ing /api/search - so
     * search only ever worked on localhost. In static mode the index is built
     * at build time, shipped as a static asset, and queried client-side.
     */
    mode: 'static',

    site: {
        name: SITE_NAME,
        baseUrl: SITE_BASE_URL,
    },

    meta: {
        root: () => GLOBAL_HEAD,

        page(page) {
            const title = page.data.title;
            const description = page.data.description ?? '';
            const url = `${SITE_BASE_URL}${page.url}`;
            const ogType = page.url === '/' ? 'website' : 'article';
            const prefixedTitle = pageTitle(title, page.url);

            const jsonLd = buildPageJsonLd({
                siteName: SITE_NAME,
                baseUrl: SITE_BASE_URL,
                page,
                lastModified: rawLastModified(page as { data: DocsPageData }),
                postData: page.data,
                folderTitles: FOLDER_TITLES,
                folderIndexUrls: FOLDER_INDEX_URLS,
            });

            return (
                <>
                    {/* <title>, og:title and og:description come from renderPageMeta in src/page-meta.tsx */}
                    {description && <meta name="description" content={description} />}

                    <meta property="og:url" content={url} />
                    <meta property="og:type" content={ogType} />
                    <meta property="og:site_name" content={SITE_NAME} />

                    {/* og:image itself is generated by takumiPlugin below; alt text has no page data
                        of its own to describe beyond the same title the card renders. */}
                    <meta property="og:image:alt" content={prefixedTitle} />

                    <meta name="fediverse:creator" content={FEDIVERSE_HANDLE} />

                    <link rel="canonical" href={url} />

                    {/* biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD requires raw script content; data is constructed from trusted CMS fields */}
                    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
                </>
            );
        },
    },
})
    // markdownNegotiationPlugin runs before llmsPlugin so canonical doc URLs return a
    // direct `text/markdown` 200 (with x-markdown-tokens); autoRedirect is disabled to
    // avoid the llms middleware issuing a 302 to the `.md` file instead.
    //
    // channelHeadersPlugin runs first of all: markdownNegotiationPlugin's assets-first
    // fallback serves most requests (including /robots.txt) directly from the ASSETS
    // binding and returns without calling next(), so a plugin registered after it would
    // never see those requests to override robots.txt or set a response header on them.
    //
    // cspNoncePlugin contributes no middleware at all - it wraps the server entry's fetch,
    // outside the whole chain, because that is the only place the response body exists. Its
    // position in this list is therefore cosmetic; it leads because it is outermost.

    .plugins(
        cspNoncePlugin(),

        channelHeadersPlugin(),
        // Before markdownNegotiationPlugin, whose assets-first fallback would 404 the script paths.
        analyticsProxyPlugin(),

        // The stock flexsearch plugin with a prefix-only index (BT-885, see src/search-index.ts).
        staticSearchPlugin({
            // Same structured data as the plugin's default, except the Build a Game subpages (generated by
            // scripts/sync-kit-pages.mjs) are indexed by title and description only. Their full kit prose pushed the
            // static /api/search asset from 17 MiB past Cloudflare's 25 MiB per-asset limit (BT-557); agents reach
            // that text through the MCP server's own search instead.
            async buildIndex(page) {
                for (const adapter of this.adapters) {
                    const structuredData = await adapter['core:get-structured-data']?.call(this, page);

                    if (structuredData !== undefined) {
                        return {
                            id: page.url,
                            title: page.data.title ?? page.path,
                            ...(page.data.description !== undefined && { description: page.data.description }),
                            url: page.url,
                            structuredData: page.url.startsWith(KIT_PAGES_PREFIX)
                                ? { headings: [], contents: [] }
                                : structuredData,
                        };
                    }
                }

                throw new Error(`No adapter returned structured data for ${page.url}.`);
            },
        }),

        blogPlugin({
            paths: { tags: '/blog/tags' },
            layouts: {
                layout: BlogLayout,
                index: BlogIndexPage,
                page: BlogPage,
                tags: BlogTagsPage,
                tag: BlogTagPage,
            },
        }),

        markdownNegotiationPlugin(),

        llmsPlugin({ autoRedirect: false }),

        sitemapPlugin({
            getEntry(page) {
                const url = page.url;
                let priority = 0.7;
                let changefreq: 'weekly' | 'monthly' = 'monthly';

                if (url === '/') {
                    priority = 1.0;
                    changefreq = 'weekly';
                } else if (url === '/docs/getting-started') {
                    priority = 0.9;
                } else if (url.startsWith('/docs') && !url.includes('/api/')) {
                    priority = 0.8;
                } else if (url.startsWith('/community')) {
                    priority = 0.6;
                    changefreq = 'monthly';
                } else if (url.startsWith(BLOG_URL)) {
                    priority = 0.7;
                    changefreq = 'monthly';
                }

                // Only the synced docs pages carry a date (see `rawLastModified`); the rest get none.
                const lastmod = rawLastModified(page);
                const hasLastmod = lastmod !== undefined && !Number.isNaN(lastmod.getTime());

                return { loc: `${SITE_BASE_URL}${url}`, priority, changefreq, ...(hasLastmod && { lastmod }) };
            },
        }),

        mcpServerPlugin(),

        feedPlugin(),

        takumiPlugin({
            generate(page) {
                return {
                    options: {
                        fonts: [{ name: 'DepartureMono', data: getDepartureMono() }],
                    },
                    node: buildOgNode(page.data.title, page.data.description),
                };
            },
        }),

        blogIndexOgImagePlugin(),

        linkValidationPlugin(),

        // Last on purpose: it must see only requests no plugin above claimed (see method-guard.ts).
        methodGuardPlugin(),
    )

    .adapters(
        // Ahead of `fumadocsMdx`, whose own `core:get-creation-date` only answers for a real
        // `Date` instance - which `async: true` collections never produce. See
        // `blogPostDateAdapter`'s doc comment for what that broke.
        blogPostDateAdapter(),

        /**
         * Extend the default MDX component map so the engine docs can use the full
         * Fumadocs component set (Steps, Tabs, Accordions, Files, TypeTable,
         * InlineTOC). Callout, Card/Cards, and code blocks already ship
         * in `defaultMdxComponents`. The relative-link override mirrors the adapter
         * default so in-page links keep resolving.
         *
         * Manual-sync hazard: `MDX_COMPONENTS` in scripts/sync-docs-from-engine.mjs lists the
         * same PascalCase names so the mirror generator knows which tags are components; its
         * test fails when a name is added here and not there.
         */
        fumadocsMdx({
            async getMdxComponents(page) {
                return {
                    ...defaultMdxComponents,
                    a: createRelativeLink(await this.getLoader(), page),
                    Accordion,
                    Accordions,
                    File,
                    Files,
                    Folder,
                    InlineTOC,
                    Step,
                    Steps,
                    Tab,
                    Tabs,
                    TypeTable,
                    Popup: InstantPopup,
                    PopupContent: TwoslashPopupContent,
                    PopupTrigger,
                    AuthorByline,
                    CommunityConnect,
                    DemoEmbed,
                    DemoShowcase,
                    VideoEmbed,
                    HomeStart,
                    PromptBox,
                    ApiAvailability,
                    PageChangelog,
                    Since,
                };
            },
        }),
    )

    .layouts({
        root({ lang, children }) {
            const content = (
                <>
                    {IS_NEXT_CHANNEL && <ChannelBanner productionUrl={PRODUCTION_SITE_URL} />}
                    <FolderCollapseNav />
                    <SearchWarmup />
                    {children}
                </>
            );

            return rootLayout({ ...(lang !== undefined && { lang }), children: content });
        },

        defaultProps() {
            return {
                themeSwitch: { enabled: false },
                sidebar: { collapsible: false },
            };
        },

        // The detector only gets the page, so the root page is the one with no slugs. `/blog/*` never reaches this:
        // `blogPlugin` renders it through its own layouts.
        page: createLayoutSwitch((page) => (page.slugs.length === 0 ? 'home' : 'docs'), {
            home: async ({ lang, slugs, page }) => {
                return homePageLayout({ ...(lang !== undefined && { lang }), slugs, page });
            },
            docs: async ({ lang, slugs, page }) => {
                return docsPageLayout({ ...(lang !== undefined && { lang }), slugs, page });
            },
        }),

        // The default not-found layout renders no head tags, so 404.html had no <title> (BT-911). React renders these
        // from the RSC payload, so they survive hydration; the next channel's GLOBAL_HEAD already sets noindex.
        notFound() {
            const title = pageTitle('Page not found');

            return (
                <>
                    <title>{title}</title>
                    <meta property="og:title" content={title} />
                    {!IS_NEXT_CHANNEL && <meta name="robots" content="noindex" />}
                    <NotFound />
                </>
            );
        },
    });
