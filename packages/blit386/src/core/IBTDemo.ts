import type { Color32 } from '../utils/Color32';
import type { Vector2i } from '../utils/Vector2i';

/**
 * Magnification filter used by the upscale pass between the pixel chain
 * (logical resolution) and the display chain (output resolution).
 *
 * @since 1.9.0
 */
export type OutputUpscaleFilter = 'nearest' | 'linear';

/**
 * Rendering backend selection for {@link HardwareSettings#backend}.
 *
 * - `'webgpu'` - Hardware-accelerated WebGPU path (default). Supports all draw
 *   primitives, sprites, palette, camera, and fullscreen post-process effects.
 * - `'software'` - Canvas 2D software fallback. Supports draw primitives,
 *   sprites, palette, and camera. Fullscreen shader effects are not available
 *   and will throw when added.
 *
 * @since 1.0.3
 */
export type Backend = 'webgpu' | 'software';

/**
 * Named buses in the audio graph, used by {@link BT.audioVolumeSet},
 * {@link BT.audioVolumeGet}, {@link BT.audioMuteSet}, and {@link BT.isAudioMuted}.
 *
 * `'sfx'` and `'music'` feed into `'main'`, which feeds the audio destination.
 *
 * @since 1.3.0
 */
export type AudioBus = 'main' | 'music' | 'sfx';

/**
 * Where `BT.renderAt` starts its seek: `'start'` replays from tick 0 (on a fresh instance of the game class, which
 * runs `init()` again), `'current'` steps forward from the tick the game is on.
 *
 * @since 1.8.0
 */
export type RenderAtFrom = 'start' | 'current';

/**
 * Options for `BT.renderAt`.
 *
 * @since 1.8.0
 */
export interface RenderAtOptions {
    /** Where the seek starts. Defaults to `'start'`. */
    from?: RenderAtFrom;
}

/**
 * Preferred display orientation for {@link HardwareSettings#preferredOrientation}.
 *
 * - `'landscape'` / `'portrait'` - after init, attempt `screen.orientation.lock()`
 *   with that target (silent no-op when unsupported or rejected).
 * - `'any'` - no lock attempt (default).
 *
 * @since 1.3.1
 */
export type PreferredOrientation = 'landscape' | 'portrait' | 'any';

/**
 * Every valid {@link KeyboardLayout} value, in declaration order. Used to validate
 * {@link HardwareSettings#keyboardLayout} coming from untyped `configure()` code.
 */
export const KEYBOARD_LAYOUTS = ['versus', 'single'] as const;

/**
 * Built-in keyboard face-button defaults for {@link HardwareSettings#keyboardLayout}.
 *
 * - `'versus'` (default) - two keyboard players: player 0 steers with WASD, player 1 with
 *   the arrow keys.
 * - `'single'` - one keyboard player: player 0 steers with WASD *and* the arrow keys;
 *   player 1 moves to IJKL. Also turns on {@link HardwareSettings#isCapturingKeyboardScroll}
 *   unless `configure()` sets that flag explicitly.
 *
 * @since 1.8.0
 */
export type KeyboardLayout = (typeof KEYBOARD_LAYOUTS)[number];

/**
 * Passed to {@link IBTDemo#onHotReload} after a hot reload swaps in new code.
 *
 * @since 1.4.0
 */
export interface HotReloadContext {
    /** Which swap tier ran: `'methods'` swapped the prototype in place; `'reinit'` re-ran `init()` on a fresh instance. */
    reason: 'methods' | 'reinit';

    /** Hot-swap generation number, incremented on every successful swap since page load. */
    generation: number;

    /**
     * Own enumerable fields of the previous demo instance, captured just before `init()` ran on
     * the new one. Present only when `reason` is `'reinit'`.
     */
    snapshot?: Record<string, unknown>;
}

/**
 * Responsive display mode for {@link HardwareSettings#responsiveDisplay}: the logical height stays fixed and the
 * logical width follows the canvas's parent element.
 *
 * The engine picks the largest whole-number scale `s` at which `height * s` fits the parent's height and
 * `(minWidth ?? 1) * s` fits its width, then sets the logical width to `floor(parentWidth / s)`, clamped to
 * `[minWidth, maxWidth]`. The canvas is shown at `width * s` by `height * s` CSS pixels. When even `s = 1` does not
 * fit, the canvas is shrunk to fit and keeps its aspect ratio.
 *
 * All values are positive whole numbers of logical pixels, no larger than `8192`; `minWidth` must not exceed
 * `maxWidth`.
 *
 * @since 1.10.0
 */
export interface ResponsiveDisplaySettings {
    /** Logical height in pixels. Never changes while the game runs. */
    height: number;

    /** Smallest logical width the game accepts. Defaults to `1`. */
    minWidth?: number;

