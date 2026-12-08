import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createTwoslasher } from 'twoslash';
import { capHoverInfo, HOVER_MAX_LINES, TWOSLASH_COMPILER_OPTIONS } from '../twoslash-config.mjs';

/**
 * @param {number} count
 * @returns {string}
 */
function objectType(count) {
    const members = Array.from({ length: count - 2 }, (_, i) => `    M${i}: number;`);

    return ['const X: {', ...members, '}'].join('\n');
}

describe('capHoverInfo (BT-902)', () => {
    test('keeps a short type whole, after the default cleanup', () => {
        assert.equal(capHoverInfo('(property) palette: Palette'), 'palette: Palette');
    });

    test('keeps a type one line over the cap whole', () => {
        const type = objectType(HOVER_MAX_LINES + 1);

        assert.equal(capHoverInfo(type), type);
    });

    test('cuts a longer type to the cap plus a marker naming the cut lines', () => {
        const type = objectType(HOVER_MAX_LINES + 2);
        const lines = capHoverInfo(type).split('\n');

        assert.equal(lines.length, HOVER_MAX_LINES + 1);
        assert.deepEqual(lines.slice(0, HOVER_MAX_LINES), type.split('\n').slice(0, HOVER_MAX_LINES));
        assert.equal(lines.at(-1), '// ... 2 more lines, truncated');
    });

    test('caps the real BT hover and keeps its signature', () => {
        const twoslasher = createTwoslasher({
            // @ts-expect-error - upstream passes `baseUrl: undefined`, which exactOptionalPropertyTypes rejects.
            compilerOptions: { moduleResolution: 100, baseUrl: undefined, ...TWOSLASH_COMPILER_OPTIONS },
        });
        const hover = twoslasher("import { BT } from 'blit386';\nBT.camera;", 'ts').hovers.find(
            (h) => h.target === 'BT',
        );

        assert.ok(hover, 'no hover on BT');

        const lines = capHoverInfo(hover.text).split('\n');

        assert.equal(lines[0], 'const BT: {');
        assert.equal(lines.length, HOVER_MAX_LINES + 1);
        assert.match(lines.at(-1) ?? '', /^\/\/ \.\.\. \d+ more lines, truncated$/);
    });
});
