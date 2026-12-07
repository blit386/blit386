/**
 * The `<title>` / `og:title` rule for every page except `/`: rendered by `src/page-meta.tsx` (docs pages
 * and blog posts), `src/components/blog-page-meta.tsx` (the blog listings) and the `notFound` layout
 * in `press.config.tsx`, which also reuses it for the JSON-LD headline and `og:image:alt`.
 * `headingTitle` is the same rule without the brand and with the API suffix only, for the docs page
 * heading.
 */

/** Manual-sync copy of `SITE_NAME` in `src/data/site.ts`; `src/page-title.test.ts` fails if they differ. */
export const TITLE_BRAND = 'BLIT386';

const API_SECTION = /** @type {const} */ (['/docs/api/', ' API reference']);

/**
 * Sections whose page titles repeat a title from another section ("Audio" is both an API page and a
 * guide), so search results and tabs can tell them apart. First matching prefix wins.
 *
 * @type {ReadonlyArray<readonly [prefix: string, suffix: string]>}
 */
const SECTION_SUFFIXES = [API_SECTION, ['/docs/build-a-game/kit-guides/', ' (Build a Game)']];

/**
 * The subset the page heading carries. A kit guide's heading would only repeat the Build a Game
 * section the reader is already in; an API page's heading still has a guide of the same name.
 */
const HEADING_SUFFIXES = [API_SECTION];

/**
 * @param {ReadonlyArray<readonly [prefix: string, suffix: string]>} suffixes
 * @param {string} path
 * @returns {string}
 */
const suffixFor = (suffixes, path) => suffixes.find(([prefix]) => path.startsWith(prefix))?.[1] ?? '';

/**
 * Returns `<title> API reference` for an API page and `title` unchanged elsewhere: the docs page
 * heading, whose sidebar entry stays `Audio`.
 *
 * @param {string} title
 * @param {string} [path]
 * @returns {string}
 */
export function headingTitle(title, path = '') {
    return `${title}${suffixFor(HEADING_SUFFIXES, path)}`;
}

/**
 * Returns `BLIT386 - <title><section suffix>` for the page at `path`, or `title` unchanged when it
 * already starts with the brand (the homepage and the release posts name it themselves). That check
 * also makes the rule idempotent.
 *
 * @param {string} title
 * @param {string} [path]
 * @returns {string}
 */
export function pageTitle(title, path = '') {
    if (title.startsWith(TITLE_BRAND)) return title;
    return `${TITLE_BRAND} - ${title}${suffixFor(SECTION_SUFFIXES, path)}`;
}
