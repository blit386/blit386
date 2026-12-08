// Twoslash gate, compiler options and hover cap, shared between source.config.ts's
// transformerTwoslash call and scripts/__tests__/, so the regression tests
// exercise the same configuration the production build uses (BT-431, BT-188)
// instead of a copy that could drift out of sync.

import { defaultHoverInfoProcessor } from '@shikijs/twoslash';

// Explicit human override, honored in both directions: set it to turn Twoslash
// on in dev (`pnpm run dev:twoslash`), or to '0'/'false'/'off'/'no' to turn it off during a
// production build for a faster iteration loop. Also read from package.json, so
// scripts/__tests__/twoslash-enabled.test.mjs asserts the two copies agree.
export const TWOSLASH_ENV_VAR = 'BLIT386_TWOSLASH';

const EXPLICIT_OFF = new Set(['0', 'false', 'off', 'no']);

export const TWOSLASH_COMPILER_OPTIONS = { types: ['@webgpu/types', 'node'] };

// Most lines a hover's type text keeps before the rest is cut (BT-902).
export const HOVER_MAX_LINES = 12;

/**
 * The `rendererRich.processHoverInfo` hook: Shiki's default cleanup, then a line cap.
 *
 * Every popup ships inline in the page's RSC payload, each highlighted token with a two-theme style object, so one long
 * type is many kilobytes per hover. The one that matters is `BT` itself: 37 lines and about 17 KiB of payload, repeated
 * on every `BT` token of every example, a quarter to two fifths of the heaviest docs pages' HTML. A longer type keeps
 * its first `HOVER_MAX_LINES` lines plus a comment line saying how many were cut. The JSDoc below the type is not
 * touched. A type only one line over the cap is left whole, since the marker would replace that line and save nothing.
 *
 * @param {string} type The raw hover text from Twoslash.
 * @returns {string}
 */
export function capHoverInfo(type) {
    const content = defaultHoverInfoProcessor(type);
    const lines = content.split('\n');

    if (lines.length <= HOVER_MAX_LINES + 1) {
        return content;
    }

    const kept = lines.slice(0, HOVER_MAX_LINES);

    return [...kept, `// ... ${lines.length - HOVER_MAX_LINES} more lines, truncated`].join('\n');
}

/**
 * Whether the Twoslash transformer should run.
 *
 * Absent an explicit override the contract is "Twoslash runs iff Waku selected its Cloudflare adapter", so the
 * fallback mirrors `getDefaultAdapter()` in `waku/dist/lib/utils/config.js` exactly - including its plain-truthiness
 * quirk, under which `CLOUDFLARE=0` still selects the Cloudflare adapter. Do not "fix" that asymmetry: these are
 * machine signals, and diverging from Waku is what let a `WORKERS_CI` build ship every popup missing and silent
 * (BT-188). `TWOSLASH_ENV_VAR` is the escape hatch for humans and gets human semantics.
 *
 * `NODE_ENV` is not usable as the signal: `source.config.ts` is evaluated by the fumadocs-mdx Vite plugin before Vite
 * writes `NODE_ENV=production` into the environment.
 *
 * @param {Record<string, string | undefined>} [env] Environment to read; defaults to `process.env`.
 * @returns {boolean}
 */
export function isTwoslashEnabled(env = process.env) {
    const override = env[TWOSLASH_ENV_VAR]?.trim();

    if (override !== undefined && override !== '') {
        return !EXPLICIT_OFF.has(override.toLowerCase());
    }

    return Boolean(env.CLOUDFLARE || env.WORKERS_CI);
}
