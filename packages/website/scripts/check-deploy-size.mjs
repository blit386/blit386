#!/usr/bin/env node
/**
 * Fail the build before `wrangler deploy` does, on either Cloudflare size limit:
 *
 * - Every static asset under `dist/public` must stay under Cloudflare's 25 MiB per-asset
 *   cap. The client search index `/api/search` is the one at risk - BT-557's kit pages
 *   briefly pushed it to 28.8 MiB, and only a manual dry-run caught it. An asset over 80% of the
 *   cap prints a warning (a GitHub Actions annotation in CI) without failing (BT-885).
 * - The Worker upload (`dist/server`) must stay under a 51 MiB budget, 80% of Cloudflare's
 *   64 MiB uncompressed limit, so growth shows up as a failing check with headroom left.
 *   Twoslash-heavy API pages are what grow it (BT-586). There is no compressed limit:
 *   Cloudflare dropped it on 2026-09-04, so wrangler's gzip figure is not checked.
 *
 * The Worker number is wrangler's own `Total Upload` (`wrangler deploy --dry-run`, no auth
 * or network needed), not a re-measurement: it is the figure Cloudflare enforces, and
 * wrangler decides which `dist/server` files are modules.
 *
 * Requires a build to have already run (`pnpm run build`). Not part of `preflight`: CI's
 * `build-website` job runs it right after the build.
 *
 * Usage:
 *   node scripts/check-deploy-size.mjs
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainModule } from '../../../scripts/lib/is-main-module.mjs';
import { stripVTControlCharacters } from 'node:util';

const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST_PUBLIC_DIR = join(PACKAGE_ROOT, 'dist', 'public');
const DIST_SERVER_WRANGLER_CONFIG = join(PACKAGE_ROOT, 'dist', 'server', 'wrangler.json');

const KIB = 1024;
const MIB = 1024 * KIB;
export const MAX_ASSET_BYTES = 25 * MIB;
const ASSET_WARNING_BYTES = 0.8 * MAX_ASSET_BYTES;
const WORKER_BUDGET_BYTES = 51 * MIB;

const TOTAL_UPLOAD_PATTERN = /Total Upload:\s*([\d.]+)\s*KiB/u;

/** @param {number} bytes @returns {string} */
function formatMiB(bytes) {
    return `${(bytes / MIB).toFixed(2)} MiB`;
}

/**
 * Extracts the uncompressed `Total Upload` size from `wrangler deploy --dry-run` output.
 *
 * @param {string} output
 * @returns {number | null} Bytes, or null when the summary line is missing.
 */
export function parseWranglerUploadBytes(output) {
    const match = TOTAL_UPLOAD_PATTERN.exec(stripVTControlCharacters(output));
    return match ? Math.round(Number(match[1]) * KIB) : null;
}

/**
 * @param {number} uploadBytes Uncompressed Worker upload size.
 * @returns {string[]} A failure message when the upload is over budget, otherwise none.
 */
export function findOversizedWorker(uploadBytes) {
    return uploadBytes > WORKER_BUDGET_BYTES
        ? [
              `Worker upload is ${formatMiB(uploadBytes)}, over the ${formatMiB(WORKER_BUDGET_BYTES)} budget (Cloudflare's uncompressed limit is 64 MiB)`,
          ]
        : [];
}

/**
 * Lists every file under `dir`, largest first.
 *
 * @param {string} dir
 * @returns {{ path: string, bytes: number }[]} Paths relative to `dir`.
 */
export function listFilesBySize(dir) {
    return readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => {
            const path = join(entry.parentPath, entry.name);
            return { path: relative(dir, path), bytes: statSync(path).size };
        })
        .sort((a, b) => b.bytes - a.bytes);
}

/**
 * @param {{ path: string, bytes: number }[]} files
 * @returns {string[]} One failure message per file over Cloudflare's per-asset limit.
 */
