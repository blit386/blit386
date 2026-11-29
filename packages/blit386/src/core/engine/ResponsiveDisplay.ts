/**
 * The responsive display mode (`HardwareSettings.responsiveDisplay`): picking the logical size and whole-number
 * scale from the canvas's parent element, watching that parent for resizes, and applying a settled resize at a
 * frame boundary. Part of {@link BTAPI}; not part of the BT API.
 */

import { createOverlayLayout } from '../../overlay';
import type { IRenderer } from '../../render/IRenderer';
import { applyResponsiveCanvasStyles } from '../../utils/CanvasLayoutStyles';
import * as errorMessages from '../../utils/errorMessages';
import { MAX_RENDER_DIMENSION, MAX_RENDER_PIXELS } from '../../utils/RenderLimits';
import { Vector2i } from '../../utils/Vector2i';
import type { BTAPI } from '../BTAPI';
import type { HardwareSettings, ResponsiveDisplaySettings } from '../IBTDemo';

/** How long the parent's size must stay still before a resize is applied, so a window drag rebuilds once. */
export const RESIZE_SETTLE_MS = 150;

/** Logical size, scale and CSS size picked by {@link computeResponsiveSize}. */
export interface ResponsiveSize {
    /** Logical display width in pixels. */
    width: number;

    /** Logical display height in pixels (always `responsiveDisplay.height`). */
    height: number;

    /** Whole-number scale; `1` also when the canvas had to be shrunk to fit. */
    scale: number;

    /** Canvas width in CSS pixels. */
    cssWidth: number;

    /** Canvas height in CSS pixels. */
    cssHeight: number;
}

/** `HardwareSettings` fields that fix the size and so cannot be combined with `responsiveDisplay`. */
const CONFLICTING_FIELDS = ['displaySize', 'drawingBufferSize', 'maxCanvasSize'] as const;

/**
 * Picks the logical size and scale for a parent element's content box.
 *
 * The scale is the largest whole number `s >= 1` at which `height * s` fits the parent's height and
 * `(minWidth ?? 1) * s` fits its width. The width is `floor(parentWidth / s)`, clamped to `minWidth` and to
 * `maxWidth` (and to the engine's render limits). When `s = 1` still does not fit, the CSS size is shrunk to fit,
 * keeping the aspect ratio.
 *
 * @param parentWidth - Parent content-box width in CSS pixels (greater than 0).
 * @param parentHeight - Parent content-box height in CSS pixels (greater than 0).
 * @param settings - The game's validated responsive display settings.
 * @returns The picked size.
 */
export function computeResponsiveSize(
    parentWidth: number,
    parentHeight: number,
    settings: ResponsiveDisplaySettings,
): ResponsiveSize {
    const { height } = settings;
    const minWidth = settings.minWidth ?? 1;
    const maxWidth = Math.min(
        settings.maxWidth ?? MAX_RENDER_DIMENSION,
        MAX_RENDER_DIMENSION,
        Math.floor(MAX_RENDER_PIXELS / height),
    );
    const scale = Math.max(1, Math.min(Math.floor(parentHeight / height), Math.floor(parentWidth / minWidth)));
    const width = Math.min(Math.max(Math.floor(parentWidth / scale), minWidth), maxWidth);
    const cssWidth = width * scale;
    const cssHeight = height * scale;
    const shrink = Math.min(1, parentWidth / cssWidth, parentHeight / cssHeight);

    return {
        width,
        height,
        scale,
        cssWidth: Math.max(1, Math.floor(cssWidth * shrink)),
        cssHeight: Math.max(1, Math.floor(cssHeight * shrink)),
    };
}

/**
 * Checks `responsiveDisplay` in a `configure()` result: no fixed-size field alongside it, and every value a
 * positive whole number within {@link MAX_RENDER_DIMENSION}, with `minWidth <= maxWidth`. The pixel-area limit is
 * checked afterwards on the merged `minWidth x height` placeholder by `validateDimensions`.
 *
 * @param partial - The game's `configure()` result, or `undefined` when it has no `configure()`.
 * @returns A user-facing error, or `null` when the settings are valid or the mode is not used.
 */