    /**
     * Largest logical width the game accepts. Past it the canvas stops growing; center it with page CSS. Defaults to
     * `8192`.
     */
    maxWidth?: number;
}

/**
 * Engine-facing hardware configuration returned by `configure()` when a demo
 * implements that optional hook, or by {@link defaultConfig} otherwise.
 *
 * @since 0.1.0
 * @changed 1.3.1 Added {@link HardwareSettings#isOverlayToggleHitDebugVisible}.
 * @changed 1.3.1 Shrink bottom-left overlay toggle hit region from 48x48 to 17x13.
 * @changed 1.3.1 Added {@link HardwareSettings#isCapturingPointerScroll}.
 * @changed 1.3.1 Added {@link HardwareSettings#isCapturingKeyboardScroll}.
 * @changed 1.3.1 Added {@link HardwareSettings#isWakeLockEnabled}.
 * @changed 1.3.1 Added {@link HardwareSettings#preferredOrientation}.
 * @changed 1.5.0 Added {@link HardwareSettings#isSplashEnabled}.
 * @changed 1.5.0 Added {@link HardwareSettings#splashColorDark}.
 * @changed 1.5.0 Added {@link HardwareSettings#splashColorLight}.
 * @changed 1.7.0 Added {@link HardwareSettings#isFrameCaptureShortcutEnabled}.
 * @changed 1.8.0 Added {@link HardwareSettings#keyboardLayout}.
 * @changed 1.10.0 Added {@link HardwareSettings#responsiveDisplay}.
 * @changed 1.10.0 {@link HardwareSettings#isOverlayEnabled} defaults to `false` when the page URL carries `?nooverlay`.
 * @changed 1.11.0 Added {@link HardwareSettings#isHDREnabled}.
 */
export interface HardwareSettings {
    /**
     * Logical render resolution in pixels (e.g. `320x240`).
     *
     * Must use positive whole-number dimensions no larger than `8192x8192`
     * and no more than `16,777,216` total pixels. When running in WebGPU mode
     * the width and height must also not exceed the active adapter's
     * `maxTextureDimension2D` limit (typically `8192` or `16384` depending on
     * the GPU); compare both the numeric caps above and
     * `GPUAdapter.limits.maxTextureDimension2D` when choosing dimensions.
     *
     * With {@link HardwareSettings#responsiveDisplay} set, leave this out: the engine derives it from the canvas's
     * parent element before `init()` and changes the width while the game runs (see
     * {@link IBTDemo#onDisplayResize}).
     */
    displaySize: Vector2i;

    /**
     * Output drawing-buffer size in pixels. When set, this drives the WebGPU
     * drawing buffer resolution and enables the `'display'` tier of the
     * post-process effect chain (CRT scanlines, barrel distortion, etc.). CSS
     * layout uses `applyCanvasLayoutStyles` custom properties
     * (`--canvas-aspect-*`, `--canvas-max-*`) derived from this and
     * {@link displaySize}; leave undefined to render at logical `displaySize`
     * with no display-tier effects.
     *
     * Display-tier effects need this to be larger than `displaySize` to express
     * curvature/scanlines/etc. cleanly without floor-quantizing onto the
     * logical pixel grid.
     *
     * Must use positive whole-number dimensions no larger than `8192x8192`
     * and no more than `16,777,216` total pixels. When running in WebGPU mode
     * the width and height must also not exceed the active adapter's
     * `maxTextureDimension2D` limit (typically `8192` or `16384` depending on
     * the GPU); compare both the numeric caps above and
     * `GPUAdapter.limits.maxTextureDimension2D` when choosing dimensions.
     */
    drawingBufferSize?: Vector2i;

    /**
     * Maximum on-screen canvas size in CSS pixels. The demos layout scales the
     * canvas up to the viewport (preserving aspect ratio) but not beyond this
     * size. Defaults to `960x720` in {@link defaultConfig}.
     *
     * Must use positive whole-number dimensions no larger than `8192x8192`
     * and no more than `16,777,216` total pixels. When running in WebGPU mode
     * the width and height must also not exceed the active adapter's
     * `maxTextureDimension2D` limit (typically `8192` or `16384` depending on
     * the GPU); compare both the numeric caps above and
     * `GPUAdapter.limits.maxTextureDimension2D` when choosing dimensions.
     */
    maxCanvasSize?: Vector2i;

