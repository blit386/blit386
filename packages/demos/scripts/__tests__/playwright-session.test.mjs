import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

import { buildHighDynamicRangeScript } from '../playwright-session.mjs';

describe('buildHighDynamicRangeScript', () => {
    /** Runs the script in a page-like global whose real screen matches no media query. */
    function pinnedMatchMedia() {
        const asked = [];
        const page = createContext({
            matchMedia: (query) => {
                asked.push(query);

                return { matches: false, media: query };
            },
        });

        runInContext(buildHighDynamicRangeScript(), page);

        return { matchMedia: page.matchMedia, asked };
    }

    test('reports an HDR screen, with listeners the engine can add and remove', () => {
        const { matchMedia, asked } = pinnedMatchMedia();
        const list = matchMedia('(dynamic-range: high)');
        const onChange = () => {};

        assert.equal(list.matches, true);
        assert.doesNotThrow(() => list.addEventListener('change', onChange));
        assert.doesNotThrow(() => list.removeEventListener('change', onChange));
        assert.deepEqual(asked, []);
    });

    test('passes every other query to the real matchMedia', () => {
        const { matchMedia, asked } = pinnedMatchMedia();

        assert.equal(matchMedia('(prefers-reduced-motion: reduce)').matches, false);
        assert.deepEqual(asked, ['(prefers-reduced-motion: reduce)']);
    });
});
