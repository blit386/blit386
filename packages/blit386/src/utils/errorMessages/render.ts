/**
 * Renderer, WebGPU, overlay, render-size and `BT.renderAt` messages.
 */

/**
 * Friendly message for a WebGPU adapter failure.
 *
 * Shown when `requestAdapter()` resolves to null (hardware acceleration
 * disabled, drivers too old, or running in a VM / remote desktop).
 */
export const WEBGPU_ADAPTER_MESSAGE =
    "Your computer's graphics card couldn't start WebGPU. Try updating your browser, or check that hardware acceleration is enabled.";

/**
 * Friendly message for a WebGPU device failure.
 *
 * Shown when `requestDevice()` rejects (GPU resource exhaustion or a
 * transient driver error).
 */
export const WEBGPU_DEVICE_MESSAGE =
    "Couldn't connect to the graphics card. Try closing other tabs or restarting the browser.";

/**
 * Returns the message logged when a running WebGPU device is lost.
 *
 * Shown when `GPUDevice.lost` settles for any reason but the engine's own `destroy()` (a GPU process
 * crash, a driver reset, a laptop switching graphics cards); every later frame is dropped.
 *
 * @param detail - The browser's `GPUDeviceLostInfo.message`, which may be empty.
 * @returns User-facing error string.
 */
export function webgpuDeviceLostError(detail: string): string {
    const reason = detail === '' ? '' : ` (${detail})`;

    return `The graphics card stopped responding, so the game can't draw anymore${reason}. Reload the page to start it again`;
}

/**
 * The software renderer could not get a 2D context because WebGPU already holds the canvas.
 *
 * Shown when the software backend starts on a canvas a WebGPU run already used (a `BT.init()` restart with
 * `backend: 'software'`, or the fallback after WebGPU failed past creating its context); a canvas keeps the first
 * context type it was given.
 */
export const SOFTWARE_CANVAS_TAKEN_MESSAGE =
    "Couldn't start the software renderer because WebGPU is already using this canvas. Start with backend: 'software' in configure(), or add ?backend=software to the URL, on a fresh page load";

/**
 * Friendly message for the overlay setup path when the rendering backend is unavailable.
 *
 * Shown when overlay initialization runs before a backend has been selected.
 */
export const OVERLAY_NO_BACKEND_MESSAGE =
    "Couldn't start the overlay because the rendering backend isn't ready yet. Try initializing the engine before creating the overlay.";

/**
 * Returns the error message for an overlay configure number outside its allowed range.
 *
 * @param field - Hardware settings field (or `style.field` path) that holds the bad value.
 * @param value - Rejected value.
 * @param range - Plain-English description of the allowed values.
 * @returns User-facing error string.
 */
export function overlaySettingRangeError(field: string, value: unknown, range: string): string {
    return `${field} must be ${range} (got ${String(value)}). Update configure() to return a valid value`;
}

/**
 * Returns the error message for a render dimension that is not a positive whole-number pixel size.
 *
 * @param field - Hardware settings field that contains the invalid size.
 * @param size - Invalid size formatted as `WIDTHxHEIGHT`.
 * @returns User-facing error string.
 */
export function renderDimensionInvalidError(field: string, size: string): string {
    return (
        `${field} must use whole-number pixel dimensions greater than 0 (got ${size}). ` +
        'Update configure() to return a positive integer width and height'
    );
}

/**
 * Returns the error message for a render dimension whose width or height exceeds engine limits.
 *
 * @param field - Hardware settings field that contains the invalid size.
 * @param size - Invalid size formatted as `WIDTHxHEIGHT`.
 * @param maxWidth - Maximum accepted width in pixels.
 * @param maxHeight - Maximum accepted height in pixels.
 * @returns User-facing error string.
 */
export function renderDimensionTooLargeError(field: string, size: string, maxWidth: number, maxHeight: number): string {
    return (
        `${field} is too large (got ${size}). ` + `Use a size no larger than ${maxWidth}x${maxHeight} in configure()`
    );
}

/**
 * Returns the error message for a render dimension whose total pixel area exceeds engine limits.
 *
 * @param field - Hardware settings field that contains the invalid size.
 * @param size - Invalid size formatted as `WIDTHxHEIGHT`.
 * @param maxPixels - Maximum accepted total pixels.
 * @returns User-facing error string.
 */
export function renderDimensionAreaTooLargeError(field: string, size: string, maxPixels: number): string {
    return `${field} uses too many pixels (got ${size}). Use a size with ${maxPixels.toLocaleString('en-US')} total pixels or fewer`;
}

/**
 * Returns the error message for a render dimension that exceeds the active WebGPU texture limit.
 *
 * @param field - Hardware settings field that contains the invalid size.
 * @param size - Invalid size formatted as `WIDTHxHEIGHT`.
 * @param maxTextureDimension2D - WebGPU adapter/device texture dimension limit.
 * @returns User-facing error string.
 */
export function renderDimensionGPULimitError(field: string, size: string, maxTextureDimension2D: number): string {
    return (
        `${field} is too large for this graphics card (got ${size}). ` +
        `Use a width and height of ${maxTextureDimension2D} pixels or fewer`
    );
}

/**
 * Returns the error message for `configure()` returning `responsiveDisplay` together with a fixed-size field.
 *
 * @param field - The fixed-size hardware settings field that was also set.
 * @returns User-facing error string.
 */