export function findResponsiveDisplayError(partial: Partial<HardwareSettings> | undefined): string | null {
    const settings = partial?.responsiveDisplay;

    if (partial === undefined || settings === undefined || settings === null) {
        return null;
    }

    for (const field of CONFLICTING_FIELDS) {
        // `null` counts too: the merge turns a null size into an invalid one, which would fail with a vaguer error.
        // eslint-disable-next-line security/detect-object-injection -- field comes from CONFLICTING_FIELDS
        if (partial[field] !== undefined) {
            return errorMessages.responsiveDisplayConflictError(field);
        }
    }

    const values = [
        ['responsiveDisplay.height', settings.height],
        ['responsiveDisplay.minWidth', settings.minWidth],
        ['responsiveDisplay.maxWidth', settings.maxWidth],
    ] as const;

    for (const [field, value] of values) {
        const isRequired = field === 'responsiveDisplay.height';

        if ((isRequired || value !== undefined) && !isWholeInRange(value)) {
            return errorMessages.responsiveDisplayValueError(field, value, MAX_RENDER_DIMENSION);
        }
    }

    const { minWidth, maxWidth } = settings;

    if (minWidth !== undefined && maxWidth !== undefined && minWidth > maxWidth) {
        return errorMessages.responsiveDisplayRangeError(minWidth, maxWidth);
    }

    return null;
}

/**
 * Reads an element's content-box size in CSS pixels (client size minus padding).
 *
 * @param element - The canvas's parent element.
 * @returns Width and height, each `0` or more.
 */
export function measureContentBox(element: HTMLElement): { width: number; height: number } {
    const style = getComputedStyle(element);
    const width = element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const height = element.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);

    return { width: Math.max(0, Math.floor(width || 0)), height: Math.max(0, Math.floor(height || 0)) };
}

/** Sizes the display from the canvas's parent and applies settled resizes. */
export class ResponsiveDisplay {
    /** Watches the canvas's parent; `null` while detached. */
    private observer: ResizeObserver | null = null;

    /** Pending settle timer from the last observed resize. */
    private settleTimer: ReturnType<typeof setTimeout> | null = null;

    /** Set once the parent's size has settled; consumed by {@link applyPending}. */
    private isPending = false;

    /**
     * Content-box size the observer last reported, floored to whole CSS pixels. Unlike `clientWidth` it is never
     * rounded up past the real (fractional) size. `null` until the first report.
     */
    private observed: { width: number; height: number } | null = null;

    /**
     * Creates the part for one engine.
     *
     * @param engine - The engine this part belongs to.
     */
    public constructor(private readonly engine: BTAPI) {}

    /**
     * Measures the canvas's parent and writes the picked size into `hwSettings.displaySize` (in place) and the
     * canvas CSS. Called by `RendererSetup.initRenderer` before the renderer is built, responsive mode only.
     *
     * @param canvas - Render target canvas.
     * @param settings - The game's validated responsive display settings.
     * @returns `false` (after logging) when the parent is missing or, with the canvas left out, measures `0` in either
     *   direction.
     */
    public sizeAtInit(canvas: HTMLCanvasElement, settings: ResponsiveDisplaySettings): boolean {
        const parent = canvas.parentElement;

        if (!parent) {
            console.error(`[BT] ${errorMessages.RESPONSIVE_DISPLAY_NO_PARENT_MESSAGE}`);

            return false;
        }

        const box = measureWithoutCanvas(canvas, parent);

        if (box.width <= 0 || box.height <= 0) {
            console.error(`[BT] ${errorMessages.RESPONSIVE_DISPLAY_NO_HEIGHT_MESSAGE}`);

            return false;
        }

        const size = computeResponsiveSize(box.width, box.height, settings);

        this.engine.hwSettings?.displaySize.set(size.width, size.height);
        applyResponsiveCanvasStyles(canvas, size.cssWidth, size.cssHeight);

        return true;
    }

    /**
     * Starts watching the canvas's parent for resizes. A no-op for a game without `responsiveDisplay`, so a fixed-size
     * game never gets an observer.
     *
     * @param canvas - Render target canvas.
     */
    public attach(canvas: HTMLCanvasElement): void {
        this.detach();

        const parent = canvas.parentElement;

        if (!this.engine.hwSettings?.responsiveDisplay || !parent || typeof ResizeObserver === 'undefined') {
            return;
        }

        this.observer = new ResizeObserver((entries) => {
            const rect = entries.at(-1)?.contentRect;

            this.observed = rect ? { width: Math.floor(rect.width), height: Math.floor(rect.height) } : null;

            if (this.settleTimer !== null) {
                clearTimeout(this.settleTimer);
            }

            this.settleTimer = setTimeout(() => {
                this.settleTimer = null;
                this.isPending = true;
            }, RESIZE_SETTLE_MS);
        });
        this.observer.observe(parent);
    }

