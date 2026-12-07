import { describe, expect, test } from 'vitest';
import { SITE_NAME } from './data/site';
import { pageTitle, TITLE_BRAND } from './page-title.mjs';
import { headingTitle } from './page-title.mjs';

describe('pageTitle', () => {
    test('TITLE_BRAND matches SITE_NAME', () => {
        expect(TITLE_BRAND).toBe(SITE_NAME);
    });

    test('prefixes the brand on a plain page', () => {
        expect(pageTitle('Getting Started', '/docs/getting-started')).toBe('BLIT386 - Getting Started');
    });

    test('tells an API page apart from the guide of the same name', () => {
        expect(pageTitle('Audio', '/docs/api/audio')).toBe('BLIT386 - Audio API reference');
        expect(pageTitle('Audio', '/docs/guides/audio')).toBe('BLIT386 - Audio');
    });

    test('marks Build a Game kit guides', () => {
        expect(pageTitle('Input', '/docs/build-a-game/kit-guides/input')).toBe('BLIT386 - Input (Build a Game)');
    });

    test('leaves a title that already names the brand alone', () => {
        expect(pageTitle('BLIT386 1.3.0 - the engine learns to make noise', '/blog/audio-release-1-3-0')).toBe(
            'BLIT386 1.3.0 - the engine learns to make noise',
        );
    });

    test('is idempotent', () => {
        const once = pageTitle('Palette', '/docs/api/palette');
        expect(pageTitle(once, '/docs/api/palette')).toBe(once);
    });

    test('defaults to no section suffix without a path', () => {
        expect(pageTitle('Palette')).toBe('BLIT386 - Palette');
    });
});

describe('headingTitle', () => {
    test('adds the API suffix without the brand', () => {
        expect(headingTitle('Audio', '/docs/api/audio')).toBe('Audio API reference');
    });

    test('leaves every other page alone, kit guides included', () => {
        expect(headingTitle('Audio', '/docs/guides/audio')).toBe('Audio');
        expect(headingTitle('Input', '/docs/build-a-game/kit-guides/input')).toBe('Input');
    });
});
