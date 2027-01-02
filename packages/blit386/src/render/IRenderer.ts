import type { BitmapFont } from '../assets/BitmapFont';
import type { Palette } from '../assets/Palette';
import type { SpriteSheet } from '../assets/SpriteSheet';
import type { OverlayRendererDiagnostics } from '../overlay';
import type { Rect2i } from '../utils/Rect2i';
import type { Vector2i } from '../utils/Vector2i';
import type { Effect } from './effects/Effect';

/**
 * Backend-agnostic renderer contract.
 *
 * Any rendering backend (WebGPU, software Canvas 2D, headless test stub, etc.)
 * must satisfy this interface. `BTAPI` holds a reference to `IRenderer`
 * and never depends on the concrete implementation directly, allowing the engine
 * to swap backends at initialization time based on {@link HardwareSettings#backend}.
 *
 * Lifecycle:
 * 1. Call {@link IRenderer#init} once after construction.
 * 2. Per frame: {@link IRenderer#beginFrame} -> draw calls -> {@link IRenderer#endFrame}.
 * 3. Palette must be set via {@link IRenderer#setPalette} before the first {@link IRenderer#beginFrame}.
 *
 * Every backend draws in call order and draws nothing for a rect, sprite source, or stretch target
 * whose width or height is zero or less; the software backend is the pixel spec.
 */
export interface IRenderer {
    /**
     * Whether palette slots with an intensity above `1` are boosted right now: an HDR canvas on a screen the browser
     * reports as HDR. Does not promise a visible difference. Follows the screen the page is on; always `false` on a
     * backend or canvas without HDR.
     */
    readonly isHDRActive: boolean;

    /**
     * Initializes GPU or canvas resources for rendering.
     *
     * @returns `true` when resources are ready; `false` on failure.
     */
    init(): Promise<boolean>;

    /**
     * Changes the logical display size between frames (the responsive display mode), keeping the 1:1 drawing buffer:
     * resizes the canvas and the size-dependent frame targets, and keeps pipelines, effects, textures and the
     * palette. Only called for a renderer built without a separate drawing-buffer size.
     *
     * @param displaySize - New logical display size, in whole pixels within the render limits.
     */
    resize(displaySize: Vector2i): void;

    /**
     * Sets the active palette used for all color lookups this frame and beyond.
     *
     * @param palette - Palette to activate.
     */
    setPalette(palette: Palette): void;

    /**
     * Returns a snapshot of the active palette, or `null` if none has been set.
     *
     * @returns Clone of the active palette, or `null`.
     */
    getPalette(): Palette | null;

    /**
     * Begins a new frame. Resets per-frame draw batches.
     *
     * @throws Error if no palette has been set via {@link setPalette}.
     */
    beginFrame(): void;

    /**
     * Sets the background clear color for the current frame using a palette index.
     *
     * @param paletteIndex - Palette index for the clear color.
     */
    setClearColor(paletteIndex: number): void;

    /**
     * Ends the current frame and presents the result to the display.
     *
     * @param deltaMs - Milliseconds of effect time since the previous frame, passed to post-process effects. The game
     *   loop supplies its tick clock so effects stay seekable; the splash passes `0`.
     */
    endFrame(deltaMs: number): void;

    /**
     * Returns aggregated per-frame renderer diagnostic counters for overlay internals.
     *
     * Call after demo and overlay draws complete and before {@link endFrame} resets
     * per-frame batch state.
     *
     * @returns Diagnostic counters for the current frame.
     */
    getFrameDiagnostics(): OverlayRendererDiagnostics;

    /**
     * Draws a filled rectangle.
     *
     * @param rect - Rectangle bounds.
     * @param paletteIndex - Palette color index.
     */
    drawRectFill(rect: Rect2i, paletteIndex: number): void;

    /**
     * Draws a single pixel.
     *
     * @param pos - Pixel position.
     * @param paletteIndex - Palette color index.
     */
    drawPixel(pos: Vector2i, paletteIndex: number): void;

    /**
     * Draws a single pixel at raw coordinates.
     * More efficient than {@link IRenderer#drawPixel} when coordinates are already unpacked -
     * avoids constructing a `Vector2i` just to shuttle two numbers.
     *
     * @param x - X position.
     * @param y - Y position.
     * @param paletteIndex - Palette color index.
     */
    drawPixelXY(x: number, y: number, paletteIndex: number): void;

    /**
     * Draws a line between two points.
     *
     * @param p0 - Start point.
     * @param p1 - End point.
     * @param paletteIndex - Palette color index.
     */
    drawLine(p0: Vector2i, p1: Vector2i, paletteIndex: number): void;

    /**
     * Draws a rectangle outline.
     *
     * @param rect - Rectangle bounds.
     * @param paletteIndex - Palette color index.
     */
    drawRect(rect: Rect2i, paletteIndex: number): void;

    /**
     * Fills a rectangular region with a palette-indexed color.
     *
     * @param rect - Region to fill.
     * @param paletteIndex - Palette color index.
     */
    clearRect(rect: Rect2i, paletteIndex: number): void;

