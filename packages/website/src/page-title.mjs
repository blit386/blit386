/**
 * The `<title>` / `og:title` rule for every page, shared by `press.config.tsx` (JSON-LD headline,
 * `og:image:alt`) and `scripts/patch-html-title.mjs` (the static HTML). Plain `.mjs` so the Node
 * build script and the TypeScript config import the same function.
 */

/** Manual-sync copy of `SITE_NAME` in `src/data/site.ts`; `src/page-title.test.ts` fails if they differ. */
export const TITLE_BRAND = 'BLIT386';

/**
 * Sections whose page titles repeat a title from another section ("Audio" is both an API page and a
 * guide), so search results and tabs can tell them apart. First matching prefix wins.
 *
 * @type {ReadonlyArray<readonly [prefix: string, suffix: string]>}
 */
const SECTION_SUFFIXES = [
    ['/docs/api/', ' API reference'],
    ['/docs/build-a-game/kit-guides/', ' (Build a Game)'],
];

/**
 * Returns `BLIT386 - <title><section suffix>` for the page at `path`, or `title` unchanged when it
 * already starts with the brand (the homepage and the release posts name it themselves). That check
 * also makes the rule idempotent, so the post-build patch can run twice.
 *
 * @param {string} title
 * @param {string} [path]
 * @returns {string}
 */
export function pageTitle(title, path = '') {
    if (title.startsWith(TITLE_BRAND)) return title;
    const suffix = SECTION_SUFFIXES.find(([prefix]) => path.startsWith(prefix))?.[1] ?? '';
    return `${TITLE_BRAND} - ${title}${suffix}`;
}
