import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { patchDirectory, patchModulePreload } from '../patch-modulepreload.mjs';

const PRELOAD = '<link rel="modulepreload" href="/assets/index-b21hcCCi.js" crossorigin=""/>';
const LOW = '<link fetchpriority="low" rel="modulepreload" href="/assets/index-b21hcCCi.js" crossorigin=""/>';
const BOOTSTRAP = '<script id="_R_">globalThis.__WAKU_HYDRATE__ = true;</script>';

describe('patchModulePreload', () => {
    test('lowers every modulepreload tag', () => {
        const result = patchModulePreload(`<head>${PRELOAD}${PRELOAD}</head>`);

        assert.equal(result.html, `<head>${LOW}${LOW}</head>`);
        assert.equal(result.tags, 2);
        assert.equal(result.patched, 2);
    });

    test('leaves other links alone', () => {
        const html =
            '<link rel="stylesheet" href="/assets/app.css"/><link rel="preload" href="/fonts/x.woff2" as="font"/>';

        assert.deepEqual(patchModulePreload(html), { html, tags: 0, patched: 0 });
    });

    test('keeps a tag that already has a fetchpriority', () => {
        const html = '<link rel="modulepreload" fetchpriority="high" href="/assets/a.js"/>';

        assert.deepEqual(patchModulePreload(html), { html, tags: 1, patched: 0 });
    });

    test('is idempotent', () => {
        const once = patchModulePreload(PRELOAD).html;

        assert.equal(patchModulePreload(once).html, once);
    });

    test('leaves RSC flight data and escaped text untouched', () => {
        const flight =
            '<script>(self.__FLIGHT_DATA||=[]).push("<link rel=\\"modulepreload\\" href=\\"/assets/a.js\\"/>")</script>';
        const text = '<p>&lt;link rel="modulepreload" href="/x.js"&gt;</p>';

        assert.deepEqual(patchModulePreload(flight + text), { html: flight + text, tags: 0, patched: 0 });
    });
});

describe('patchDirectory', () => {
    /**
     * @param {Record<string, string>} files
     * @param {(dir: string) => void} run
     */
    const withDir = (files, run) => {
        const dir = mkdtempSync(join(tmpdir(), 'patch-modulepreload-'));

        try {
            for (const [name, html] of Object.entries(files)) {
                mkdirSync(dirname(join(dir, name)), { recursive: true });
                writeFileSync(join(dir, name), html);
            }

            return run(dir);
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    };

    test('patches pages in place, nested ones included, and counts them', () => {
        const files = {
            'a.html': `${PRELOAD}${BOOTSTRAP}`,
            'docs/x/index.html': `${PRELOAD}${BOOTSTRAP}`,
            'b.html': '<p>static</p>',
            'c.txt': PRELOAD,
        };

        withDir(files, (dir) => {
            assert.deepEqual(patchDirectory(dir), { pages: 2, patched: 2 });
            assert.equal(readFileSync(join(dir, 'a.html'), 'utf8'), `${LOW}${BOOTSTRAP}`);
            assert.equal(readFileSync(join(dir, 'docs/x/index.html'), 'utf8'), `${LOW}${BOOTSTRAP}`);
            assert.equal(readFileSync(join(dir, 'c.txt'), 'utf8'), PRELOAD);
        });
    });

    test('throws when a hydrating page has no modulepreload', () => {
        withDir({ 'a.html': BOOTSTRAP }, (dir) => {
            assert.throws(() => patchDirectory(dir), /hydrates but has no/);
        });
    });

    test('throws when no page has a modulepreload, marker or not', () => {
        withDir({ 'a.html': '<p>no bootstrap</p>' }, (dir) => {
            assert.throws(() => patchDirectory(dir), /no <link rel="modulepreload"> in any page/);
        });
    });
});