    /**
     * Opts into the responsive display mode: the logical height stays at `height` and the logical width follows the
     * canvas's parent element, at a whole-number pixel scale. See {@link ResponsiveDisplaySettings} for how the size
     * is picked.
     *
     * The canvas's parent must have a definite height (for example a fixed-height band, or `100dvh`); `init()`
     * measures it with the canvas left out and fails when that is `0`. Do not combine with
     * {@link HardwareSettings#displaySize}, {@link HardwareSettings#drawingBufferSize} or
     * {@link HardwareSettings#maxCanvasSize}: `init()` fails when `configure()` returns any of them alongside this
     * (even as `null`). The drawing buffer always matches the logical size, so display-tier post-process effects
     * cannot be added in this mode; `BT.effectAdd` reports an error for one.
     *
     * When the parent resizes, the engine waits for the size to settle, then rebuilds its render targets, overlay
     * layout and pointer mapping, and calls {@link IBTDemo#onDisplayResize}. Anything the game built from the old
     * size - positions, cameras, cached layouts - is the game's to update.
     *
     * @since 1.10.0
     */
    responsiveDisplay?: ResponsiveDisplaySettings;

    /**
     * Magnification filter applied between the pixel chain and the display
     * chain. `'nearest'` preserves crisp pixel edges (default); `'linear'`
     * gives a soft "old TV" feel.
     */
    outputUpscaleFilter?: OutputUpscaleFilter;

    /**
     * Target fixed-update rate: how often {@link IBTDemo#update} runs per second.
     *
     * Not the measured render rate shown as `Present FPS` on the overlay; `render()` follows
     * `requestAnimationFrame` and may differ (for example 60 Hz updates on a 120 Hz display).
     */
    targetFPS: number;

    /**
     * When true, the engine logs a `console.warn` whenever it detects that
     * the browser missed one or more vsync deadlines. Useful for spotting
     * stutters during development. Defaults to `false`.
     *
     * Detection runs in `GameLoop.detectFrameDrop()` and uses an
     * auto-calibrated baseline - the shortest `requestAnimationFrame` delta
     * observed in a rolling window of recent frames - rather than a fixed
     * `1.5 / targetFPS` threshold. A frame is reported as dropped when its
     * rAF delta exceeds 1.5x that baseline, which makes detection work on
     * any display refresh rate (60 / 120 / 144 Hz, etc.) and on browsers
     * such as Firefox where rAF often fires at the display rate rather than
     * at `targetFPS`.
     */
    isDetectingDroppedFrames?: boolean;

    /**
     * @deprecated Deprecated since 1.1.1 (2026-05-31). Use {@link isDetectingDroppedFrames} instead.
     */
    detectDroppedFrames?: boolean;

    /**
     * When `true`, the engine calls `preventDefault()` on canvas `wheel` events and
     * accumulates vertical delta into {@link BT.pointerScrollDelta}. Defaults to `false`
     * in {@link defaultConfig} so the host page can scroll while the pointer is over the
     * canvas. Opt in when the demo or game maps the mouse wheel.
     *
     * This flag also gates `canvas.style.touch-action`: it is `'none'` while capture is
     * active (or the overlay forces capture over the palette band) and `'pan-y'`
     * otherwise, so touch devices can tap-hold-scroll the host page past the canvas
     * when this flag is `false`.
     *
     * The overlay palette grid still captures wheel while the pointer is over its band,
     * even when this flag is `false`.
     *
     * @since 1.3.1
     * @changed 1.4.0 Also gates `canvas.style.touch-action` (`'none'` while capturing,
     *   `'pan-y'` otherwise) instead of the canvas unconditionally blocking touch scroll.
     */
    isCapturingPointerScroll?: boolean;

    /**
     * When `true`, the engine calls `preventDefault()` on canvas `keydown` for keys that
     * scroll the host page by default (arrow keys, Space, PageUp/PageDown, Home, End).
     * Defaults to `false` in {@link defaultConfig} so those keys still scroll the page
     * while the canvas is focused. Opt in when the demo or game maps those keys for
     * gameplay.
     *
     * @since 1.3.1
     */
    isCapturingKeyboardScroll?: boolean;

    /**
     * When `true`, the engine requests a screen wake lock after a successful `init()`
     * and re-acquires it automatically once the page returns to the foreground. Prevents
     * mobile browsers from dimming or locking the screen during active gameplay. Silently
     * no-ops on browsers that do not support the Wake Lock API. Defaults to `false` in
     * {@link defaultConfig}.
     *
     * @since 1.3.1
     */
    isWakeLockEnabled?: boolean;

    /**
     * When `true`, the engine asks the browser for an HDR canvas, so that palette slots with an intensity above `1`
     * (see {@link Palette#setIntensity}) can be shown brighter than white. Read once at startup; WebGPU only. A browser
     * that refuses the HDR canvas gets the standard one, and the game runs as usual. Read {@link BT.isHDRActive} to
     * know whether the engine boosts those slots right now. Defaults to `false` in {@link defaultConfig}.
     *
     * While this is on, the WebGPU canvas is opaque: the page behind it never shows through see-through palette slots,
     * even when the browser refuses HDR. An HDR canvas uses twice the memory of a standard one.
     *
     * @since 1.11.0
     */
    isHDREnabled?: boolean;