export function findOversizedAssets(files) {
    return files
        .filter((file) => file.bytes > MAX_ASSET_BYTES)
        .map(
            (file) =>
                `dist/public/${file.path} is ${formatMiB(file.bytes)}, over Cloudflare's ${formatMiB(MAX_ASSET_BYTES)} per-asset limit`,
        );
}

/**
 * @param {{ path: string, bytes: number }[]} files
 * @returns {string[]} One warning per file over 80% of the per-asset limit but not over it.
 */
export function findNearLimitAssets(files) {
    return files
        .filter((file) => file.bytes > ASSET_WARNING_BYTES && file.bytes <= MAX_ASSET_BYTES)
        .map(
            (file) =>
                `dist/public/${file.path} is ${formatMiB(file.bytes)}, over 80% of Cloudflare's ${formatMiB(MAX_ASSET_BYTES)} per-asset limit`,
        );
}

/** @param {string[]} failures @returns {never} */
function fail(failures) {
    console.error('Deploy size check failed:');

    for (const failure of failures) {
        console.error(`  - ${failure}`);
    }

    process.exit(1);
}

/** Checks every `dist/public` asset, then the Worker upload, and exits 1 when either is over its limit. */
function main() {
    for (const required of [DIST_SERVER_WRANGLER_CONFIG, DIST_PUBLIC_DIR]) {
        if (!existsSync(required)) {
            console.error(
                `check:deploy-size requires a build first - ${required} does not exist. Run "pnpm run build".`,
            );

            process.exit(1);
        }
    }

    const [largest, ...rest] = listFilesBySize(DIST_PUBLIC_DIR);

    if (!largest) {
        fail([`${DIST_PUBLIC_DIR} is empty - the build did not emit any static assets`]);
    }

    console.log(
        `Largest asset: dist/public/${largest.path}, ${formatMiB(largest.bytes)} (limit ${formatMiB(MAX_ASSET_BYTES)})`,
    );

    // Checked before wrangler runs: an oversized asset makes the dry-run itself fail.
    const oversized = findOversizedAssets([largest, ...rest]);

    if (oversized.length > 0) {
        fail(oversized);
    }

    for (const warning of findNearLimitAssets([largest, ...rest])) {
        console.warn(`${process.env.GITHUB_ACTIONS === 'true' ? '::warning::' : 'Warning: '}${warning}`);
    }

    // Run wrangler's own bin with this Node rather than `pnpm exec`: no `.cmd` shim to need a
    // shell on Windows, and no pnpm deps check that could reinstall node_modules mid-check.
    const wranglerPackageJson = createRequire(import.meta.url).resolve('wrangler/package.json');

    const wranglerBin = join(
        dirname(wranglerPackageJson),
        JSON.parse(readFileSync(wranglerPackageJson, 'utf8')).bin.wrangler,
    );

    const wrangler = spawnSync(
        process.execPath,
        [wranglerBin, 'deploy', '--dry-run', '--config', DIST_SERVER_WRANGLER_CONFIG],
        {
            cwd: PACKAGE_ROOT,
            encoding: 'utf8',
            env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: 'true' },
        },
    );

    if (wrangler.error) {
        fail([`could not run wrangler: ${wrangler.error.message}`]);
    }

    const output = wrangler.stdout + wrangler.stderr;
    const uploadBytes = parseWranglerUploadBytes(output);

    if (wrangler.status !== 0 || uploadBytes === null) {
        fail([`wrangler deploy --dry-run did not report an upload size (exit ${wrangler.status}):\n${output}`]);
    }

    console.log(`Worker upload: ${formatMiB(uploadBytes)} (budget ${formatMiB(WORKER_BUDGET_BYTES)})`);

    const oversizedWorker = findOversizedWorker(uploadBytes);

    if (oversizedWorker.length > 0) {
        fail(oversizedWorker);
    }
}

if (isMainModule(import.meta.url)) {
    main();
}
