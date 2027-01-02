/**
 * Shared fixture for the HDR screen specs: a `matchMedia` stub whose `(dynamic-range: high)` answer a test can change.
 *
 * Not exported from `BLIT386.ts`, so it never reaches the dist build; `src/__test__/**` is outside coverage.
 */

import { vi } from 'vitest';

/** Spies and controls returned by {@link stubDynamicRange}. */
type DynamicRangeStub = {
    /** The stubbed `matchMedia` itself. */
    matchMedia: ReturnType<typeof vi.fn>;

    /** Spy on `addEventListener` of the dynamic-range query list. */
    addListener: ReturnType<typeof vi.fn>;

    /** Spy on `removeEventListener` of the dynamic-range query list. */
    removeListener: ReturnType<typeof vi.fn>;

    /** Moves the page to an HDR (`true`) or a standard (`false`) screen and fires `change`. */
    change: (isHigh: boolean) => void;
};

/**
 * Stubs `globalThis.matchMedia`. Every query other than dynamic range never matches. Undo it with
 * `vi.unstubAllGlobals()`.
 *
 * @param isHigh - Whether the page starts on an HDR screen.
 * @returns The spies, and `change` to move the page to another screen.
 */
export function stubDynamicRange(isHigh: boolean): DynamicRangeStub {
    const target = new EventTarget();
    const addListener = vi.fn(target.addEventListener.bind(target));
    const removeListener = vi.fn(target.removeEventListener.bind(target));
    const screen = { matches: isHigh, addEventListener: addListener, removeEventListener: removeListener };
    const matchMedia = vi.fn((query: string) =>
        query === '(dynamic-range: high)' ? screen : Object.assign(new EventTarget(), { matches: false }),
    );

    vi.stubGlobal('matchMedia', matchMedia);

    return {
        matchMedia,
        addListener,
        removeListener,
        change: (matches) => {
            screen.matches = matches;
            target.dispatchEvent(Object.assign(new Event('change'), { matches }));
        },
    };
}