    /**
     * Preferred screen orientation. When `'landscape'` or `'portrait'`, the engine
     * attempts `screen.orientation.lock()` after a successful `init()`. Silently
     * no-ops on browsers that do not support locking (for example iOS Safari) or when
     * the platform rejects the request. Defaults to `'any'` in {@link defaultConfig}
     * (no lock attempt). Detection via {@link BT.screenOrientation} and
     * {@link IBTDemo#onOrientationChange} works regardless of this setting.
     *
     * @since 1.3.1
     */
    preferredOrientation?: PreferredOrientation;

    /**
     * Which built-in keyboard map the two keyboard players start with.
     *
     * | Layout | Player 0 D-pad | Player 1 D-pad |
     * | --- | --- | --- |
     * | `'versus'` (default) | W A S D | Arrow keys |
     * | `'single'` | W A S D and arrow keys | I J K L |
     *
     * Face and system buttons are the same in both layouts. Set `'single'` in a one-player
     * game so `BT.isDown(BT.BTN_LEFT)` answers to the left arrow as well as `A`. `'single'`
     * also turns on {@link HardwareSettings#isCapturingKeyboardScroll} (so the arrows stop
     * scrolling the host page) unless `configure()` sets that flag explicitly.
     *
     * Applied once, before the game's `init()` runs, so `BT.inputMap` calls in `init()`
     * still override single buttons; `BT.inputMapReset()` restores this layout's defaults.
     * Unknown values log a warning and fall back to `'versus'`. Defaults to `'versus'` in
     * {@link defaultConfig}.
     *
     * @since 1.8.0
     */
    keyboardLayout?: KeyboardLayout;

    /**
     * Whether the BLIT386 splash plays before the game starts.
     *
     * Leave unset for the default: shown in release builds, hidden in development
     * builds. Setting it explicitly wins over the `?splash` / `?nosplash` URL flags
     * and over {@link BT.isDevMode}.
     *
     * @since 1.5.0
     */
    isSplashEnabled?: boolean;

    /**
     * Dark endpoint of the splash's 16-step gray ramp.
     *
     * Defaults to black. The 16 steps are spaced evenly in encoded sRGB channel
     * values between this and {@link HardwareSettings#splashColorLight}, so
     * artwork lands on the nearest step to the value it was drawn as.
     *
     * @since 1.5.0
     */
    splashColorDark?: Color32;

    /**
     * Light endpoint of the splash's 16-step gray ramp.
     *
     * Defaults to white. See {@link HardwareSettings#splashColorDark}.
     *
     * @since 1.5.0
     */
    splashColorLight?: Color32;

    /**
     * Whether the dev-mode frame-capture shortcuts are active: F9 copies the current frame to
     * the OS clipboard as a PNG, and Shift+F9 downloads it as a timestamped PNG file. Both
     * capture at logical `BT.displaySize`, not `BT.outputSize`, unlike `BT.captureFrame()` /
     * `BT.downloadFrame()` - see the resolution model in `docs/api-core.md` for why. While
     * {@link BT.renderAt} holds the loop stopped, F9 copies the seeked frame and Shift+F9 does
     * nothing until {@link BT.resume}.
     *
     * Leave unset for the default: enabled in development builds, disabled in release, per
     * {@link BT.isDevMode}. Setting it explicitly wins over dev-mode detection - set `true` to
     * keep both shortcuts in a production build, or `false` to free up F9 and Shift+F9 (for
     * example if the game binds them to something else).
     *
     * @since 1.7.0
     */
    isFrameCaptureShortcutEnabled?: boolean;

    /**
     * Rendering backend to use. Defaults to `'webgpu'`.
     *
     * Set to `'software'` to opt into the Canvas 2D fallback backend.
     * You can also force software mode at runtime with `?backend=software`
     * in the page URL.
     */
    backend?: Backend;

    /**
     * Maximum number of simultaneous audio voices (concurrently playing sounds). Defaults to
     * `16` in {@link defaultConfig}. Valid range is `1`-`64`.
     *
     * @since 1.3.0
     */
    audioVoices?: number;

    /**
     * When `true` (default), the engine draws a screen-space overlay after
     * each demo `render()` call (FPS, target rate, resolution, backend, demo title).
     * The overlay body starts hidden unless {@link isOverlayVisibleAtStart} is
     * `true`. Users can show or hide the body with Backquote or a primary press in
     * the bottom-left 17x13 px corner when {@link isOverlayToggleEnabled} is
     * `true`. Set to `false` to disable the overlay subsystem and all toggle input
     * (for release builds that must not expose debug HUD).
     *
     * Leave unset and the valueless `?nooverlay` URL flag (since 1.10.0) switches the
     * overlay off for that page load, so a page embedding a game can hide it without
     * editing the game. Setting this explicitly wins over the URL flag, the same way
     * {@link isSplashEnabled} wins over `?nosplash`.
     */
    isOverlayEnabled?: boolean;

