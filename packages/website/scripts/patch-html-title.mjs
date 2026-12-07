// @ts-nocheck
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { pageTitle } from '../src/page-title.mjs';

// Fumapress hard-codes <title> and <meta property="og:title"> from page.data.title
// before the meta.page() callback runs, so there is no config hook to change them.
// This script post-processes the static HTML output and applies pageTitle() to both
// on every non-root page so social-card scrapers and browser tabs show the site name.

const DIST_DIR = join(process.cwd(), 'dist/public');

/**
 * Apply `pageTitle` (`src/page-title.mjs`) to the `<title>` and first `og:title` in an HTML string,
 * for the page served at `path`. Idempotent: a title already starting with the brand is left
 * unchanged. Returns a new string.
 */
export const patchTitleHtml = (html, path = '') =>
    html
        .replace(/<title>([^<]+)<\/title>/, (_, title) => `<title>${pageTitle(title, path)}</title>`)
        .replace(
            /<meta property="og:title" content="([^"]+)"/,
            (_, title) => `<meta property="og:title" content="${pageTitle(title, path)}"`,
        );

/** `docs/api/audio/index.html` -> `/docs/api/audio`. */
export const pagePathFromEntry = (entry) => `/${entry.replace(/(^|\/)index\.html$/, '')}`;

const patchFile = (filePath, path) => {
    const original = readFileSync(filePath, 'utf8');
    const patched = patchTitleHtml(original, path);

    if (patched !== original) {
        writeFileSync(filePath, patched);
        return true;
    }

    return false;
};

const main = () => {
    let count = 0;

    for (const entry of readdirSync(DIST_DIR, { recursive: true })) {
        if (!entry.endsWith('.html')) continue;
        if (entry === 'index.html') continue; // root page: no prefix

        const fullPath = join(DIST_DIR, entry);
        const rel = relative(DIST_DIR, fullPath);

        if (patchFile(fullPath, pagePathFromEntry(entry))) {
            console.log(`patched: ${rel}`);
            count++;
        }
    }

    console.log(`[patch-html-title] ${count} file(s) updated`);
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main();
}
