/**
 * Covers `buildPageJsonLd`: the JSON-LD block `meta.page()` emits. Asserts on the parsed result, plus the raw
 * string for the one thing a parser would hide - the `</` escape that keeps a field from closing the script tag.
 */

import { describe, expect, it } from 'vitest';
import { buildPageJsonLd, folderUrlFromContentPath, type PageJsonLdInput } from './page-json-ld';

const BASE = 'https://blit386.dev';

function build(overrides: Partial<PageJsonLdInput> & Pick<PageJsonLdInput, 'page'>) {
    return buildPageJsonLd({
        siteName: 'BLIT386',
        baseUrl: BASE,
        folderTitles: { '/docs': 'Documentation', '/docs/api': 'API', '/blog': 'Blog' },
        folderIndexUrls: new Set(['/docs', '/blog']),
        ...overrides,
    });
}

const parse = (input: Parameters<typeof build>[0]) => JSON.parse(build(input)) as Record<string, unknown>;

describe('buildPageJsonLd', () => {
    it('emits a WebSite with no breadcrumb for the homepage', () => {
        const ld = parse({ page: { url: '/', data: { title: 'BLIT386', description: 'Retro.' } } });

        expect(ld).toMatchObject({ '@type': 'WebSite', name: 'BLIT386', url: `${BASE}/`, description: 'Retro.' });
        expect(ld).not.toHaveProperty('breadcrumb');
        expect(ld).not.toHaveProperty('dateModified');
    });

    it('emits a TechArticle with dateModified and a breadcrumb that skips folders without an index page', () => {
        const ld = parse({
            page: { url: '/docs/api/palette', data: { title: 'Palette', description: 'Colors.' } },
            lastModified: new Date('2026-11-01T10:00:00Z'),
        });

        expect(ld).toMatchObject({
            '@type': 'TechArticle',
            headline: 'BLIT386 - Palette API reference',
            dateModified: '2026-11-01T10:00:00.000Z',
        });
        expect(ld).not.toHaveProperty('datePublished');
        expect(ld).not.toHaveProperty('author');
        expect(ld.breadcrumb).toEqual({
            '@type': 'BreadcrumbList',
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'BLIT386', item: `${BASE}/` },
                { '@type': 'ListItem', position: 2, name: 'Documentation', item: `${BASE}/docs` },
                { '@type': 'ListItem', position: 3, name: 'Palette', item: `${BASE}/docs/api/palette` },
            ],
        });
    });

    it('omits dateModified for a missing or invalid date', () => {
        const page = { url: '/docs/faq', data: { title: 'FAQ' } };

        expect(parse({ page })).not.toHaveProperty('dateModified');
        expect(parse({ page, lastModified: new Date('nope') })).not.toHaveProperty('dateModified');
    });

    it('emits a BlogPosting with datePublished and the registry author', () => {
        const ld = parse({
            page: { url: '/blog/hello-world', data: { title: 'Hello', author: 'vancura' } },
            postData: { date: '2026-06-25' },
        });

        expect(ld).toMatchObject({
            '@type': 'BlogPosting',
            datePublished: '2026-06-25T00:00:00.000Z',
            author: { '@type': 'Person', name: 'Václav Vančura', url: 'https://vancura.dev' },
        });
        expect(ld).not.toHaveProperty('dateModified');
        expect(JSON.stringify(ld.breadcrumb)).toContain('"name":"Blog"');
    });

    it('leaves out an unknown author and an invalid post date', () => {
        const ld = parse({
            page: { url: '/blog/x', data: { title: 'X', author: 'nobody' } },
            postData: { date: 'garbage' },
        });

        expect(ld).not.toHaveProperty('author');
        expect(ld).not.toHaveProperty('datePublished');
    });

    it('escapes </ so a field cannot close the script tag', () => {
        const raw = build({ page: { url: '/docs/x', data: { title: 'a', description: '</script><b>' } } });

        expect(raw).not.toContain('</');
        expect((JSON.parse(raw) as { description: string }).description).toBe('</script><b>');
    });
});

describe('folderUrlFromContentPath', () => {
    it.each([
        ['./content/docs/api/meta.json', '/docs/api'],
        ['./content/docs/index.mdx', '/docs'],
        ['./content/meta.json', ''],
    ])('%s -> %s', (path, url) => {
        expect(folderUrlFromContentPath(path)).toBe(url);
    });
});