    /**
     * @deprecated Deprecated since 1.1.1 (2026-05-31). Use {@link isOverlayEnabled} instead.
     */
    overlayEnabled?: boolean;

    /**
     * When `true`, the overlay body (metrics bars, palette grid, custom rows) is
     * visible on the first frame. Defaults to `false` in {@link defaultConfig}; the
     * toggle hint may still draw when {@link isOverlayToggleHintVisible} is `true`.
     */
    isOverlayVisibleAtStart?: boolean;

    /**
     * @deprecated Deprecated since 1.1.1 (2026-05-31). Use {@link isOverlayVisibleAtStart} instead.
     */
    overlayVisibleAtStart?: boolean;

    /**
     * When `true` (default), the engine draws the toggle hint icon while the overlay
     * body is hidden. Set to `false` for expert/minimal demos that want no on-screen
     * overlay affordance until the body is shown.
     */
    isOverlayToggleHintVisible?: boolean;

    /**
     * @deprecated Deprecated since 1.1.1 (2026-05-31). Use {@link isOverlayToggleHintVisible} instead.
     */
    overlayToggleHintVisible?: boolean;

    /**
     * When `true` (default), Backquote and the bottom-left corner pointer press toggle
     * overlay body visibility. Set to `false` to lock body visibility at
     * {@link isOverlayVisibleAtStart}.
     */
    isOverlayToggleEnabled?: boolean;

    /**
     * @deprecated Deprecated since 1.1.1 (2026-05-31). Use {@link isOverlayToggleEnabled} instead.
     */
    overlayToggleEnabled?: boolean;

    /**
     * When `true`, the engine draws a 1 px outline of the bottom-left overlay toggle hit
     * region (`17x13` logical pixels). Defaults to `false` in {@link defaultConfig}; set to
     * `true` while tuning the hit zone. The outline uses the overlay text palette index and
     * draws whether the overlay body is shown or hidden.
     *
     * @since 1.3.1
     */
    isOverlayToggleHitDebugVisible?: boolean;

    /**
     * When `true`, the engine draws a live palette swatch grid in the overlay
     * footer stacked above the hint bar. Defaults to `false` in {@link defaultConfig};
     * set to `true` to opt in.
     */
    isOverlayPaletteEnabled?: boolean;

    /**
     * @deprecated Deprecated since 1.1.1 (2026-05-31). Use {@link isOverlayPaletteEnabled} instead.
     */
    overlayPaletteView?: boolean;

    /**
     * Maximum palette swatches per row in the overlay grid. When unset, the engine
     * picks the widest column count that fits {@link HardwareSettings#displaySize}.
     *
     * @changed 1.9.0 `BT.init()` resolves `false` unless this is a whole number of at least `1`.
     */
    overlayPaletteColumns?: number;

    /**
     * Maximum visible palette grid rows in the overlay footer viewport. When unset,
     * all rows are shown. When set, the bottom band height uses
     * this row count rather than the full palette row count; values are clamped to
     * at least `1` and at most the total row count.
     */
    overlayPaletteRowsVisible?: number;

    /**
     * Palette indices for the built-in overlay bars (top and bottom), row gaps,
     * and as defaults for custom {@link OverlayRow} entries that omit per-row colors.
     *
     * When omitted, the overlay uses palette index `1` for bars and gaps and `2` for text.
     *
     * @changed 1.9.0 `BT.init()` resolves `false` unless every field is a whole-number palette index from `0` to `255`.
     */
    overlayStyle?: OverlayStyle;

    /**
     * When `true`, the engine draws a scrolling update/render timing chart band between the
     * title row and the Present FPS row. Defaults to `false` in {@link defaultConfig}.
     *
     * Chart bars use raw per-frame CPU samples from BTAPI (not EMA-smoothed text row values).
     */
    isOverlayTimingChartEnabled?: boolean;

    /**
     * @deprecated Deprecated since 1.1.1 (2026-05-31). Use {@link isOverlayTimingChartEnabled} instead.
     */
    overlayTimingChart?: boolean;

    /**
     * Height in pixels of the timing chart band when {@link isOverlayTimingChartEnabled} is `true`.
     * Defaults to 22 pixels when omitted.
     *
     * @changed 1.9.0 `BT.init()` resolves `false` unless this is a whole number of at least `1`.
     */
    overlayTimingChartHeight?: number;

    /**
     * Optional palette indices for the timing chart band. Update/render bar colors default to
     * {@link OverlayStyle} bar/text indices; warning/error/event slots control semantic
     * chart tints and future tag markers.
     *
     * @changed 1.9.0 `BT.init()` resolves `false` unless every field is a whole-number palette index from `0` to `255`.
     */
    overlayTimingChartStyle?: OverlayTimingChartStyle;