    /** Stops watching and drops a pending resize. */
    public detach(): void {
        this.observer?.disconnect();
        this.observer = null;

        if (this.settleTimer !== null) {
            clearTimeout(this.settleTimer);
            this.settleTimer = null;
        }

        this.isPending = false;
        this.observed = null;
    }

    /**
     * Applies a settled resize, if there is one. Called at the top of every update and render callback, so the
     * game's next `update()` or `render()` already sees the new size. Skipped during a `BT.renderAt` seek, which must
     * replay at the size it started with, and while the seek keeps the game parked (a parked re-render for a capture
     * must not change it); the resize then waits for the next live frame.
     */
    public applyPending(): void {
        if (!this.isPending || this.engine.isSeeking || this.engine.isSeekParked) {
            return;
        }

        this.isPending = false;

        const { canvas, hwSettings, renderer } = this.engine;
        const settings = hwSettings?.responsiveDisplay;

        if (!canvas || !hwSettings || !settings || !renderer) {
            return;
        }

        const box = this.settledBox(canvas);

        // A hidden parent (display: none, a collapsed tab) measures 0: keep the current size until it is back.
        if (!box) {
            return;
        }

        const size = computeResponsiveSize(box.width, box.height, settings);

        applyResponsiveCanvasStyles(canvas, size.cssWidth, size.cssHeight);

        const displaySize = hwSettings.displaySize;

        if (displaySize.x !== size.width || displaySize.y !== size.height) {
            this.resize(displaySize, size, renderer);
        }
    }

    /**
     * Reads the parent's settled content box: the observer's last entry, else a fresh measure with the canvas left
     * out.
     *
     * @param canvas - The engine canvas.
     * @returns The box, or `null` when there is no parent or it measures `0` in either direction.
     */
    private settledBox(canvas: HTMLCanvasElement): { width: number; height: number } | null {
        const parent = canvas.parentElement;
        const box = this.observed ?? (parent ? measureWithoutCanvas(canvas, parent) : null);

        return box && box.width > 0 && box.height > 0 ? box : null;
    }

    /**
     * Moves the engine to a new logical size and tells the game.
     *
     * @param displaySize - `hwSettings.displaySize`, changed in place: PointerInput holds this object and maps pointer
     *   positions through it.
     * @param size - The picked size.
     * @param renderer - Active renderer.
     */
    private resize(displaySize: Vector2i, size: ResponsiveSize, renderer: IRenderer): void {
        displaySize.set(size.width, size.height);
        renderer.resize(displaySize);
        // The canvas CSS already changed, so this reads the new canvas rect.
        this.engine.pointer?.remapAfterResize();

        const font = this.engine.systemFont;

        if (this.engine.overlay && font) {
            const layout = createOverlayLayout(size.width, size.height, font.measureTextSize('A').height);

            this.engine.overlay.setLayout(layout, this.engine.loop?.getTicks() ?? 0);
        }

        this.engine.demo?.onDisplayResize?.(new Vector2i(size.width, size.height));
    }
}

/**
 * Measures the parent's content box with the canvas taken out of layout, so a parent whose size comes only from the
 * canvas (no height of its own) measures `0` instead of the canvas's current size. Restores the canvas's own inline
 * `display` before returning, inside the same task, so no layout change is ever painted or observed.
 *
 * @param canvas - Render target canvas.
 * @param parent - The canvas's parent element.
 * @returns The parent's content-box size without the canvas.
 */
function measureWithoutCanvas(canvas: HTMLCanvasElement, parent: HTMLElement): { width: number; height: number } {
    const { style } = canvas;
    const display = style.getPropertyValue('display');
    const priority = style.getPropertyPriority('display');

    style.setProperty('display', 'none', 'important');

    try {
        return measureContentBox(parent);
    } finally {
        style.setProperty('display', display, priority);
    }
}

/**
 * Whether a `responsiveDisplay` value is a whole number from 1 to {@link MAX_RENDER_DIMENSION}.
 *
 * @param value - Raw value from `configure()`.
 * @returns `true` when valid.
 */
function isWholeInRange(value: unknown): boolean {
    return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_RENDER_DIMENSION;
}
