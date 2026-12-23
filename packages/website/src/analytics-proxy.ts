import type { ConfigContext, ServerPlugin } from 'fumapress';
import { isGetOrHead, MAX_BODY_BYTES } from './http-methods';

/**
 * Same-domain paths for Plausible. Neutral names on purpose: blocklists match words like "analytics" and "stats".
 *
 * Manual-sync hazard: `packages/demos/_partials/demo-shell-analytics.js` repeats the demos script and event paths as
 * absolute URLs. Change them together.
 */
export const SITE_SCRIPT_PATH = '/bt/site.js';
export const DEMOS_SCRIPT_PATH = '/bt/demos.js';
export const EVENT_PATH = '/bt/event';

const PLAUSIBLE_ORIGIN = 'https://plausible.io';

/** The `pa-` script of each Plausible site; the site's domain is baked into it. */
// cspell:disable
const SCRIPT_URLS = new Map([
    [SITE_SCRIPT_PATH, `${PLAUSIBLE_ORIGIN}/js/pa-T01y19zS6cj7d9y8uQnqw.js`],
    [DEMOS_SCRIPT_PATH, `${PLAUSIBLE_ORIGIN}/js/pa-Jy-1Ffqwh5Zpp2YOMEBr5.js`],
]);
// cspell:enable

/** The only upstream response headers passed on. `x-plausible-dropped` says an event was discarded. */
const PASSED_HEADERS = ['content-type', 'cache-control', 'x-plausible-dropped'];

async function relay(url: string, init?: RequestInit): Promise<Response> {
    // demos.blit386.dev posts events here cross-origin.
    const headers = new Headers({ 'access-control-allow-origin': '*' });

    try {
        const upstream = await fetch(url, init);

        for (const name of PASSED_HEADERS) {
            const value = upstream.headers.get(name);
            if (value !== null) {
                headers.set(name, value);
            }
        }

        return new Response(upstream.body, { status: upstream.status, headers });
    } catch (error) {
        console.error('[analytics-proxy] Plausible is unreachable', error);

        return new Response('Bad Gateway', { status: 502, headers });
    }
}

/**
 * The browser headers Plausible's bot filter asks a proxy to forward; it silently drops events without them. Never
 * cookies or credentials. `x-debug-request` makes Plausible answer with the address it sees and record nothing.
 * https://plausible.io/docs/proxy/introduction#what-your-proxy-must-forward
 */
const FORWARDED_HEADERS =
    /^(?:user-agent|accept|accept-language|origin|referer|sec-ch-ua.*|sec-fetch-.*|pragma|cache-control|content-type|x-debug-request)$/;

async function relayEvent(request: Request): Promise<Response> {
    const declaredLength = request.headers.get('content-length');
    if (declaredLength === null) {
        return new Response('Length Required', { status: 411 });
    }
    if (!(Number(declaredLength) <= MAX_BODY_BYTES)) {
        return new Response('Content Too Large', { status: 413 });
    }

    const headers = new Headers([...request.headers].filter(([name]) => FORWARDED_HEADERS.test(name)));
    const visitorIp = request.headers.get('cf-connecting-ip');

    // Both, as Plausible reads `cf-connecting-ip` first and Cloudflare may fill it with the Worker's own address,
    // which would merge every visitor into one or drop the event as a bot.
    if (visitorIp !== null) {
        headers.set('cf-connecting-ip', visitorIp);
        headers.set('x-forwarded-for', visitorIp);
    }

    return relay(`${PLAUSIBLE_ORIGIN}/api/event`, { method: 'POST', headers, body: await request.text() });
}

/**
 * Serves Plausible's scripts and event endpoint from this domain, for this site and for demos.blit386.dev, because
 * common blocklists refuse every third-party request to plausible.io.
 *
 * Must run before `markdownNegotiationPlugin`, whose assets-first fallback would answer the script paths with a 404.
 */
export function analyticsProxyPlugin<C extends ConfigContext = ConfigContext>(): ServerPlugin<C> {
    return {
        name: 'analytics-proxy',
        createMiddlewares() {
            return [
                async (c, next) => {
                    const { method, path } = c.req;
                    const scriptUrl = SCRIPT_URLS.get(path);

                    if (scriptUrl !== undefined && isGetOrHead(method)) {
                        return relay(scriptUrl, { method });
                    }

                    if (path === EVENT_PATH && method === 'POST') {
                        return relayEvent(c.req.raw);
                    }

                    return next();
                },
            ];
        },
    };
}