    /**
     * Renderer diagnostic visualization on the timing chart when {@link isOverlayTimingChartEnabled} is enabled.
     *
     * - `'minimal'`: bottom-column marker and warning tint when GPU batch overflow occurred (default when chart enabled)
     * - `'rich'`: minimal plus vertex-pressure dots in the lower third of the chart band
     * - `false`: no diagnostic visualization on the chart
     */
    overlayTimingChartDiagnostics?: false | 'minimal' | 'rich';

    /**
     * When `true`, adds a 13 px row below the Frame/update/render timing text showing primitive/sprite
     * overflow counts and submitted vertex totals. Defaults to `false`.
     */
    isOverlayRendererDiagnosticsBarEnabled?: boolean;

    /**
     * @deprecated Deprecated since 1.1.1 (2026-05-31). Use {@link isOverlayRendererDiagnosticsBarEnabled} instead.
     */
    overlayRendererDiagnosticsBar?: boolean;

    /**
     * When `true`, the engine draws a per-bus level meter band (main/music/sfx bars plus a
     * voices used/total, steal, and drop text readout) in the overlay. Defaults to `false` in
     * {@link defaultConfig}. Enabling this also lazily creates the `AnalyserNode`s backing the
     * bus level readings (`AudioManager.enableBusMetering`) - no metering cost is paid
     * unless this flag is `true`.
     *
     * @since 1.3.0
     */
    isOverlayAudioMetersEnabled?: boolean;

    /**
     * Height in pixels of the audio meter band when {@link isOverlayAudioMetersEnabled} is `true`.
     * Defaults to 13 pixels when omitted.
     *
     * @since 1.3.0
     * @changed 1.9.0 `BT.init()` resolves `false` unless this is a whole number of at least `1`.
     */
    overlayAudioMeterHeight?: number;

    /**
     * Optional palette indices for the audio meter band. Level bar and track colors default to
     * {@link OverlayStyle} text/gap indices; warning/clip slots control semantic level tints.
     *
     * @since 1.3.0
     * @changed 1.9.0 `BT.init()` resolves `false` unless every field is a whole-number palette index from `0` to `255`.
     */
    overlayAudioMeterStyle?: OverlayAudioMeterStyle;
}

/**
 * Palette indices for overlay bar fills and system-font text.
 *
 * @since 1.1.0
 */
export interface OverlayStyle {
    /** Palette index for bar backgrounds (top, bottom, and custom rows unless overridden). */
    barPaletteIndex?: number;

    /** Palette index for overlay text (built-in labels and custom rows unless overridden). */
    textPaletteIndex?: number;

    /**
     * Palette index for 1 px row gaps between overlay bands and boundary separators
     * (below the top cluster, above the bottom hint bar). Defaults to
     * {@link OverlayStyle#barPaletteIndex} when omitted.
     */
    gapPaletteIndex?: number;
}

/**
 * Palette indices for the timing chart band.
 *
 * @since 1.1.0
 */
export interface OverlayTimingChartStyle {
    /** Update bar color; defaults to {@link OverlayStyle#barPaletteIndex} or overlay bar index. */
    updateBarPaletteIndex?: number;

    /** Render bar color; defaults to {@link OverlayStyle#textPaletteIndex} or overlay text index. */
    renderBarPaletteIndex?: number;

    /** Warning tint when a chart column is over budget or dropped one frame. */
    warningPaletteIndex?: number;

    /** Error tint when a chart column is severely over budget or dropped 2+ frames. */
    errorPaletteIndex?: number;

    /** Palette index for timing chart tag and tick text. */
    tagPaletteIndex?: number;

    /**
     * Faint horizontal grid lines behind chart dots. Defaults to
     * {@link OverlayStyle#gapPaletteIndex} or {@link OverlayStyle#barPaletteIndex} when omitted.
     */
    gridPaletteIndex?: number;

    /** Overflow marker tint for {@link HardwareSettings#overlayTimingChartDiagnostics} minimal/rich modes. Defaults to {@link warningPaletteIndex}. */
    overflowPaletteIndex?: number;
}

/**
 * Palette indices for the audio meter band.
 *
 * @since 1.3.0
 */
export interface OverlayAudioMeterStyle {
    /** Bus level bar color; defaults to {@link OverlayStyle#textPaletteIndex} or overlay text index. */
    levelBarPaletteIndex?: number;

    /**
     * Bar track (empty background) color. Defaults to {@link OverlayStyle#gapPaletteIndex} or
     * {@link OverlayStyle#barPaletteIndex} when omitted.
     */
    trackPaletteIndex?: number;

    /** Warning tint when a bus level crosses the warning threshold. */
    warningPaletteIndex?: number;

    /** Clip tint when a bus level crosses the clip threshold. */
    clipPaletteIndex?: number;
}

