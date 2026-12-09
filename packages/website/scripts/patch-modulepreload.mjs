// @ts-nocheck
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isMainModule } from '../../../scripts/lib/is-main-module.mjs';

// Keep in step with MODULEPRELOAD_SELECTOR in src/csp-nonce.ts: the Worker applies the same priority to its own 404.
const PUBLIC_DIR = 'dist/public';
const LINK_TAG_PATTERN = /<link\s[^>]*>/g;
const MODULEPRELOAD_ATTR_PATTERN = /\srel="modulepreload"/;
const FETCHPRIORITY_ATTR_PATTERN = /\sfetchpriority=/i;
// Waku's bootstrap script, present only on pages that hydrate (and so carry modulepreloads).
const HYDRATING_PAGE_MARKER = 'globalThis.__WAKU_HYDRATE__';

/**
 * Give every `<link rel="modulepreload">` in a prerendered page `fetchpriority="low"` (BT-901). React emits one per
 * client chunk, all at High priority, and on a slow link their ~340 KB gzip shared the bandwidth with the CSS the
 * first paint waits for. The JS still starts at parse time, just behind the CSS. Page text escapes `<`, and the RSC
 * flight data and JSON-LD escape their quotes, so only real tags carry `rel="modulepreload"` with bare quotes.
 * shortcut: a hand-written inline script holding that literal in a JS string would be rewritten too; none exists, use
 * a real HTML parser if one is added. A tag that already has a `fetchpriority` is left alone. The input is not mutated.
 *
 * @param {string} html A prerendered page.
 * @returns {{ html: string, tags: number, patched: number }} `tags` counts every modulepreload, patched or not.
 */
export const patchModulePreload = (html) => {
    let tags = 0;
    let patched = 0;

    const result = html.replace(LINK_TAG_PATTERN, (tag) => {
        if (!MODULEPRELOAD_ATTR_PATTERN.test(tag)) {
            return tag;
        }

        tags += 1;

        if (FETCHPRIORITY_ATTR_PATTERN.test(tag)) {
            return tag;
        }

        patched += 1;

        return tag.replace(/^<link/, '<link fetchpriority="low"');
    });

    return { html: result, tags, patched };
};

/**
 * Patch every `.html` file under `dir` in place. Throws when a hydrating page has no modulepreload, or when no page has
 * one at all (in case Waku also renames its marker), so a Waku or React change that renames or drops them fails the
 * build instead of silently doing nothing.
 *
 * @param {string} dir
 * @returns {{ pages: number, patched: number }}
 */
export const patchDirectory = (dir) => {
    let pages = 0;
    let patched = 0;
    let tags = 0;

    for (const file of readdirSync(dir, { recursive: true })) {
        if (!String(file).endsWith('.html')) {
            continue;
        }

        const path = join(dir, String(file));
        const html = readFileSync(path, 'utf8');
        const result = patchModulePreload(html);

        if (result.tags === 0 && html.includes(HYDRATING_PAGE_MARKER)) {
            throw new Error(`${path} hydrates but has no <link rel="modulepreload">`);
        }

        tags += result.tags;

        if (result.patched > 0) {
            writeFileSync(path, result.html);
            pages += 1;
            patched += result.patched;
        }
    }

    if (tags === 0) {
        throw new Error(`no <link rel="modulepreload"> in any page under ${dir}`);
    }

    return { pages, patched };
};

if (isMainModule(import.meta.url)) {
    const { pages, patched } = patchDirectory(PUBLIC_DIR);

    console.log(`patch-modulepreload: fetchpriority="low" on ${patched} modulepreload tags in ${pages} pages`);
}
