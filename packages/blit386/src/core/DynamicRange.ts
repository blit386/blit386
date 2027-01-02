/**
 * Watches whether the page is on a screen that can show colors brighter than white.
 */

/** CSS media query that matches on an HDR screen. */
const MEDIA_QUERY = '(dynamic-range: high)';

/**
 * Follows the `dynamic-range` media feature between {@link attach} and {@link detach}.
 *
 * The match changes at runtime: the window moves to another screen, or the user turns HDR off in the system settings.
 * Silently stays `false` on platforms that do not expose `matchMedia`.
 */
export class DynamicRange {
    /** Live media query list this instance is listening on, or null when not attached. */
    private mediaQueryList: MediaQueryList | null = null;

    /** Last match reported by the platform; `false` when not attached. */
    private isMatching = false;

    /** Bound `change` handler so it can be removed in {@link detach}. */
    private readonly handleChange: (event: MediaQueryListEvent) => void;

    /**
     * Creates a screen watcher. Call {@link attach} to start watching.
     */
    constructor() {
        this.handleChange = (event: MediaQueryListEvent): void => {
            this.isMatching = event.matches;
        };
    }

    /**
     * Whether the page is on an HDR screen right now.
     *
     * @returns `true` on an HDR screen; `false` on a standard one, when not attached, or when `matchMedia` is
     *   unavailable.
     */
    public get isHigh(): boolean {
        return this.isMatching;
    }

    /**
     * Reads the current screen and installs the `change` listener.
     *
     * No-ops when `matchMedia` is unavailable. Never throws: when `matchMedia` throws or returns `null` (a sandboxed
     * or hidden iframe), it warns once and {@link isHigh} stays `false`.
     */
    public attach(): void {
        if (typeof globalThis.matchMedia !== 'function') {
            return;
        }

        try {
            const mediaQueryList = globalThis.matchMedia(MEDIA_QUERY);

            // A null return (older Firefox in a hidden iframe) throws a TypeError here, caught below.
            mediaQueryList.addEventListener('change', this.handleChange);
            this.mediaQueryList = mediaQueryList;
            this.isMatching = mediaQueryList.matches;
        } catch (error) {
            console.warn('[BT] matchMedia failed:', error);
        }
    }

    /** Removes the `change` listener. Safe to call repeatedly or when {@link attach} was never called. */
    public detach(): void {
        this.mediaQueryList?.removeEventListener('change', this.handleChange);
        this.mediaQueryList = null;
        this.isMatching = false;
    }
}
