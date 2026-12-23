/**
 * Covers `analyticsProxyPlugin`: which requests it claims, what it forwards to Plausible (the visitor's address and
 * browser, never cookies), and that the demos package points at the same paths.
 */

import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { analyticsProxyPlugin, DEMOS_SCRIPT_PATH, EVENT_PATH, SITE_SCRIPT_PATH } from './analytics-proxy';
import { MAX_BODY_BYTES } from './http-methods';
import { createMockContext, createPluginMiddleware, type PluginMiddleware } from './__test__/hono-context';
import { createMockAppContext } from './__test__/press-context';

const ORIGIN = 'https://blit386.dev';
const DEMOS_HEADERS = new URL('../../demos/public/_headers', import.meta.url);
const DEMOS_LOADER = new URL('../../demos/_partials/demo-shell-analytics.js', import.meta.url);

describe('analyticsProxyPlugin', () => {
    let middleware: PluginMiddleware;
    const upstream = vi.fn<typeof fetch>();

    beforeEach(async () => {
        upstream.mockReset();
        vi.stubGlobal('fetch', upstream);
        middleware = await createPluginMiddleware(analyticsProxyPlugin(), createMockAppContext());
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it.each([
        [SITE_SCRIPT_PATH, 'https://plausible.io/js/pa-T01y19zS6cj7d9y8uQnqw.js'],
        [DEMOS_SCRIPT_PATH, 'https://plausible.io/js/pa-Jy-1Ffqwh5Zpp2YOMEBr5.js'],
    ])('serves %s from Plausible', async (path, url) => {
        upstream.mockResolvedValue(
            new Response('script', { headers: { 'content-type': 'text/javascript', 'set-cookie': 'a=b' } }),
        );

        const response = await createMockContext({ url: ORIGIN + path }).run(middleware);

        expect(upstream.mock.calls[0]?.[0]).toBe(url);
        expect(await response?.text()).toBe('script');
        expect(response?.headers.get('content-type')).toBe('text/javascript');
        expect(response?.headers.get('set-cookie')).toBeNull();
    });

    it('forwards an event with the visitor address and browser, and no cookies', async () => {
        upstream.mockResolvedValue(new Response('ok', { status: 202, headers: { 'x-plausible-dropped': '1' } }));

        const harness = createMockContext({
            url: ORIGIN + EVENT_PATH,
            method: 'POST',
            headers: {
                'cf-connecting-ip': '203.0.113.7',
                'x-forwarded-for': '198.51.100.1',
                'content-length': '16',
                'content-type': 'text/plain',
                'user-agent': 'Browser/1',
                'accept-language': 'cs',
                'sec-ch-ua-platform': '"macOS"',
                authorization: 'Bearer secret',
                cookie: 'secret=1',
            },
            body: '{"n":"pageview"}',
        });
        const response = await harness.run(middleware);

        const [url, init] = upstream.mock.calls[0] ?? [];
        expect(url).toBe('https://plausible.io/api/event');
        expect(init?.body).toBe('{"n":"pageview"}');
        expect(Object.fromEntries(new Headers(init?.headers))).toEqual({
            'content-type': 'text/plain',
            'user-agent': 'Browser/1',
            'accept-language': 'cs',
            'sec-ch-ua-platform': '"macOS"',
            'cf-connecting-ip': '203.0.113.7',
            'x-forwarded-for': '203.0.113.7',
        });
        expect(response?.status).toBe(202);
        expect(response?.headers.get('x-plausible-dropped')).toBe('1');
        expect(response?.headers.get('access-control-allow-origin')).toBe('*');
    });

    it.each([
        [411, 'no content-length', {}],
        [413, 'one over the limit', { 'content-length': String(MAX_BODY_BYTES + 1) }],
        [413, 'one that is not a number', { 'content-length': 'x' }],
    ])('answers %i to an event with %s, without reading it', async (status, _case, headers) => {
        const harness = createMockContext({ url: ORIGIN + EVENT_PATH, method: 'POST', headers, body: '{}' });

        const response = await harness.run(middleware);

        expect(response?.status).toBe(status);
        expect(harness.context.req.raw.bodyUsed).toBe(false);
        expect(upstream).not.toHaveBeenCalled();
    });

    it('answers 502 when Plausible is unreachable', async () => {
        upstream.mockRejectedValue(new Error('down'));
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});

        const response = await createMockContext({ url: ORIGIN + SITE_SCRIPT_PATH }).run(middleware);

        expect(response?.status).toBe(502);
        expect(log).toHaveBeenCalledOnce();
    });

    it.each([
        ['GET', EVENT_PATH],
        ['POST', SITE_SCRIPT_PATH],
        ['GET', '/docs'],
    ])('leaves %s %s to the next plugin', async (method, path) => {
        const harness = createMockContext({ url: ORIGIN + path, method });

        await harness.run(middleware);

        expect(harness.nextCalls).toBe(1);
        expect(upstream).not.toHaveBeenCalled();
    });

    it('matches the URLs the demos site loads', () => {
        const source = readFileSync(DEMOS_LOADER, 'utf8');

        expect(source).toContain(`'${ORIGIN}${DEMOS_SCRIPT_PATH}'`);
        expect(source).toContain(`'${ORIGIN}${EVENT_PATH}'`);
    });

    it('is allowed by every demos policy', () => {
        const policies = readFileSync(DEMOS_HEADERS, 'utf8').match(/^ +Content-Security-Policy:.*$/gm) ?? [];

        expect(policies).not.toHaveLength(0);
        for (const policy of policies) {
            expect(policy).toMatch(/script-src [^;]*https:\/\/blit386\.dev[ ;]/);
            expect(policy).toMatch(/connect-src [^;]*https:\/\/blit386\.dev[ ;]/);
        }
    });
});
