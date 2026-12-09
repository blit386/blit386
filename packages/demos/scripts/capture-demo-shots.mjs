#!/usr/bin/env node
/**
 * Headless driver for the /shots capture page.
 *
 * Opens `/shots?auto&demos=...&variants=...` in installed Chrome through Playwright (the same
 * session helpers the OG and clip scripts use), waits for the page to finish its run, and
 * writes the PNGs plus a merged manifest.json into public/shots/. The page is the capture
 * engine; this script only ferries bytes to disk, so a capture made here is byte-identical
 * to one saved from the page.
 *
 * --changed compares the working tree against the merge base of origin/main and HEAD (so commits that
 * only landed on main do not count) and includes untracked files. A change under src/shared/ or to
 * _shots/poses.js selects every demo; otherwise only the demos whose src/<slug>.js changed.
 *
 * --check-stable runs the page twice and fails, naming each tile, when the two runs differ in a
 * single byte. The first run is written as usual; stale images are not removed after a failed check.
 *
 * Usage: pnpm run capture:shots -- --all | --demos a,b | --changed [--variants display,uidebug]
 *        [--out <dir>] [--base-url http://localhost:5173] [--check-stable] [--dry-run]
 */

import { execFileSync } from 'node:child_process';
import {
    existsSync,
    lstatSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    realpathSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { gitEnv } from '../../../scripts/lib/git-env.mjs';
import { COMMITTED_VARIANTS, VARIANTS } from '../_shots/poses.js';
import { DEMO_ORDER } from '../plugins/demo-order.js';
import { FILENAME_PATTERN } from '../plugins/demo-registry.js';
import { parseCliArgs } from './cli-args.mjs';
import { launchCaptureBrowser, siteUrl } from './playwright-session.mjs';
import { isMainModule } from '../../../scripts/lib/is-main-module.mjs';

// #region Configuration

const SCRIPTS_DIR = dirname(fileURLToPath(import.meta.url));
export const PACKAGE_ROOT = resolve(SCRIPTS_DIR, '..');
export const DEFAULT_OUT_DIR = join('public', 'shots');
const SHOTS_PATH = 'shots';
const RESULT_TIMEOUT_MS = 20 * 60 * 1000;
// A src/shared change can move every panel, so every demo is re-captured.
const SHARED_PREFIX = 'packages/demos/src/shared/';
// The pose table decides what every demo captures, so an edit to it re-captures every demo.
const POSES_PATH = 'packages/demos/_shots/poses.js';
// A demo source file as a repo-relative path: the registry's file-name rule under src/.
const DEMO_SOURCE_PATTERN = new RegExp(`^packages/demos/src/${FILENAME_PATTERN.source.slice(1)}`, 'u');

export const DEFAULTS = {
    out: '',
    baseUrl: 'http://localhost:5173',
};

const OPTIONS = {
    out: { type: 'string', default: DEFAULTS.out },
    'base-url': { type: 'string', default: DEFAULTS.baseUrl },
    demos: { type: 'string', default: '' },
    variants: { type: 'string', default: '' },
    all: { type: 'boolean', default: false },
    changed: { type: 'boolean', default: false },
    'dry-run': { type: 'boolean', default: false },
    'check-stable': { type: 'boolean', default: false },
};

// #endregion

// #region Pure helpers

/**
 * Parse the CLI flags. Exactly one of --all, --demos, or --changed must be given; under
 * --changed `slugs` is empty here and main() fills it from git. Variants default to
 * COMMITTED_VARIANTS.
 *
 * @param {string[]} argv
 * @returns {{ slugs: string[], variants: string[], out: string, baseUrl: string, all: boolean, changed: boolean, dryRun: boolean, checkStable: boolean }}
 * @throws {Error} On an unknown option, an invalid selection, or an unknown slug or variant.
 */
export function parseArgs(argv) {
    const { values } = parseCliArgs(argv, OPTIONS);
    const options = { ...values, baseUrl: values['base-url'], variantList: values.variants, dryRun: values['dry-run'] };

    const selections = [options.all, options.changed, options.demos !== ''].filter(Boolean).length;

    if (selections === 0) {
        throw new Error('Pass --all, --demos, or --changed.');
    }

    if (selections > 1) {
        throw new Error('Pass only one of --all, --demos, --changed.');
    }

    const slugs = options.demos ? options.demos.split(',').filter(Boolean) : options.all ? [...DEMO_ORDER] : [];

    if (options.demos && slugs.length === 0) {
        throw new Error('--demos requires at least one slug.');
    }

    for (const slug of slugs) {
        if (!DEMO_ORDER.includes(slug)) {
            throw new Error(`Unknown demo slug: ${slug}`);
        }
    }

    const variants = options.variantList ? options.variantList.split(',').filter(Boolean) : [...COMMITTED_VARIANTS];

    for (const variant of variants) {
        if (!VARIANTS.includes(variant)) {
            throw new Error(`Unknown variant: ${variant}`);
        }
    }

    return {
        slugs,
        variants,
        out: options.out,
        baseUrl: options.baseUrl,
        all: options.all,
        changed: options.changed,
        dryRun: options.dryRun,
        checkStable: options['check-stable'],
    };
}

/**
 * Demos to re-capture for a set of changed files (repo-relative paths).
 *
 * @param {string[]} changedPaths
 * @param {string[]} order - DEMO_ORDER.
 * @returns {string[]}
 */
export function selectChanged(changedPaths, order) {
    if (changedPaths.some((path) => path.startsWith(SHARED_PREFIX) || path === POSES_PATH)) {
        return [...order];
    }

    const changed = new Set(
        changedPaths.map((path) => path.match(DEMO_SOURCE_PATTERN)?.[1]).filter((slug) => slug !== undefined),
    );

    return order.filter((slug) => changed.has(slug));
}

/**
 * @param {string} baseUrl
 * @param {string[]} slugs
 * @param {string[]} variants
 * @returns {string}
 */
export function buildAutoUrl(baseUrl, slugs, variants) {
    const params = new URLSearchParams({ demos: slugs.join(','), variants: variants.join(',') });

    return `${siteUrl(baseUrl, SHOTS_PATH)}?auto&${params.toString()}`;
}

/**
 * Resolve an image path from the page against the output directory.
 *
 * @param {string} outDir - Absolute output directory.
 * @param {string} imagePath - Path reported by the page, relative to outDir.
 * @returns {string | null} The absolute target, or null when it would land outside outDir.
 */
export function resolveImageTarget(outDir, imagePath) {
    const target = resolve(outDir, imagePath);

    return target.startsWith(outDir + sep) ? target : null;
}

/**
 * One line per captured tile plus the lint total, for the demos of this run.
 *
 * @param {Array<{ slug: string, pose: string, variants: object, lint: unknown[], error?: string | null }>} entries
 * @param {string[]} slugs
 * @returns {string[]}
 */
export function summarizeEntries(entries, slugs) {
    const lines = [];
    let total = 0;

    for (const entry of entries.filter((item) => slugs.includes(item.slug))) {
        const count = entry.lint.length;
        const variants = Object.keys(entry.variants).join(', ');

        total += count;
        lines.push(
            `  ${entry.slug}/${entry.pose}: ${variants || 'no variants'}, lint ${count}${entry.error ? `, ${entry.error}` : ''}`,
        );
    }

    lines.push(`lint findings in total: ${total}`);

    return lines;
}

/**
 * Image paths whose bytes differ between two runs of the same capture, or that only one run produced.
 * Images are matched by path and occurrence: a path listed twice (`--demos a,a`) is checked at each
 * copy, and a capture that failed in one run does not shift the comparison of the images after it.
 *
 * @param {{ path: string, base64: string }[]} first
 * @param {{ path: string, base64: string }[]} second
 * @returns {string[]}
 */
export function unstableImages(first, second) {
    const firstByKey = byOccurrence(first);
    const secondByKey = byOccurrence(second);
    const unstable = new Set();

    for (const key of new Set([...firstByKey.keys(), ...secondByKey.keys()])) {
        const a = firstByKey.get(key);
        const b = secondByKey.get(key);

        if (a?.base64 !== b?.base64) {
            unstable.add((a ?? b).path);
        }
    }

    return [...unstable];
}

/**
 * Keys each image by its path and how many times that path came before it in the run.
 *
 * @param {{ path: string, base64: string }[]} images
 * @returns {Map<string, { path: string, base64: string }>}
 */
function byOccurrence(images) {
    const seen = new Map();

    return new Map(
        images.map((image) => {
            const occurrence = seen.get(image.path) ?? 0;

            seen.set(image.path, occurrence + 1);

            return [`${image.path}#${occurrence}`, image];
        }),
    );
}

/**
 * PNGs on disk that no manifest entry points to any more, such as the image of a renamed pose.
 *
 * @param {string[]} files - Paths relative to the output dir, like `basics/start.display.png`.
 * @param {Array<{ variants: Record<string, string> }>} entries
 * @returns {string[]}
 */
export function staleImages(files, entries) {
    const referenced = new Set(entries.flatMap((entry) => Object.values(entry.variants)));

    return files.filter((file) => !referenced.has(file));
}

/**
 * Whether a path really lives inside outDir once symlinks are followed, which the lexical check in
 * resolveImageTarget cannot see. The path need not exist yet: its nearest existing parent decides,
 * so nothing has to be created before the check. A dangling symlink counts as outside, because
 * writing through it would create its target.
 *
 * @param {string} outDir - Existing directory.
 * @param {string} path
 * @returns {boolean}
 */
export function isInsideRealDir(outDir, path) {
    let existing = path;

    while (!existsSync(existing)) {
        try {
            lstatSync(existing);

            return false;
        } catch {
            existing = dirname(existing);
        }
    }

    const root = realpathSync(outDir);
    const real = realpathSync(existing);

    return real === root || real.startsWith(root + sep);
}

// #endregion

// #region Main

function changedPathsFromGit() {
    const git = (args) => execFileSync('git', args, { cwd: PACKAGE_ROOT, encoding: 'utf8', env: gitEnv() });
    const mergeBase = git(['merge-base', 'origin/main', 'HEAD']).trim();
    // --full-name keeps untracked paths repo-relative, like diff --name-only.
    const untracked = git(['ls-files', '--others', '--exclude-standard', '--full-name']);

    return [...git(['diff', '--name-only', mergeBase]).split('\n'), ...untracked.split('\n')].filter(Boolean);
}

function engineVersion() {
    return JSON.parse(readFileSync(resolve(PACKAGE_ROOT, '../blit386/package.json'), 'utf8')).version;
}

/**
 * Open the auto URL and return the page's `window.__shotsResult`, or null on timeout.
 *
 * @param {string} url
 * @returns {Promise<{ manifest: object | null, images: { path: string, base64: string }[], failures: string[] } | null>}
 */
async function runPage(url) {
    const { browser, page } = await launchCaptureBrowser();

    try {
        try {
            await page.goto(url);
        } catch (error) {
            // Thrown, not process.exit: the finally below still closes the browser.
            throw new Error(`Could not reach ${new URL(url).origin} - is the dev server running? (${error.message})`, {
                cause: error,
            });
        }

        try {
            await page.waitForFunction('window.__shotsResult !== undefined', null, { timeout: RESULT_TIMEOUT_MS });
        } catch {
            return null;
        }

        return await page.evaluate('window.__shotsResult');
    } finally {
        await browser.close();
    }
}

/**
 * Write the page's images under outDir, adding each refused or unwritable one to `failures`.
 *
 * @param {string} outDir
 * @param {{ path: string, base64: string }[]} images
 * @param {string[]} failures
 */
function writeImages(outDir, images, failures) {
    for (const image of images) {
        if (typeof image?.path !== 'string' || typeof image.base64 !== 'string') {
            failures.push('refused a malformed image entry (it needs a string path and a string base64)');
            continue;
        }

        const target = resolveImageTarget(outDir, image.path);

        if (target === null) {
            failures.push(`refused path outside output dir: ${image.path}`);
            continue;
        }

        if (!isInsideRealDir(outDir, target)) {
            failures.push(`refused path that leaves the output dir through a symlink: ${image.path}`);
            continue;
        }

        try {
            mkdirSync(dirname(target), { recursive: true });
            writeFileSync(target, Buffer.from(image.base64, 'base64'));
            console.log(`  wrote ${image.path}`);
        } catch (error) {
            failures.push(`could not write ${image.path}: ${error.message}`);
        }
    }
}

/**
 * Delete the PNGs of the captured demos that the new manifest no longer lists. Only the demos of
 * this run are touched, and only `.png` files inside their own folder.
 *
 * @param {string} outDir
 * @param {Array<{ variants: Record<string, string> }>} entries
 * @param {string[]} slugs
 */
function removeStaleImages(outDir, entries, slugs) {
    for (const slug of slugs) {
        const folder = join(outDir, slug);

        if (!existsSync(folder) || !isInsideRealDir(outDir, folder)) {
            continue;
        }

        const files = readdirSync(folder)
            .filter((name) => name.endsWith('.png'))
            .map((name) => `${slug}/${name}`);

        for (const file of staleImages(files, entries)) {
            rmSync(join(outDir, file));
            console.log(`  removed ${file}`);
        }
    }
}

/**
 * For --check-stable, run the page a second time and report every image that differs from the
 * first run. Nothing to report when the check was not asked for.
 *
 * @param {boolean} isRequested
 * @param {string} url
 * @param {{ path: string, base64: string }[]} firstImages
 * @returns {Promise<string[]>} One failure line per unstable image, or one for a second run that failed.
 */
async function stabilityFailures(isRequested, url, firstImages) {
    if (!isRequested) {
        return [];
    }

    let second;

    try {
        second = await runPage(url);
    } catch (error) {
        return [`--check-stable: the second run failed: ${error.message}`];
    }

    if (!Array.isArray(second?.images)) {
        return ['--check-stable: the second run produced no images'];
    }

    return unstableImages(firstImages, second.images).map((path) => `unstable: ${path}`);
}

async function main() {
    let options;

    try {
        options = parseArgs(process.argv.slice(2));
    } catch (error) {
        console.error(error.message);
        process.exit(1);
    }

    const slugs = options.changed ? selectChanged(changedPathsFromGit(), DEMO_ORDER) : options.slugs;
    const outDir = options.out ? resolve(process.cwd(), options.out) : resolve(PACKAGE_ROOT, DEFAULT_OUT_DIR);

    if (slugs.length === 0) {
        console.log('Nothing changed - no demos to capture.');
        return;
    }

    const url = buildAutoUrl(options.baseUrl, slugs, options.variants);

    if (options.dryRun) {
        console.log(`Would open ${url} and write into ${outDir}`);
        return;
    }

    let result;

    try {
        result = await runPage(url);
    } catch (error) {
        console.error(error.message);
        process.exit(1);
    }

    if (result === null) {
        console.error(`The page never produced window.__shotsResult within ${RESULT_TIMEOUT_MS / 1000}s (${url}).`);
        process.exit(1);
    }

    const failures = [...(result.failures ?? [])];

    if (!Array.isArray(result.manifest?.entries) || !Array.isArray(result.images)) {
        console.error(
            `The capture run failed:\n  ${failures.length > 0 ? failures.join('\n  ') : 'malformed __shotsResult'}`,
        );
        process.exit(1);
    }

    failures.push(...(await stabilityFailures(options.checkStable, url, result.images)));

    mkdirSync(outDir, { recursive: true });

    writeImages(outDir, result.images, failures);

    const manifest = { ...result.manifest, engineVersion: engineVersion() };

    writeFileSync(join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

    // Only after the manifest is on disk, and never after a failed run: a missing image is not a stale one.
    if (failures.length === 0) {
        removeStaleImages(outDir, manifest.entries, slugs);
    }

    console.log(`\n${result.images.length} image(s), manifest with ${manifest.entries.length} entries in ${outDir}`);
    console.log(summarizeEntries(manifest.entries, slugs).join('\n'));

    if (failures.length > 0) {
        console.error(`${failures.length} failed:\n  ${failures.join('\n  ')}`);
        process.exit(1);
    }
}

if (isMainModule(import.meta.url)) {
    await main();
}

// #endregion
