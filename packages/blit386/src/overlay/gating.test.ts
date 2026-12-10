/**
 * Unit tests for the overlay gating resolver and its `?nooverlay` URL flag reader.
 *
 * Runs in the default node environment on purpose, like `splash/gating.test.ts`:
 * `globalThis.location` is stubbed by hand.
 */

import { describe, expect, it } from 'vitest';

import { defaultConfig } from '../core/mergeHardwareSettings';
import { applyOverlayUrlFlag, readNoOverlayFlag, resolveOverlayEnabled } from './gating';

describe('resolveOverlayEnabled', () => {
    it('honors an explicit configure() flag over ?nooverlay', () => {
        expect(resolveOverlayEnabled({ configureFlag: true, urlForceOff: true })).toBe(true);
        expect(resolveOverlayEnabled({ configureFlag: false, urlForceOff: false })).toBe(false);
    });

    it('lets ?nooverlay switch the overlay off when configure() left it unset', () => {
        expect(resolveOverlayEnabled({ configureFlag: undefined, urlForceOff: true })).toBe(false);
    });

    it('defaults to on when nothing is set', () => {
        expect(resolveOverlayEnabled({ configureFlag: undefined, urlForceOff: false })).toBe(true);
    });
});

describe('readNoOverlayFlag', () => {
    it('reports false when there is no location', () => {
        const original = Reflect.getOwnPropertyDescriptor(globalThis, 'location');

        Reflect.deleteProperty(globalThis, 'location');

        try {
            expect(readNoOverlayFlag()).toBe(false);
        } finally {
            if (original) {
                Reflect.defineProperty(globalThis, 'location', original);
            }
        }
    });

    it('reads a valueless ?nooverlay flag next to other flags', () => {
        withSearch('?nosplash&nooverlay', () => {
            expect(readNoOverlayFlag()).toBe(true);
        });
    });

    it('ignores an unrelated query string', () => {
        withSearch('?nosplash&seed=42', () => {
            expect(readNoOverlayFlag()).toBe(false);
        });
    });
});

describe('applyOverlayUrlFlag', () => {
    it('switches merged settings off under ?nooverlay when configure() left the flag unset', () => {
        withSearch('?nooverlay', () => {
            const settings = defaultConfig();

            applyOverlayUrlFlag(settings, undefined);
            expect(settings.isOverlayEnabled).toBe(false);
        });
    });

    it('lets the current name, then the legacy alias, win over ?nooverlay', () => {
        withSearch('?nooverlay', () => {
            const current = defaultConfig();
            const legacy = defaultConfig();

            applyOverlayUrlFlag(current, { isOverlayEnabled: true, overlayEnabled: false });
            applyOverlayUrlFlag(legacy, { overlayEnabled: true });
            expect(current.isOverlayEnabled).toBe(true);
            expect(legacy.isOverlayEnabled).toBe(true);
        });
    });
});

/**
 * Runs `body` with `globalThis.location.search` stubbed to `search`.
 *
 * @param search - Query string including the leading '?'.
 * @param body - Assertions to run while the stub is installed.
 */
function withSearch(search: string, body: () => void): void {
    const original = Reflect.getOwnPropertyDescriptor(globalThis, 'location');

    Reflect.defineProperty(globalThis, 'location', {
        configurable: true,
        value: { search },
        writable: true,
    });

    try {
        body();
    } finally {
        Reflect.deleteProperty(globalThis, 'location');

        if (original) {
            Reflect.defineProperty(globalThis, 'location', original);
        }
    }
}
