/**
 * The fallback social card is composed from committed captures: a renamed demo or pose must fail
 * here rather than on the next hand run.
 */

import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { CELLS, PANEL, TILES } from '../capture-og-default.mjs';

describe('capture-og-default', () => {
    it('only names captures that are committed', () => {
        const missing = TILES.filter(
            (tile) => !existsSync(fileURLToPath(new URL(`../../public/shots/${tile}.display.png`, import.meta.url))),
        );

        assert.deepEqual(missing, []);
    });

    it('gives every tile its own cell, none of them under the center panel', () => {
        assert.equal(CELLS.length, TILES.length);

        const hidden = CELLS.filter(
            ([x, y, width, height]) =>
                x < PANEL.x + PANEL.width && x + width > PANEL.x && y < PANEL.y + PANEL.height && y + height > PANEL.y,
        );

        assert.deepEqual(hidden, []);
    });
});
