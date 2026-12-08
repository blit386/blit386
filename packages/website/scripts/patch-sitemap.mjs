// @ts-nocheck
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const SITEMAP_FILE = 'dist/public/sitemap.xml';
const URL_BLOCK_PATTERN = /<url>[\s\S]*?<\/url>/g;
const LOC_PATTERN = /<loc>\s*([^<]*?)\s*<\/loc>/;
const PRIORITY_PATTERN = /<priority>[^<]*<\/priority>/;
// Keep in step with `BLOG_URL` in src/blog-menu.ts, the blog branch of `getEntry` in press.config.tsx, and the
// `tagsPath` the noindex tag pages get in src/components/blog-page-meta.tsx.
const BLOG_PATH = '/blog';
const BLOG_TAGS_PATH = '/blog/tags';
const BLOG_PRIORITY = '0.7';

/**
 * Fix the router-route entries fumapress 0.7.3's `sitemapPlugin` appends after `getEntry` ran
 * (BT-894): it gives every one priority 1 and offers no filter. Drops `/blog/tags` and each
 * `/blog/tags/<tag>` (they carry `noindex, follow`, see `renderListingMeta`) and gives `/blog`, which
 * stays indexable, the priority its posts get. Returns a new string; the input is not mutated.
 * Throws when `/blog` is absent, so a fumapress change to how routes are listed fails the build.
 *
 * @param {string} xml Contents of `dist/public/sitemap.xml`.
 * @returns {string}
 */
export const patchSitemap = (xml) => {
    let hasBlog = false;

    const patched = xml.replace(URL_BLOCK_PATTERN, (block) => {
        const loc = LOC_PATTERN.exec(block)?.[1];
        const path = loc === undefined ? undefined : new URL(loc).pathname;

        if (path === BLOG_TAGS_PATH || path?.startsWith(`${BLOG_TAGS_PATH}/`)) {
            return '';
        }

        if (path === BLOG_PATH) {
            hasBlog = true;

            return block.replace(PRIORITY_PATTERN, `<priority>${BLOG_PRIORITY}</priority>`);
        }

        return block;
    });

    if (!hasBlog) {
        throw new Error(`${SITEMAP_FILE} has no ${BLOG_PATH} entry`);
    }

    return patched;
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    writeFileSync(SITEMAP_FILE, patchSitemap(readFileSync(SITEMAP_FILE, 'utf8')));
}