export function responsiveDisplayConflictError(field: string): string {
    return (
        `responsiveDisplay picks the display size itself, so it can't be combined with ${field}. ` +
        `Remove ${field} from configure(), or remove responsiveDisplay to use a fixed size`
    );
}

/**
 * Returns the error message for a `responsiveDisplay` value that is not a positive whole number within the limit.
 *
 * @param field - The `responsiveDisplay.*` path that holds the bad value.
 * @param value - Rejected value.
 * @param max - Largest accepted value.
 * @returns User-facing error string.
 */
export function responsiveDisplayValueError(field: string, value: unknown, max: number): string {
    return `${field} must be a whole number from 1 to ${max} (got ${String(value)}). Update configure() to return a valid value`;
}

/**
 * Returns the error message for a `responsiveDisplay` whose `minWidth` is larger than its `maxWidth`.
 *
 * @param minWidth - Configured minimum logical width.
 * @param maxWidth - Configured maximum logical width.
 * @returns User-facing error string.
 */
export function responsiveDisplayRangeError(minWidth: number, maxWidth: number): string {
    return (
        `responsiveDisplay.minWidth (${minWidth}) is larger than responsiveDisplay.maxWidth (${maxWidth}). ` +
        'Make minWidth the smaller of the two'
    );
}

/**
 * Message for a responsive display whose canvas parent has no height to fill.
 *
 * Shown when `init()` measures the canvas's parent element with the canvas left out and finds a height or width of
 * `0` - a parent whose size comes only from its content (the canvas).
 */
export const RESPONSIVE_DISPLAY_NO_HEIGHT_MESSAGE =
    "responsiveDisplay needs the canvas's parent element to have a size of its own, but without the canvas it " +
    'measured 0. Give the parent a fixed height in CSS (for example height: 300px or height: 100dvh)';

/** Thrown by `BT.effectAdd` for a display-tier effect in the responsive display mode, which has no drawing buffer. */
export const RESPONSIVE_DISPLAY_TIER_EFFECT_MESSAGE =
    'Display-tier effects (CRT and similar) are not available with responsiveDisplay: the drawing buffer always ' +
    'matches the logical size. Use pixel-tier effects, or a fixed displaySize with drawingBufferSize';

/** Shown when `init()` runs in the responsive display mode on a canvas that is not inside any element. */
export const RESPONSIVE_DISPLAY_NO_PARENT_MESSAGE =
    'responsiveDisplay sizes the canvas from its parent element, but the canvas has none. ' +
    'Put the canvas inside an element with a fixed height before BT.init()';

/** A capture was still waiting for a frame when its renderer was destroyed or re-initialized (BT.init restart). */
export const RENDERER_RESET_MESSAGE =
    "Can't capture frame: renderer was reset before the frame rendered. Call BT.captureFrame() again once BT.init() has resolved";

/**
 * `BT.renderAt()` called before the game loop exists - before init() finished, or while the splash is up.
 */
export const RENDER_AT_NOT_READY_MESSAGE =
    "Can't seek with BT.renderAt() because the game loop hasn't started yet. Call it after init() has finished and the splash is gone";

/** `BT.renderAt()` re-ran the game's init() for a `from: 'start'` seek and it failed. */
export const RENDER_AT_INIT_FAILED_MESSAGE =
    "BT.renderAt() re-ran your game's init() to start the seek from the beginning, and init() failed. A class game keeps its previous state and BT.resume() continues it (an object-literal game keeps any fields init() wrote before it failed), but palette and post-process effects the seek cleared are gone. Check the console for the init() error";

/** `BT.renderAt()` built a fresh game instance for a `from: 'start'` seek and its constructor threw. */
export const RENDER_AT_CONSTRUCT_FAILED_MESSAGE =
    'BT.renderAt() builds a fresh copy of your game class to start the seek from the beginning, and its constructor threw. Nothing was reset, so your game is as it was. Check the console for the constructor error';

/**
 * `BT.renderAt()` got a time that is not a finite, non-negative number of seconds, or one too large
 * to count in ticks.
 *
 * @param seconds - The value passed.
 * @returns Tier 1 error message.
 */
export function renderAtSecondsError(seconds: unknown): string {
    return `BT.renderAt() needs a time in seconds that is zero or more (and small enough to count in ticks). Got: ${String(seconds)}`;
}

/**
 * `BT.renderAt()` got a second argument that is not an options object (for example a bare `'current'`).
 *
 * @param options - The value passed.
 * @returns Tier 1 error message.
 */
export function renderAtOptionsError(options: unknown): string {
    return `BT.renderAt() takes its options as an object, like { from: 'current' }. Got: ${String(options)}`;
}

/**
 * `BT.renderAt()` got an unknown `from` option.
 *
 * @param from - The value passed.
 * @returns Tier 1 error message.
 */
export function renderAtFromError(from: unknown): string {
    return `BT.renderAt() option 'from' must be 'start' or 'current'. Got: ${String(from)}`;
}

/**
 * `BT.renderAt(..., { from: 'current' })` asked for a tick that already passed.
 *
 * @param targetTicks - Tick the seek asked for.
 * @param currentTicks - Tick the game is on.
 * @returns Tier 1 error message.
 */
export function renderAtPastError(targetTicks: number, currentTicks: number): string {
    return (
        `BT.renderAt() can't seek backwards with from: 'current' (asked for tick ${targetTicks}, the game is on tick ${currentTicks}). ` +
        "Use from: 'start' to replay from the beginning"
    );
}
