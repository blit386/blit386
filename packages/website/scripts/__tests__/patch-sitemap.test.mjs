import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { patchSitemap } from '../patch-sitemap.mjs';

/** @param {...string} urls */
const wrap = (...urls) =>
    `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`;
/**
 * @param {string} path
 * @param {number} priority
 */
const entry = (path, priority) => `<url><loc>https://blit386.dev${path}</loc><priority>${priority}</priority></url>`;

describe('patchSitemap', () => {
    test('drops /blog/tags and every tag page', () => {
        const result = patchSitemap(
            wrap(entry('/blog/tags/audio', 1), entry('/blog/tags', 1), entry('/blog/tags/mcp', 1), entry('/blog', 1)),
        );

        assert.equal(result.includes('/blog/tags'), false);
    });

    test('lowers /blog to the priority of its posts', () => {
        const result = patchSitemap(wrap(entry('/blog', 1)));

        assert.ok(result.includes('<loc>https://blit386.dev/blog</loc><priority>0.7</priority>'));
    });

    test('leaves posts and other pages untouched', () => {
        const kept = [entry('/', 1), entry('/blog/hello-world', 0.7), entry('/blog/tagging-guide', 0.7)];
        const result = patchSitemap(wrap(...kept, entry('/blog', 1)));

        for (const url of kept) {
            assert.ok(result.includes(url));
        }
    });

    test('handles pretty-printed XML', () => {
        const xml =
            '<urlset>\n  <url>\n    <loc>\n      https://blit386.dev/blog/tags/x\n    </loc>\n  </url>\n  <url>\n    <loc>https://blit386.dev/blog</loc>\n    <priority>1</priority>\n  </url>\n</urlset>';
        const result = patchSitemap(xml);

        assert.equal(result.includes('/blog/tags'), false);
        assert.ok(result.includes('<priority>0.7</priority>'));
    });

    test('throws when /blog is missing', () => {
        assert.throws(() => patchSitemap(wrap(entry('/', 1))), /no \/blog entry/);
    });
});
