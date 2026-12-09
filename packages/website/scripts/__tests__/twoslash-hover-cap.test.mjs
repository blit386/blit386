import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createTwoslasher } from 'twoslash';
import { capHoverInfo, HOVER_MAX_LINES, TWOSLASH_COMPILER_OPTIONS } from '../twoslash-config.mjs';
import { createLinkJoiningTwoslasher, joinLinkParts } from '../twoslash-config.mjs';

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

describe('joinLinkParts (BT-920)', () => {
    test('puts a split {@link} back inline', () => {
        assert.equal(joinLinkParts('a \n{@link \nFoo.bar \n}\n b'), 'a {@link Foo.bar} b');
    });

    test('keeps punctuation right after the link attached', () => {
        assert.equal(joinLinkParts('see \n{@link \nFoo \n}\n.'), 'see {@link Foo}.');
    });

    test('leaves text without a link, and real line breaks, alone', () => {
        assert.equal(joinLinkParts('one\ntwo'), 'one\ntwo');
    });
});

describe('createLinkJoiningTwoslasher (BT-920)', () => {
    test('a real JSDoc comes out with its links on one line', () => {
        const twoslasher = createLinkJoiningTwoslasher({ compilerOptions: TWOSLASH_COMPILER_OPTIONS });
        const code = '/** Run {@link f} now, then {@link f} again. */\nexport function f(): void {}\nf();';
        const node = twoslasher(code, 'ts').nodes.find((n) => 'docs' in n && n.docs);
        const docs = node && 'docs' in node ? node.docs : undefined;

        assert.equal(docs, 'Run {@link f} now, then {@link f} again.');
    });
});

describe('link variants and tag text (BT-927)', () => {
    test('joinLinkParts rejoins {@linkcode} and {@linkplain}', () => {
        assert.equal(joinLinkParts('a \n{@linkcode \nFoo \n}\n b'), 'a {@link Foo} b');
        assert.equal(joinLinkParts('a \n{@linkplain \nFoo \n}\n.'), 'a {@link Foo}.');
    });

    test('a real JSDoc keeps all three link kinds inline, in docs and in tag text', () => {
        const twoslasher = createLinkJoiningTwoslasher({ compilerOptions: TWOSLASH_COMPILER_OPTIONS });
        const code = [
            '/**',
            ' * Run {@linkcode f} and {@linkplain f}.',
            ' * @param x Uses {@link f} here.',
            ' * @returns See {@linkcode f} now.',
            ' */',
            'export function f(x: number): void {}',
            'f(1);',
        ].join('\n');
        const node = twoslasher(code, 'ts').nodes.find((n) => 'docs' in n && n.docs);

        assert.ok(node && 'docs' in node && 'tags' in node);
        assert.equal(node.docs, 'Run {@link f} and {@link f}.');
        assert.deepEqual(node.tags, [
            ['param', 'x Uses {@link f} here.'],
            ['returns', 'See {@linkcode f} now.'],
        ]);
    });
});

describe('link normalization for fumadocs-twoslash (BT-931)', () => {
    test('joinLinkParts turns an unsplit {@linkcode} and {@linkplain} into {@link}', () => {
        assert.equal(joinLinkParts('use {@linkcode Foo} or {@linkplain Bar}.'), 'use {@link Foo} or {@link Bar}.');
    });

    test('joinLinkParts leaves a plain {@link} unchanged', () => {
        assert.equal(joinLinkParts('see {@link Foo}.'), 'see {@link Foo}.');
    });
});
