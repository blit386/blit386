import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { checkNoPlaceholders, listExamples } from '../check-no-placeholders.mjs';

const FILES = ['README.md', 'placeholder-1.html', 'placeholder-1.json', 'blit386.js', 'rocks.html', 'rocks.json'];

describe('check-no-placeholders', () => {
    test('names every placeholder file and the vendored engine in a production build', () => {
        const failures = checkNoPlaceholders(FILES, undefined);

        assert.equal(failures.length, 3);
        assert.match(failures.join('\n'), /placeholder-1\.json/u);
        assert.match(failures.join('\n'), /blit386\.js/u);
    });

    test('lets the next channel keep them', () => {
        assert.deepEqual(checkNoPlaceholders(FILES, 'next'), []);
    });

    test('passes a production build with only real examples', () => {
        assert.deepEqual(checkNoPlaceholders(['README.md', 'rocks.html', 'rocks.json'], undefined), []);
    });

    test('reads a missing examples directory as empty, as git leaves it once the last file is deleted', () => {
        assert.deepEqual(listExamples(new URL('./no-such-examples-dir/', import.meta.url)), []);
    });
});