/**
 * One optional overlay row supplied by a demo (left label, optional right label).
 *
 * Rendered as a 13 px bar stacked above the footer (palette grid + hint bar when
 * {@link HardwareSettings#isOverlayPaletteEnabled} is `true`, or the hint bar alone) with 1 px gaps.
 * Reuse the same array instance from {@link IBTDemo#overlayRows} when possible to avoid
 * per-frame allocations.
 *
 * @since 1.1.0
 */
export interface OverlayRow {
    /** Left-aligned text (for example `Position: 120, 80`). */
    leftText: string;

    /** Optional right-aligned text in the same bar. */
    rightText?: string;

    /**
     * Bar fill palette index for this row only. Falls back to
     * {@link HardwareSettings#overlayStyle} then overlay defaults.
     */
    barPaletteIndex?: number;

    /**
     * Text palette index for this row only (left and right labels). Falls back to
     * {@link HardwareSettings#overlayStyle} then overlay defaults.
     */
    textPaletteIndex?: number;
}

/**
 * Envelope returned by {@link BT.testState}: the engine's tick and backend plus the game's own
 * {@link IBTDemo#testState} readout.
 *
 * @since 1.8.0
 */
export interface TestStateSnapshot {
    /** Current fixed-update tick, same as {@link BT.ticks}. */
    ticks: number;

    /** Backend that actually started, same as {@link BT.activeBackend}. */
    backend: Backend | null;

    /**
     * Deep copy of the game's {@link IBTDemo#testState} result, or `null` when the game has no
     * hook, the hook threw, or its result could not be serialized.
     */
    state: unknown;

    /**
     * Present only when {@link state} is `null` because the hook threw or its result could not
     * be serialized (a cycle or a `BigInt`); holds the error message.
     */
    error?: string;
}

/**
 * Demo contract implemented by BLIT386 applications.
 *
 * Engine lifecycle order:
 * 1. configure() - Optional; called first to set display size, output buffer, FPS, overlay
 * 2. init() - Called after renderer setup, load assets here
 * 3. update() - Fixed timestep via accumulator (may run 0..N times per frame)
 * 4. render() - Called once per requestAnimationFrame (browser refresh rate)
 * 5. (engine) overlay - When {@link HardwareSettings#isOverlayEnabled} is true, drawn after `render()` on top
 *
 * @since 0.1.0
 * @changed 1.3.1 Added optional {@link IBTDemo#onOrientationChange} hook.
 * @changed 1.4.0 Added optional {@link IBTDemo#onHotReload} hook.
 * @changed 1.7.0 Added optional {@link IBTDemo#onReducedMotionChange} hook.
 * @changed 1.8.0 Added optional {@link IBTDemo#testState} hook.
 * @changed 1.10.0 Added optional {@link IBTDemo#onDisplayResize} hook.
 */
export interface IBTDemo {
    /**
     * Optional hook to declare display size, optional output drawing-buffer size,
     * upscale filter, target fixed-update rate, rendering backend, and overlay.
     *
     * When omitted, the engine uses {@link defaultConfig} (`320x240` logical,
     * `640x480` drawing buffer, `60` FPS, overlay enabled).
     *
     * When present, you may return only the fields you want to change; the
     * engine merges them with {@link defaultConfig} via
     * {@link mergeHardwareSettings}. Omit `displaySize` to inherit the full
     * default resolution and output buffer. Include `displaySize` when you
     * want a custom logical size; optional fields you omit then stay unset
     * (for example no `drawingBufferSize` means a 1:1 drawing buffer).
     *
     * @returns Partial hardware configuration for this demo.
     */
    configure?(): Partial<HardwareSettings>;

    /**
     * Called once after the selected rendering backend has been initialized.
     * Load assets and prepare a demo state here.
     *
     * @returns Promise that resolves to true if successful, false to abort.
     */
    init(): Promise<boolean>;

    /**
     * Called zero or more times per frame at the fixed timestep declared by
     * `targetFPS`. The accumulator pattern ensures the target rate is met on
     * average, but a single frame may invoke this multiple times (catch-up) or
     * not at all. Update simulation, timers, and input-driven state here.
     *
     * This is a hot path. Minimize allocations, reuse objects, and prefer
     * in-place vector operations where possible.
     *
     * Avoid rendering work here; draw in `render()` instead.
     */
    update(): void;