    /**
     * Draws a sprite region from an indexed sprite sheet.
     *
     * @param spriteSheet - Source sprite sheet (must be indexized).
     * @param srcRect - Region to copy from the sprite sheet.
     * @param destPos - Screen position to draw at.
     * @param paletteOffset - Palette index offset applied at draw time (default 0).
     */
    drawSprite(spriteSheet: SpriteSheet, srcRect: Rect2i, destPos: Vector2i, paletteOffset?: number): void;

    /**
     * Draws a flipped / quarter-turned sprite region. `destPos` is the top-left of the post-flags
     * footprint (`sh x sw` for a 90 or 270 degree turn).
     *
     * @param spriteSheet - Source sprite sheet (must be indexized).
     * @param srcRect - Region to copy from the sprite sheet.
     * @param destPos - Screen position of the footprint's top-left corner.
     * @param paletteOffset - Palette index offset applied at draw time.
     * @param orientation - Orientation index `1`-`7` from `resolveSpriteOrientation` (`0` uses {@link drawSprite}).
     */
    drawSpriteOriented(
        spriteSheet: SpriteSheet,
        srcRect: Rect2i,
        destPos: Vector2i,
        paletteOffset: number,
        orientation: number,
    ): void;

    /**
     * Draws the post-flags footprint of a sprite region stretched into a destination box, sampling each
     * destination pixel at its center with exact ties rounding down (see "Stretch sampling" in
     * `docs/api-rendering.md`). Used for integer `scale` and for a `Rect2i` destination.
     *
     * @param spriteSheet - Source sprite sheet (must be indexized).
     * @param srcRect - Region to copy from the sprite sheet.
     * @param destX - Box left edge in display coordinates.
     * @param destY - Box top edge in display coordinates.
     * @param destW - Box width in pixels (at least 1).
     * @param destH - Box height in pixels (at least 1).
     * @param paletteOffset - Palette index offset applied at draw time.
     * @param orientation - Orientation index `0`-`7` from `resolveSpriteOrientation`.
     */
    drawSpriteStretched(
        spriteSheet: SpriteSheet,
        srcRect: Rect2i,
        destX: number,
        destY: number,
        destW: number,
        destH: number,
        paletteOffset: number,
        orientation: number,
    ): void;

    /**
     * Draws text using a bitmap font.
     *
     * @param font - Bitmap font with character glyphs (underlying sheet must be indexized).
     * @param pos - Text position (top-left corner).
     * @param text - String to render.
     * @param paletteOffset - Palette index offset applied to all glyphs (default 0).
     */
    drawBitmapText(font: BitmapFont, pos: Vector2i, text: string, paletteOffset?: number): void;

    /**
     * Captures the next rendered frame as a PNG blob. A second call while a
     * capture is pending rejects the prior pending promise.
     *
     * @returns Promise resolving to a PNG Blob after the next {@link IRenderer#endFrame}.
     */
    captureFrame(): Promise<Blob>;

    /**
     * Captures the next rendered frame at logical `BT.displaySize`, bypassing any
     * drawing-buffer upscale and display-tier post-process effects. Backs the public
     * `BT.captureFrame({ size: 'display' })`; unlike {@link captureFrame}, this does not
     * match `BT.outputSize` when `drawingBufferSize` is set. A second call while a
     * capture is pending rejects the prior pending promise. Has its own pending slot,
     * independent of {@link captureFrameForShortcut}, so a public capture and an F9 press
     * never supersede each other.
     *
     * @returns Promise resolving to a PNG Blob after the next {@link IRenderer#endFrame}.
     */
    captureFrameAtDisplaySize(): Promise<Blob>;

    /**
     * Same capture as {@link captureFrameAtDisplaySize} but from a separate pending slot
     * reserved for the F9 / Shift+F9 dev-mode shortcuts, so a shortcut press can neither
     * supersede nor be superseded by a public `BT.captureFrame({ size: 'display' })`.
     *
     * @returns Promise resolving to a PNG Blob after the next {@link IRenderer#endFrame}.
     */
    captureFrameForShortcut(): Promise<Blob>;

    /**
     * Rejects every pending capture and releases the frame resources the backend holds outside
     * its draw pipelines (on WebGPU the palette buffer, effect chains, and frame textures). Pipeline
     * buffers stay; the engine destroys the `GPUDevice` right after. The engine calls it when it drops
     * a renderer (a `BT.init` restart), so an awaited `BT.captureFrame()` fails instead of hanging.
     * {@link init} calls it first on a re-run.
     */
    destroy(): void;

    /**
     * Sets the camera offset for scrolling.
     *
     * @param offset - Camera position in pixels.
     */
    setCameraOffset(offset: Vector2i): void;

    /**
     * Gets the current camera offset.
     *
     * @returns Copy of the current camera position.
     */
    getCameraOffset(): Vector2i;

    /**
     * Resets the camera offset to the origin (0, 0).
     */
    resetCamera(): void;

    /**
     * Appends a fullscreen post-processing effect.
     *
     * Backends that do not support shader effects must throw with a clear message.
     *
     * @param effect - Effect instance to append.
     */
    addEffect(effect: Effect): void;

    /**
     * Removes a previously registered post-processing effect.
     *
     * @param effect - Effect instance to remove.
     */
    removeEffect(effect: Effect): void;

    /**
     * Removes every registered post-processing effect.
     */
    clearEffects(): void;
}
