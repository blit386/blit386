import type { AppContext, ConfigContext, ServerPlugin } from 'fumapress';
import { getPostDate } from './blog-post-date';
import { HTTP_HEAD, isGetOrHead } from './http-methods';

const FEED_URL = '/feed.xml';
const CHANNEL_TITLE = 'BLIT386 Blog';

/** Single source of truth for the blog's description - also used as its og:description (blog-index.tsx). */
export const CHANNEL_DESCRIPTION =
    'Release notes, feature announcements, and development write-ups for BLIT386, the palette-first WebGPU retro rendering engine.';

function escapeXml(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// RFC-822 date: "Wed, 25 Jun 2026 00:00:00 +0000"
// Date.toUTCString() returns "Wed, 25 Jun 2026 00:00:00 GMT"; replace the timezone token.
function toRfc822(date: Date): string {
    return date.toUTCString().replace('GMT', '+0000');
}

/**
 * Fumapress ServerPlugin serving an RSS 2.0 feed at GET /feed.xml.
 *
 * Blog pages are identified by page.type === 'blog' (the default isBlog predicate used
 * by blogPlugin). Dates come from the `date` frontmatter field via `getPostDate`. Items are
 * sorted newest-first.
 *
 * The built feed is cached per loader instance (same WeakMap pattern as mcp-server.ts),
 * so it is generated once per Worker isolate and reused across requests.
 */
export function feedPlugin<C extends ConfigContext = ConfigContext>(): ServerPlugin<C> {
    return {
        name: 'feed',
        createMiddlewares(this: AppContext<C>) {
            const feedCache = new WeakMap<object, Promise<string>>();

            /** The RSS 2.0 document for the blog, cached per loader and evicted when building it fails. */
            const buildFeed = async (): Promise<string> => {
                const loader = await this.getLoader();
                const cached = feedCache.get(loader);

                if (cached) {
                    return cached;
                }

                const promise = (async (): Promise<string> => {
                    const baseUrl = this.siteConfig.baseUrl ?? 'https://blit386.dev';
                    const feedLink = `${baseUrl}${FEED_URL}`;
                    const channelLink = `${baseUrl}/blog`;

                    const blogPages = loader.getPages().filter((page) => page.type === 'blog');

                    const items = blogPages.map((page) => {
                        const date = getPostDate(page);

                        if (!date) {
                            console.warn(
                                `feed: missing or invalid date for blog post "${page.data.title}" (${page.url})`,
                            );
                        }

                        return {
                            title: page.data.title ?? '',
                            description: page.data.description ?? '',
                            link: `${baseUrl}${page.url}`,
                            date,
                        };
                    });

                    items.sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));

                    const itemsXml = items
                        .map(({ title, description, link, date }) => {
                            return [
                                '    <item>',
                                `      <title>${escapeXml(title)}</title>`,
                                `      <link>${escapeXml(link)}</link>`,
                                `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
                                ...(date ? [`      <pubDate>${toRfc822(date)}</pubDate>`] : []),
                                ...(description ? [`      <description>${escapeXml(description)}</description>`] : []),
                                '    </item>',
                            ].join('\n');
                        })
                        .join('\n');

                    return [
                        '<?xml version="1.0" encoding="UTF-8"?>',
                        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
                        '  <channel>',
                        `    <title>${escapeXml(CHANNEL_TITLE)}</title>`,
                        `    <link>${escapeXml(channelLink)}</link>`,
                        `    <description>${escapeXml(CHANNEL_DESCRIPTION)}</description>`,
                        `    <atom:link href="${escapeXml(feedLink)}" rel="self" type="application/rss+xml"/>`,
                        itemsXml,
                        '  </channel>',
                        '</rss>',
                    ].join('\n');
                })();

                promise.catch(() => {
                    feedCache.delete(loader);
                });

                feedCache.set(loader, promise);

                return promise;
            };

            return [
                async (c, next) => {
                    if (c.req.path !== FEED_URL || !isGetOrHead(c.req.method)) {
                        return next();
                    }

                    let xml;
                    try {
                        xml = await buildFeed();
                    } catch (error) {
                        console.error('feed: failed to build RSS feed:', error);
                        return new Response('Internal error: feed unavailable', { status: 500 });
                    }

                    return new Response(c.req.method === HTTP_HEAD ? null : xml, {
                        headers: { 'content-type': 'application/rss+xml; charset=utf-8' },
                    });
                },
            ];
        },
    };
}
