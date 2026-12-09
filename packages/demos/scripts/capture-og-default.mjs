#!/usr/bin/env node
/**
 * Compose public/social/og-default.png, the social card of the site index and the fallback for a
 * demo without a card of its own: committed /shots captures framing a panel with the
 * logo, the title, and a tagline.
 *
 * Hand-run, like capture-og-image.mjs: the PNG is committed. Needs installed Google Chrome and a
 * server that serves public/ (`pnpm run dev` or `pnpm run preview`).
 *
 * Usage: pnpm run capture:og-default -- [--base-url <url>] [--out <file>]
 */

/* global document, FontFace, Image */

import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
    OG_DEFAULT_TAGLINE,
    OG_DEFAULT_TITLE,
    OG_IMAGE_DIR,
    OG_IMAGE_FALLBACK,
    OG_IMAGE_HEIGHT,
    OG_IMAGE_WIDTH,
} from '../plugins/social-meta.js';
import { parseCliArgs } from './cli-args.mjs';
import { launchCaptureBrowser, siteUrl } from './playwright-session.mjs';
import { isMainModule } from '../../../scripts/lib/is-main-module.mjs';

const PACKAGE_ROOT = resolve(fileURLToPath(import.meta.url), '..', '..');

// `<slug>/<pose>` under public/shots, one per cell of CELLS, in an order shuffled once so
// related demos do not sit together.
export const TILES = [
    'sprite-effects/settled',
    'reduced-motion/warp',
    'noise/start',
    'hypercube/nested',
    'animation/jump',
    'keyboard-diagnostic/blit386',
    'raycasting/settled',
    'snake-game/crawl',
    'palette-cycling/settled',
    'palette-swap/settled',
    'input-map-remapping/settled',
    'music/blend',
    'bunnymark/start',
    'coordinate-patterns/start',
    'audio-basics/playing',
    'nine-slice-panels/settled',
    'duck-pool/settled',
];

/**
 * `count` cells side by side, filling a strip of the card from edge to edge.
 * @returns {number[][]} `[x, y, width, height]` per cell.
 */
function strip(count, y, height) {
    const edge = (index) => Math.round((index * OG_IMAGE_WIDTH) / count);

    return Array.from({ length: count }, (_, index) => [edge(index), y, edge(index + 1) - edge(index), height]);
}

// The center panel with the logo and the text.
export const PANEL = { x: 240, y: 160, width: 720, height: 310 };

// Gap between the panel's edge and its white border.
const PANEL_BORDER_INSET = 8;

// Every cell stays clear of PANEL, so every tile shows: a row above it, two cells on each side,
// and a row below.
export const CELLS = [
    ...strip(7, 0, 158),
    [0, 158, 240, 157],
    [960, 158, 240, 157],
    [0, 315, 240, 157],
    [960, 315, 240, 157],
    ...strip(6, 472, 158),
];

/**
 * Runs in the browser: draw the card and return it as a PNG data URL.
 * @param {object} card
 * @param {string[]} card.tiles
 * @param {number[][]} card.cells
 * @param {typeof PANEL} card.panel
 * @param {number} card.inset Distance from the panel's edge to its border.
 * @param {number} card.width
 * @param {number} card.height
 * @param {string} card.title
 * @param {string} card.tagline
 * @returns {Promise<string>}
 */
async function drawCard({ tiles, cells, panel, inset, width, height, title, tagline }) {
    const load = (src) =>
        new Promise((done, fail) => {
            const image = new Image();
            image.onload = () => done(image);
            image.onerror = () => fail(new Error(`Cannot load ${src}`));
            image.src = src;
        });

    const font = new FontFace('OgDeparture', 'url(/fonts/DepartureMono/DepartureMono-Regular.woff2)');

    document.fonts.add(await font.load());

    const images = await Promise.all(tiles.map((tile) => load(`/shots/${tile}.display.png`)));
    const logo = await load('/sprites/favicon-dark-32.png');
    const canvas = document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');

    context.fillStyle = '#000';
    context.fillRect(0, 0, width, height);

    // Each capture is center-cropped to the shape of its cell.
    images.forEach((image, index) => {
        // `index` is forEach's own counter; TILES and CELLS have the same length (tested).
        // eslint-disable-next-line security/detect-object-injection
        const [x, y, cellWidth, cellHeight] = cells[index];
        const cropWidth = Math.min(image.width, (image.height * cellWidth) / cellHeight);
        const cropHeight = (cropWidth * cellHeight) / cellWidth;
        const left = (image.width - cropWidth) / 2;
        const top = (image.height - cropHeight) / 2;
        context.drawImage(image, left, top, cropWidth, cropHeight, x + 3, y + 3, cellWidth - 6, cellHeight - 6);
    });

    context.fillStyle = 'rgba(0,0,0,0.35)';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#1C1C1C';
    context.fillRect(panel.x, panel.y, panel.width, panel.height);
    context.strokeStyle = '#fff';
    context.lineWidth = 4;
    context.strokeRect(panel.x + inset, panel.y + inset, panel.width - 2 * inset, panel.height - 2 * inset);
    context.imageSmoothingEnabled = false;
    context.drawImage(logo, 536, 198, 128, 128);

    // Draw at the font's native 11px, cut to 1-bit, then scale by a whole number: no gray edges.
    const text = (value, color, scale, y) => {
        const line = document.createElement('canvas');
        const pen = line.getContext('2d');

        pen.font = '11px OgDeparture';

        line.width = Math.ceil(pen.measureText(value).width);
        line.height = 16;

        // Resizing a canvas resets its context, so the font is set again.
        pen.font = '11px OgDeparture';
        pen.textBaseline = 'top';
        pen.fillStyle = color;
        pen.fillText(value, 0, 2);

        const pixels = pen.getImageData(0, 0, line.width, line.height);

        for (let alpha = 3; alpha < pixels.data.length; alpha += 4) {
            // `alpha` is this loop's own counter over a typed array.
            // eslint-disable-next-line security/detect-object-injection
            pixels.data[alpha] = pixels.data[alpha] >= 128 ? 255 : 0;
        }

        pen.putImageData(pixels, 0, 0);
        const left = Math.round((width - line.width * scale) / 2);
        context.drawImage(line, left, y, line.width * scale, line.height * scale);
    };

    text(title, '#fff', 3, 352);
    text(tagline, '#aaa', 2, 407);

    return canvas.toDataURL('image/png');
}

/**
 * @returns {Promise<void>}
 */
async function main() {
    const { values } = parseCliArgs(process.argv.slice(2), {
        'base-url': { type: 'string', default: 'http://localhost:5173' },
        out: { type: 'string', default: join(PACKAGE_ROOT, 'public', OG_IMAGE_DIR, OG_IMAGE_FALLBACK) },
    });
    const { browser, page } = await launchCaptureBrowser();

    try {
        // Any page on the origin will do; this one runs no scripts of its own.
        await page.goto(siteUrl(values['base-url'], '404.html'));

        const dataUrl = await page.evaluate(drawCard, {
            tiles: TILES,
            cells: CELLS,
            panel: PANEL,
            inset: PANEL_BORDER_INSET,
            width: OG_IMAGE_WIDTH,
            height: OG_IMAGE_HEIGHT,
            title: OG_DEFAULT_TITLE,
            tagline: OG_DEFAULT_TAGLINE,
        });

        writeFileSync(resolve(values.out), Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'));
        console.log(`Wrote ${resolve(values.out)}`);
    } finally {
        await browser.close();
    }
}

// Only run when invoked directly, so TILES stays importable from tests.
if (isMainModule(import.meta.url)) {
    await main();
}
