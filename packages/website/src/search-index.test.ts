// @vitest-environment happy-dom
import { flexsearchStaticClient } from 'fumadocs-core/search/client/flexsearch-static';
import type { RouteFns } from 'fumapress';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFakeLoader, createFakePage, createMockAppContext } from './__test__/press-context';
import { normalizeSearchText, staticSearchPlugin } from './search-index';

const TEXTS = new Map([
    ['/docs/api/random', 'PerlinNoise and SimplexNoise return smooth values.'],
    ['/docs/api/assets', 'Call drawSprite once per frame.'],
    ['/docs/api/core', 'Implement IBTDemo once.'],
    ['/docs/api/palette', 'The palette holds 256 colors.'],
    ['/blog/cafe', 'A naïve café.'],
]);

type ApiRoute = Parameters<RouteFns['createApiIsomorphic']>[0];

/** Runs the plugin's `createPages` the way a static build does, and returns the one route it registers. */
async function createSearchRoute(): Promise<ApiRoute> {
    const { loader } = createFakeLoader([...TEXTS.keys()].map((url) => createFakePage({ url })));
    const context = { ...createMockAppContext({ loader }), mode: 'static' as const };

    const plugin = staticSearchPlugin({
        buildIndex(page) {
            return {
                id: page.url,
                url: page.url,
                title: page.url,
                // Given, so fumadocs skips `buildBreadcrumbs`, which needs a page tree the fake loader lacks.
                breadcrumbs: [],
                structuredData: {
                    headings: [],
                    contents: [{ heading: undefined, content: TEXTS.get(page.url) ?? '' }],
                },
            };
        },
    });

    const routes: ApiRoute[] = [];
    // The plugin calls only `createApiIsomorphic`.
    const fns = { createApiIsomorphic: (route: ApiRoute) => routes.push(route) } as Partial<RouteFns> as RouteFns;
    await plugin.createPages?.call(context, fns);
    const [route, ...rest] = routes;

    if (!route || rest.length > 0) {
        throw new Error(`createPages registered ${routes.length} routes, expected 1`);
    }

    return route;
}

/** Builds the index through the plugin, and serves it to fumadocs' own browser client. */
async function searchPages(query: string): Promise<string[]> {
    const route = await createSearchRoute();
    const exported = await (await route.handler(new Request('https://blit386.dev/api/search'), { params: {} })).text();
    vi.stubGlobal('fetch', async () => new Response(exported));
    // `from` is the client's cache key, so a fresh one per call keeps each search on this index.
    const client = flexsearchStaticClient({ from: `/api/search-${crypto.randomUUID()}` });
    const results = await client.search(query);

    return results.filter((result) => result.type === 'page').map((result) => result.url);
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('normalizeSearchText', () => {
    it('adds the parts of a camelCase word after it', () => {
        expect(normalizeSearchText('use drawSprite and PerlinNoise')).toBe(
            'use drawsprite draw sprite and perlinnoise perlin noise',
        );
    });

    it('splits an acronym run from the word after it, but not from a plural s', () => {
        expect(normalizeSearchText('GPUDevice createMockGPUTexture APIs')).toBe(
            'gpudevice gpu device createmockgputexture create mock gpu texture apis',
        );
    });

    it('only lowercases and strips accents in text without camelCase', () => {
        expect(normalizeSearchText('A Naïve CAFÉ 1.8.0')).toBe('a naive cafe 1.8.0');
    });
});

describe('staticSearchPlugin', () => {
    it('registers /api/search as a static route', async () => {
        expect(await createSearchRoute()).toMatchObject({ render: 'static', path: '/api/search' });
    });
});

describe('the forward index in the stock static client', () => {
    it('finds the second part of a camelCase word', async () => {
        expect(await searchPages('noise')).toEqual(['/docs/api/random']);
    });

    it('finds the word after an acronym run', async () => {
        expect(await searchPages('demo')).toEqual(['/docs/api/core']);
    });

    it('finds a camelCase symbol by its prefix', async () => {
        expect(await searchPages('drawSpr')).toEqual(['/docs/api/assets']);
    });

    it('indexes prefixes only, not the middle of a word', async () => {
        // `tokenize: 'full'` would find `drawSprite` here, and makes the site's index about 2.6 times the size (BT-885).
        expect(await searchPages('rite')).toEqual([]);
    });

    it('finds a word by its prefix', async () => {
        expect(await searchPages('pal')).toEqual(['/docs/api/palette']);
    });

    it('matches accented text from a plain query', async () => {
        expect(await searchPages('naive cafe')).toEqual(['/blog/cafe']);
    });
});