    /**
     * Called once per `requestAnimationFrame` tick (browser refresh rate).
     * Issue all draw calls for the current frame here.
     *
     * When {@link HardwareSettings#isOverlayEnabled} is `true` (default), the engine
     * draws a screen-space overlay HUD after this method returns (present FPS, target FPS, draw calls,
     * frame/update()/render() timings, backend, demo title). Optional {@link overlayRows} adds stacked bars above
     * the footer.
     * Demos do not need to duplicate engine overlay text. Reserve about ~42 px at the top and space for the bottom palette
     * grid (or ~13 px when {@link HardwareSettings#isOverlayPaletteEnabled} is `false`) at the bottom (plus ~14 px per
     * custom overlay row) for overlay bars, or disable the overlay in `configure()` when using custom full-screen HUD
     * layouts.
     *
     * This is a hot path. Batch draws by texture to reduce GPU state changes
     * and reuse Color32/Vector2i instances instead of allocating per frame.
     *
     * Avoid mutating the simulation state here unless it is strictly visual.
     */
    render(): void;

    /**
     * Optional hook returning extra overlay rows for the current frame.
     *
     * Called once per render frame after `render()` when {@link HardwareSettings#isOverlayEnabled}
     * is `true` and the overlay body is visible (not hidden via Backquote or corner toggle). Rows stack
     * upward from just above the bottom hint bar (1 px gap between bars). Omit this hook or return
     * an empty array when no custom rows are needed.
     *
     * Hot path: reuse the same array and row objects when content is unchanged; avoid
     * allocating new strings or arrays every frame when values only change in place.
     *
     * Rows are not capped: they stack upward from the footer, and rows past the top of the screen are clipped.
     *
     * @returns Read-only list of overlay rows, or `undefined` for none.
     */
    overlayRows?(): readonly OverlayRow[] | undefined;

    /**
     * Optional hook returning a JSON readout of the game's state for automated play-testing.
     *
     * Never called by the engine loop. It is read on demand through {@link BT.testState}, which
     * wraps the result in a {@link TestStateSnapshot} envelope with the tick and backend - in dev
     * builds that is `window.BT.testState()`, so an agent driving a browser gets the same readout
     * from every game instead of a hand-written `window.__game`.
     *
     * Must return plain JSON: numbers, strings, booleans, `null`, arrays, and plain objects. The
     * engine deep-copies the result through `JSON.parse(JSON.stringify(...))`, so class instances
     * such as `Vector2i` arrive as `{ x, y }`, `undefined` fields and functions are dropped, and a
     * cycle or a `BigInt` makes the snapshot report an error instead of returning data.
     *
     * @since 1.8.0
     * @returns Plain-JSON game state (for example `{ score, lives, player: { x, y } }`).
     */
    testState?(): unknown;

    /**
     * Optional hook called when `screen.orientation` reports a type change.
     *
     * The engine installs a listener after a successful `init()` and removes it on
     * `stop()`. Use this to show a "please rotate" prompt or adapt layout; the
     * engine does not draw that UI itself. Read the current value any time via
     * {@link BT.screenOrientation}.
     *
     * @since 1.3.1
     * @param type - Current `screen.orientation.type` (for example
     *   `'landscape-primary'` or `'portrait-secondary'`).
     */
    onOrientationChange?(type: string): void;

    /**
     * Optional hook called when the `prefers-reduced-motion` preference changes.
     *
     * The engine installs a listener after a successful `init()` and removes it on
     * `stop()`. Use this to reduce animation fidelity, disable screen-shake, or swap
     * transitions for instant cuts; the engine does not change your own draw calls for you.
     * Read the current value any time via {@link BT.isReducedMotionPreferred}.
     *
     * @since 1.7.0
     * @param prefersReduced - `true` when reduced motion is now preferred.
     */
    onReducedMotionChange?(prefersReduced: boolean): void;

    /**
     * Optional hook called when the responsive display mode ({@link HardwareSettings#responsiveDisplay}) changes
     * the logical size, after the parent element's size has settled.
     *
     * It never fires at start: the size is final before `init()` runs, so read {@link BT.displaySize} there. It is
     * called at a frame boundary, before the next `update()` or `render()`, and {@link BT.displaySize} already
     * reads the new size. Recompute what the game built from the old size here - positions, cameras, cached
     * layouts. Never called for a game that does not set `responsiveDisplay`.
     *
     * @since 1.10.0
     * @param size - The new logical display size (a copy; the height never changes).
     */
    onDisplayResize?(size: Vector2i): void;

    /**
     * Optional hook called after a hot reload swaps in new code for this demo.
     *
     * Fires for both swap tiers: `'methods'` (the prototype was swapped in place; this
     * instance and its fields are untouched) and `'reinit'` (a fresh instance was
     * constructed and its `init()` re-run; `snapshot` carries the previous instance's own
     * enumerable fields so state can be restored). Never fires for a hardware-settings
     * change, which triggers a full page reload instead.
     *
     * No-op in production - `import.meta.hot` never exists outside a Vite dev server, so
     * this hook is only ever called during local development.
     *
     * @since 1.4.0
     * @param context - Which tier ran, the new generation number, and (for
     *   `'reinit'`) a field snapshot of the previous instance.
     */
    onHotReload?(context: HotReloadContext): void;
}
