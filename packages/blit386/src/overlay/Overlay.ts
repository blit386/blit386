/**
 * Screen-space overlay HUD orchestrator.
 *
 * Delegates layout planning, bar drawing, toggle input, timing chart,
 * and palette grid to submodules under `overlay/`.
 */

import type { BitmapFont } from '../assets/BitmapFont';
import type { Palette } from '../assets/Palette';
import { MAX_PALETTE_SIZE } from '../assets/Palette';
import type { Backend, OverlayRow } from '../core/IBTDemo';
import {
    type OverlayTimingChartDiagnosticsMode,
    resolveOverlayTimingChartDiagnostics,
} from '../core/mergeHardwareSettings';
import type { KeyboardInput } from '../input/KeyboardInput';
import { POINTER_SLOT_COUNT, type PointerInput } from '../input/PointerInput';
import type { Rect2i } from '../utils/Rect2i';
import { AudioMeter } from './audio-meter/AudioMeter';
import { DEFAULT_AUDIO_METER_HEIGHT } from './audio-meter/constants';
import type { AudioMeterDrawStyle } from './audio-meter/style';
import { resolveAudioMeterStyle } from './audio-meter/style';
import { resolveOverlayChromeIndices } from './bandStyle';
import { OverlayBars } from './bars/Bars';
import {
    DEFAULT_IDX_BG,
    DEFAULT_IDX_TEXT,
    OVERLAY_FPS_FIELD_WIDTH,
    OVERLAY_MS_FIELD_WIDTH,
    OVERLAY_UPDATE_STEPS_FIELD_WIDTH,
} from './constants';
import { drawOutline } from './drawOutline';
import { Toggle } from './input/Toggle';
import { padOverlayField } from './labels';
import { buildOverlayLayoutPlan, createDefaultLayoutConfig, createOverlayLayoutPlanScratch } from './layout/layoutPlan';
import type { OverlayLayout, OverlayLayoutConfig, OverlayLayoutPlan } from './layout/types';
import type { OverlayRenderer } from './OverlayDrawTarget';
import { toggleIcon } from './OverlayToggleIcon';
import { PaletteInteraction } from './palette/PaletteInteraction';
import { computeGrid, DEFAULT_PALETTE_GRID, PaletteView } from './palette/PaletteView';
import { FpsSampler } from './sampling/FpsSampler';
import { TimingSampler } from './sampling/TimingSampler';
import { DEFAULT_TIMING_CHART_HEIGHT } from './timing-chart/constants';
import type { TimingChartDrawStyle } from './timing-chart/style';
import { resolveTimingChartStyle } from './timing-chart/style';
import { TimingChart } from './timing-chart/TimingChart';
import type { OverlayAudioSnapshot, OverlayRowText, OverlaySettings, OverlayTimingSnapshot } from './types';

/** Empty usage mask for overlay draws when palette tracking is inactive. */
const EMPTY_PALETTE_USAGE_MASK = new Uint8Array(0);

/** Sampled by a parked frame instead of the measured snapshot: nothing is measured while a seek holds the loop. */
const PARKED_TIMING: OverlayTimingSnapshot = Object.freeze({
    frameMs: 0,
    updateMs: 0,
    renderMs: 0,
    updateSteps: 0,
    drawCalls: 0,
    droppedFrames: 0,
    primitiveOverflowCount: 0,
    spriteOverflowCount: 0,
    primitiveSubmittedVertices: 0,
    spriteSubmittedVertices: 0,
});

/**
 * Sampled by a parked frame instead of the captured audio snapshot, for the same reason as {@link PARKED_TIMING};
 * only `totalVoices` is taken from the real snapshot.
 */
const PARKED_AUDIO: OverlayAudioSnapshot = Object.freeze({
    levels: Object.freeze({ main: 0, music: 0, sfx: 0 }),
    activeVoices: 0,
    totalVoices: 0,
    voiceStealCount: 0,
    voiceDropCount: 0,
    preUnlockDropCount: 0,
});

/**
 * Creates a timing chart instance and resets its ring buffer when enabled.
 *
 * @param layout - Cached display layout.
 * @param isEnabled - Whether the timing chart band is active.
 * @param targetFps - Configured fixed-update rate.
 * @param diagnosticsMode - Renderer diagnostic visualization mode.
 * @returns Configured {@link TimingChart} for the overlay.
 */
function createTimingChart(
    layout: OverlayLayout,
    isEnabled: boolean,
    targetFps: number,
    diagnosticsMode: OverlayTimingChartDiagnosticsMode,
): TimingChart {
    const chart = new TimingChart(isEnabled, targetFps, isEnabled ? diagnosticsMode : false);

    if (isEnabled) {
        chart.reset(layout.displayWidth, 0);
    }

    return chart;
}

/**
 * Screen-space overlay HUD rendered after demo content each frame.
 *
 * Internal to the engine; demos do not instantiate this class. Use
 * {@link HardwareSettings#isOverlayEnabled} and {@link BT.activeBackend} instead.
 */
export class Overlay {
    /** Display layout; replaced by {@link setLayout} when a responsive display resizes. */
    #layout: OverlayLayout;

    readonly #topLeftLabel: string;

    /** Backend started by BTAPI, kept for the `backend|WxH` label. */
    readonly #activeBackend: Backend;

    /** Composed `backend|WxH` label, re-composed by {@link setLayout}. */
    #topRightLabel: string;

    readonly #targetFps: number;

    readonly #fps: FpsSampler;

    readonly #timing: TimingSampler = new TimingSampler();

    readonly #toggle: Toggle;

    readonly #isToggleHintVisible: boolean;

    readonly #isToggleHitDebugVisible: boolean;

    readonly #bars: OverlayBars = new OverlayBars();

    readonly #timingChart: TimingChart;

    readonly #timingChartHeight: number;

    readonly #isOverlayRendererDiagnosticsBarEnabled: boolean;

    readonly #timingChartStyle: TimingChartDrawStyle;

    readonly #audioMeter: AudioMeter;

    readonly #audioMeterHeight: number;

    readonly #audioMeterStyle: AudioMeterDrawStyle;

    readonly #paletteView: PaletteView;

    readonly #paletteInteraction: PaletteInteraction;

    readonly #paletteColumns: number | undefined;

    readonly #paletteRowsVisible: number | undefined;

    readonly #layoutScratch = createOverlayLayoutPlanScratch();

    /** Reused bar style passed to {@link OverlayBars}; refreshed from the resolved indices each frame. */
    readonly #barStyle = { barIndex: DEFAULT_IDX_BG, textIndex: DEFAULT_IDX_TEXT };

    #idxBg = DEFAULT_IDX_BG;

    #idxText = DEFAULT_IDX_TEXT;

    /** Palette index for row gaps, dividers, and cluster separators. */
    #idxGap = DEFAULT_IDX_BG;

    /**
     * Cached per-frame layout config and plan, reused across `handleFrameInput` and
     * `updateAndRender` for the same frame, and across frames while the custom row count
     * and palette color count watermarks below stay unchanged.
     */
    #framePlanCache: { layoutConfig: OverlayLayoutConfig; plan: OverlayLayoutPlan } | undefined;

    /** Demo custom row count the cached frame plan was built for; `-1` forces the first build. */
    #framePlanCustomRowCount = -1;

    /** Palette color count the cached frame plan was built for; `-1` forces the first build. */
    #framePlanColorCount = -1;

    /** Rounded present-FPS watermark backing the cached top-metrics label below. */
    #cachedPresentFps = -1;

    /** Draw-call watermark backing the cached top-metrics label below. */
    #cachedDrawCalls = -1;

    /** Composed `Present … FPS|Target … FPS|Draw Calls …` label, re-formatted only on change. */
    #cachedTopMetricsLabel = '';

    /**
     * `toFixed(1)` frame-time watermark backing the cached top-timing label below. Comparing the
     * formatted string itself (rather than an independently-rounded number) guarantees this can
     * never disagree with what is actually drawn - a `Math.round(ms * 10)` watermark can round a
     * tie differently than `toFixed(1)`'s decimal rounding (for example `0.15`), which would
     * freeze the label on stale text for one frame.
     */
    #cachedFrameMsField = '';

    /**
     * `toFixed(1)` update-time watermark backing the cached top-timing label below; same
     * rationale as the frame-time one above.
     */
    #cachedUpdateMsField = '';

    /**
     * `toFixed(1)` render-time watermark backing the cached top-timing label below; same
     * rationale as the frame-time one above.
     */
    #cachedRenderMsField = '';

    /** Update-step-count watermark backing the cached top-timing label below. */
    #cachedUpdateSteps = -1;

    /** Composed `Frame …ms|update() …ms|render() …ms` label, re-formatted only on change. */
    #cachedTopTimingLabel = '';

    /**
     * Creates an overlay with fixed layout and text strings.
     *
     * @param layout - Cached display layout from `createOverlayLayout`.
     * @param topLeftLabel - Short title shown on the top-left.
     * @param activeBackend - Backend started by BTAPI (`webgpu` or `software`).
     * @param settings - Overlay fields of {@link HardwareSettings} plus `targetFPS`; unset fields take
     * the configure defaults.
     */
    constructor(layout: OverlayLayout, topLeftLabel: string, activeBackend: Backend, settings: OverlaySettings) {
        const targetFps = settings.targetFPS;
        const style = settings.overlayStyle;

        this.#layout = layout;
        this.#activeBackend = activeBackend;
        this.#topLeftLabel = topLeftLabel;
        this.#targetFps = targetFps;
        this.#fps = new FpsSampler(targetFps);

        const indices = resolveOverlayChromeIndices(style);

        this.#idxBg = indices.barIndex;
        this.#idxText = indices.textIndex;
        this.#idxGap = indices.gapIndex;
        this.#topRightLabel = `${activeBackend}|${layout.displayWidth}x${layout.displayHeight}`;
        this.#timingChartStyle = resolveTimingChartStyle(style, settings.overlayTimingChartStyle);
        this.#timingChartHeight = settings.overlayTimingChartHeight ?? DEFAULT_TIMING_CHART_HEIGHT;
        this.#timingChart = createTimingChart(
            layout,
            settings.isOverlayTimingChartEnabled === true,
            targetFps,
            resolveOverlayTimingChartDiagnostics(settings),
        );
        this.#isOverlayRendererDiagnosticsBarEnabled = settings.isOverlayRendererDiagnosticsBarEnabled === true;
        this.#audioMeterStyle = resolveAudioMeterStyle(style, settings.overlayAudioMeterStyle);
        this.#audioMeterHeight = settings.overlayAudioMeterHeight ?? DEFAULT_AUDIO_METER_HEIGHT;
        this.#audioMeter = new AudioMeter(settings.isOverlayAudioMetersEnabled === true);
        this.#paletteView = new PaletteView(settings.isOverlayPaletteEnabled === true);
        this.#paletteInteraction = new PaletteInteraction(targetFps);
        this.#paletteColumns = settings.overlayPaletteColumns;
        this.#paletteRowsVisible = settings.overlayPaletteRowsVisible;
        this.#toggle = new Toggle(settings.isOverlayVisibleAtStart === true, settings.isOverlayToggleEnabled !== false);
        this.#isToggleHintVisible = settings.isOverlayToggleHintVisible !== false;
        this.#isToggleHitDebugVisible = settings.isOverlayToggleHitDebugVisible === true;
    }

    /**
     * Whether the overlay body is currently drawn (runtime toggle).
     *
     * @returns `true` while metrics bars and palette grid are rendered.
     */
    get isBodyVisible(): boolean {
        return this.#toggle.isBodyVisible;
    }

    /**
     * Whether demo draw calls should populate the per-frame palette usage mask.
     *
     * True when the palette swatch grid is configured and the overlay body is visible.
     * `DrawCommands` gates per-frame palette usage tracking on this flag.
     *
     * @returns `true` when sprite/text palette usage scanning is needed.
     */
    get isTrackingPaletteUsage(): boolean {
        return this.#paletteView.isEnabled && this.#toggle.isBodyVisible;
    }

    /**
     * Swaps in the layout for a new display size (responsive display mode), keeping the toggle state and samples.
     * The timing chart restarts at the new width, since its history is one column per pixel.
     *
     * @param layout - Layout from `createOverlayLayout` for the new display size.
     * @param currentTick - Current fixed-update tick, for the restarted timing chart.
     */
    setLayout(layout: OverlayLayout, currentTick: number): void {
        this.#layout = layout;
        this.#topRightLabel = `${this.#activeBackend}|${layout.displayWidth}x${layout.displayHeight}`;

        if (this.#timingChart.isEnabled) {
            this.#timingChart.reset(layout.displayWidth, currentTick);
        }
    }

    /**
     * Records a timing-chart event tag at the current tick.
     *
     * No-op when the timing chart is disabled.
     *
     * @param label - Tag text; empty becomes `"Untitled"`.
     * @param currentTick - Current fixed-update tick (`BT.ticks`).
     */
    assignTag(label: string | undefined, currentTick: number): void {
        if (!this.#timingChart.isEnabled) {
            return;
        }

        this.#timingChart.assignTag(label, currentTick);
    }

    /**
     * Handles overlay frame input: palette swatch copy first, then body toggle.
     *
     * @param pointer - Pointer subsystem, or `null` when unavailable.
     * @param isTogglePressed - Whether the Backquote toggle key edge fired this frame. The caller must
     * sample this before the keyboard subsystem's end-of-tick edge reset runs; see {@link Toggle#handleInput}.
     * @param currentTick - Current fixed-update tick for copy-status expiry.
     * @param getCustomRows - Optional supplier for demo rows (layout plan for palette hits).
     * @param palette - Active demo palette for slot count, if any.
     */
    handleFrameInput(
        pointer: PointerInput | null,
        isTogglePressed: boolean,
        currentTick: number,
        getCustomRows?: () => readonly OverlayRow[] | undefined,
        palette?: Palette | null,
    ): void {
        let isPointerPressConsumed = false;
        let isScrollCaptureForced = false;

        if (this.#paletteView.isEnabled && this.#toggle.isBodyVisible) {
            const customRows = getCustomRows?.();
            const { layoutConfig, plan } = this.#getFramePlan(customRows?.length ?? 0, palette);
            const grid = layoutConfig.paletteGrid;
            const colorCount = palette?.size ?? MAX_PALETTE_SIZE;

            if (grid !== undefined && plan.paletteBand.height > 0) {
                this.#paletteInteraction.syncScrollBounds(grid);

                isScrollCaptureForced = this.#isPointerOverPaletteBand(pointer, plan.paletteBand);

                isPointerPressConsumed = this.#paletteInteraction.handlePress(
                    pointer,
                    currentTick,
                    plan,
                    grid,
                    colorCount,
                );

                isPointerPressConsumed =
                    this.#paletteInteraction.handleScroll(pointer, plan, grid, isPointerPressConsumed) ||
                    isPointerPressConsumed;
            }
        }

        pointer?.setIsScrollCaptureForced(isScrollCaptureForced);

        this.#toggle.handleInput(pointer, isTogglePressed, this.#layout.toggleRect, isPointerPressConsumed);
    }

    /**
     * Draws the overlay. Toggle input is handled earlier in the frame
     * (`FrameLoop.beginRenderFrame`) so palette usage tracking matches visibility.
     *
     * @param renderer - Active {@link OverlayRenderer} instance.
     * @param font - System bitmap font.
     * @param pointer - Pointer subsystem for palette swatch hover tooltips.
     * @param _keyboard - Reserved; toggle input is handled before render.
     * @param currentTick - Current fixed-update tick for copy-status expiry.
     * @param getCustomRows - Optional supplier for demo rows; not invoked while the overlay body is hidden.
     * @param timing - Optional timing snapshot from the previous rendered frame.
     * @param palette - Active demo palette for optional palette grid.
     * @param usedPaletteMask - Per-frame palette usage mask populated during demo render.
     * @param audioSnapshot - Optional audio snapshot (bus levels and voice counters) from the previous rendered frame.
     * @param isClockParked - `true` while `BT.renderAt` holds the loop stopped. Frames stepped or
     *   re-rendered back to back have no cadence to measure, so `timing` and `audioSnapshot` are ignored: the
     *   present FPS reads the target rate, every time, count and audio level reads 0 (the voice-pool size
     *   still shows) and the timing chart is empty. The seeked frame and every capture of it then draw the
     *   same overlay.
     */
    updateAndRender(
        renderer: OverlayRenderer,
        font: BitmapFont,
        pointer: PointerInput | null,
        _keyboard: KeyboardInput | null,
        currentTick: number,
        getCustomRows?: () => readonly OverlayRow[] | undefined,
        timing?: OverlayTimingSnapshot,
        palette?: Palette | null,
        usedPaletteMask: Uint8Array = EMPTY_PALETTE_USAGE_MASK,
        audioSnapshot?: OverlayAudioSnapshot,
        isClockParked = false,
    ): void {
        // A frame that draws no rows (body hidden, no rows) must not leave the last frame's rows readable.
        this.#bars.resetDrawnRows();

        if (isClockParked) {
            // A fixed snapshot, not the measured one: `timing` holds the previous frame's wall-clock
            // numbers and step count, which differ between the seeked frame and each re-render.
            this.#fps.reset();
            this.#timing.reset();
            this.#timing.sample(PARKED_TIMING);
            this.#timingChart.clear(currentTick);
        } else {
            // Chart history and present FPS keep advancing while hidden so re-show reflects demo-only timing.
            this.#sampleTiming(timing);
            this.#fps.sample();
        }

        // The audio snapshot is captured after the previous frame too, so a parked frame keeps only the
        // voice-pool size from it: that is configuration, not a measurement.
        this.#sampleAudio(
            isClockParked && audioSnapshot
                ? { ...PARKED_AUDIO, totalVoices: audioSnapshot.totalVoices }
                : audioSnapshot,
        );

        const isBodyVisible = this.#toggle.isBodyVisible;

        if (!isBodyVisible && !this.#isToggleHintVisible && !this.#isToggleHitDebugVisible) {
            return;
        }

        const customRows = isBodyVisible ? getCustomRows?.() : undefined;
        const { layoutConfig, plan } = this.#getFramePlan(customRows?.length ?? 0, palette);

        this.#withCamera(renderer, () => {
            this.#drawFrame(
                renderer,
                font,
                plan,
                layoutConfig,
                isBodyVisible,
                customRows,
                palette,
                usedPaletteMask,
                pointer,
                currentTick,
            );
        });
    }

    /**
     * The demo-row labels the last frame drew, with their display positions; empty when that frame drew none. Builds a
     * fresh array, so it is for the dev-build readout behind `window.__btOverlayRows`, not for per-frame use.
     *
     * @returns One entry per non-empty label.
     */
    drawnCustomRows(): OverlayRowText[] {
        return this.#bars.drawnRows();
    }

    /**
     * Reports whether any active pointer is inside the palette scroll band.
     *
     * Used to force wheel capture so the host page does not scroll while the
     * user wheels over the palette grid, even when the demo did not opt into
     * `HardwareSettings.isCapturingPointerScroll`.
     *
     * @param pointer - Pointer subsystem, or `null` when unavailable.
     * @param paletteBand - Palette band rect from the layout plan.
     * @returns `true` when an active pointer is inside the band.
     */
    #isPointerOverPaletteBand(pointer: PointerInput | null, paletteBand: Rect2i): boolean {
        if (!pointer || paletteBand.height <= 0) {
            return false;
        }

        for (let slot = 0; slot < POINTER_SLOT_COUNT; slot++) {
            if (pointer.isSlotInRect(slot, paletteBand)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Records timing samples when a snapshot is provided.
     *
     * @param timing - Optional timing snapshot from the previous rendered frame.
     */
    #sampleTiming(timing?: OverlayTimingSnapshot): void {
        if (!timing) {
            return;
        }

        this.#timing.sample(timing);
        this.#timingChart.sample(timing);
    }

    /**
     * Records an audio sample when a snapshot is provided.
     *
     * @param audioSnapshot - Optional audio snapshot from the previous rendered frame.
     */
    #sampleAudio(audioSnapshot?: OverlayAudioSnapshot): void {
        if (!audioSnapshot) {
            return;
        }

        this.#audioMeter.sample(audioSnapshot);
    }

    /**
     * Builds per-frame layout config including optional palette grid dimensions.
     *
     * @param customRowCount - Demo custom row count for this frame.
     * @param palette - Active demo palette, if any.
     * @returns Layout config for {@link buildOverlayLayoutPlan}.
     */
    #createLayoutConfig(customRowCount: number, palette: Palette | null | undefined): OverlayLayoutConfig {
        const isOverlayPaletteEnabled = this.#paletteView.isEnabled;
        const colorCount = palette?.size ?? MAX_PALETTE_SIZE;

        const paletteGrid = isOverlayPaletteEnabled
            ? computeGrid(
                  this.#layout.displayWidth,
                  undefined,
                  colorCount,
                  undefined,
                  this.#paletteColumns,
                  this.#paletteRowsVisible,
              )
            : undefined;

        return {
            ...createDefaultLayoutConfig(
                this.#layout.displayWidth,
                this.#layout.displayHeight,
                this.#layout.lineHeight,
                customRowCount,
            ),
            isOverlayPaletteEnabled,
            isOverlayTimingChartEnabled: this.#timingChart.isEnabled,
            timingChartHeight: this.#timingChartHeight,
            isOverlayRendererDiagnosticsBarEnabled: this.#isOverlayRendererDiagnosticsBarEnabled,
            isOverlayAudioMetersEnabled: this.#audioMeter.isEnabled,
            audioMeterHeight: this.#audioMeterHeight,
            ...(paletteGrid === undefined ? {} : { paletteGrid }),
        };
    }

    /**
     * Builds the per-frame layout plan shared by body and hint-only draws.
     *
     * @param customRowCount - Demo custom row count for this frame.
     * @param palette - Active demo palette, if any.
     * @returns Layout config and computed plan.
     */
    #buildFramePlan(
        customRowCount: number,
        palette: Palette | null | undefined,
    ): { layoutConfig: OverlayLayoutConfig; plan: OverlayLayoutPlan } {
        const layoutConfig = this.#createLayoutConfig(customRowCount, palette);

        const plan = buildOverlayLayoutPlan(
            layoutConfig,
            this.#layoutScratch,
            this.#topRightLabel,
            this.#layout.toggleRect,
        );

        return { layoutConfig, plan };
    }

    /**
     * Returns the per-frame layout plan, rebuilding only when the custom row count or palette
     * color count differ from the cached build. `handleFrameInput` and `updateAndRender` both
     * call this for the same frame with the same inputs, so at most one rebuild happens per
     * frame. Display size, palette columns/rows, and feature flags never change across
     * an `Overlay` instance's lifetime, so `customRowCount` and palette color count are the only
     * inputs that need watching.
     *
     * @param customRowCount - Demo custom row count for this frame.
     * @param palette - Active demo palette, if any.
     * @returns Cached or freshly built layout config and plan.
     */
    #getFramePlan(
        customRowCount: number,
        palette: Palette | null | undefined,
    ): { layoutConfig: OverlayLayoutConfig; plan: OverlayLayoutPlan } {
        const colorCount = palette?.size ?? MAX_PALETTE_SIZE;

        if (
            this.#framePlanCache !== undefined &&
            this.#framePlanCustomRowCount === customRowCount &&
            this.#framePlanColorCount === colorCount
        ) {
            return this.#framePlanCache;
        }

        const framePlan = this.#buildFramePlan(customRowCount, palette);

        this.#framePlanCustomRowCount = customRowCount;
        this.#framePlanColorCount = colorCount;
        this.#framePlanCache = framePlan;

        return framePlan;
    }

    /**
     * Resets camera for screen-space overlay drawing.
     *
     * @param renderer - Active renderer.
     * @param draw - Callback that issues overlay draws.
     */
    #withCamera(renderer: OverlayRenderer, draw: () => void): void {
        const savedCamera = renderer.getCameraOffset();

        renderer.resetCamera();

        try {
            draw();
        } finally {
            renderer.setCameraOffset(savedCamera);
        }
    }

    /**
     * Re-formats the top-metrics and top-timing labels only when the underlying sampled values
     * they display actually changed since the last call. The FPS sampler and timing sampler
     * smooth every rendered frame, so their raw floats rarely repeat exactly, but the displayed
     * digits they round to change far less often - comparing those watermarks skips the
     * `padStart`/template-literal allocations on every frame where nothing visible would change.
     *
     * The ms fields are watermarked by their own `toFixed(1)` output, not an independently
     * rounded number: `Math.round(ms * 10)` can disagree with `toFixed(1)`'s decimal rounding at
     * a tie (for example `0.15`), which would freeze the label on stale text for one frame.
     */
    #composeTopLabels(): void {
        const presentFps = this.#fps.measuredFps;
        const drawCalls = this.#timing.drawCalls;

        if (presentFps !== this.#cachedPresentFps || drawCalls !== this.#cachedDrawCalls) {
            this.#cachedPresentFps = presentFps;
            this.#cachedDrawCalls = drawCalls;

            const presentFpsField = padOverlayField(String(presentFps), OVERLAY_FPS_FIELD_WIDTH);

            this.#cachedTopMetricsLabel =
                `Present ${presentFpsField} FPS|Target ${this.#targetFps} FPS|` + `Draw Calls ${drawCalls}`;
        }

        const frameMsField = this.#timing.frameMs.toFixed(1);
        const updateMsField = this.#timing.updateMs.toFixed(1);
        const renderMsField = this.#timing.renderMs.toFixed(1);
        const updateSteps = this.#timing.updateSteps;

        if (
            frameMsField !== this.#cachedFrameMsField ||
            updateMsField !== this.#cachedUpdateMsField ||
            renderMsField !== this.#cachedRenderMsField ||
            updateSteps !== this.#cachedUpdateSteps
        ) {
            this.#cachedFrameMsField = frameMsField;
            this.#cachedUpdateMsField = updateMsField;
            this.#cachedRenderMsField = renderMsField;
            this.#cachedUpdateSteps = updateSteps;

            const frameMs = padOverlayField(frameMsField, OVERLAY_MS_FIELD_WIDTH);
            const updateMs = padOverlayField(updateMsField, OVERLAY_MS_FIELD_WIDTH);
            const renderMs = padOverlayField(renderMsField, OVERLAY_MS_FIELD_WIDTH);
            const updateStepSuffix = padOverlayField(
                updateSteps > 1 ? `x${updateSteps}` : '',
                OVERLAY_UPDATE_STEPS_FIELD_WIDTH,
            );

            this.#cachedTopTimingLabel =
                `Frame ${frameMs}ms|update() ${updateMs}ms${updateStepSuffix}|` + `render() ${renderMs}ms`;
        }
    }

    /**
     * Draws overlay content for one frame.
     *
     * Body panels and the footer hint bar draw only when the `isBodyVisible`
     * parameter is true. The toggle hint icon draws while the body is visible or
     * the hint is enabled; with the body visible it renders inverted (cutout)
     * against the hint bar, otherwise as a solid glyph.
     *
     * @param renderer - Active renderer.
     * @param font - System bitmap font.
     * @param plan - Computed layout plan for this frame.
     * @param layoutConfig - Layout config used to build the plan.
     * @param isBodyVisible - Whether metrics bars and palette grid should draw.
     * @param customRows - Optional demo rows, if any.
     * @param palette - Active demo palette.
     * @param usedPaletteMask - Per-frame palette usage mask from BTAPI.
     * @param pointer - Pointer subsystem for palette swatch hover, or `null` when unavailable.
     * @param currentTick - Current fixed-update tick for copy-status expiry.
     */
    #drawFrame(
        renderer: OverlayRenderer,
        font: BitmapFont,
        plan: OverlayLayoutPlan,
        layoutConfig: OverlayLayoutConfig,
        isBodyVisible: boolean,
        customRows: readonly OverlayRow[] | undefined,
        palette: Palette | null | undefined,
        usedPaletteMask: Uint8Array,
        pointer: PointerInput | null,
        currentTick: number,
    ): void {
        this.#barStyle.barIndex = this.#idxBg;
        this.#barStyle.textIndex = this.#idxText;

        const paletteGrid = layoutConfig.paletteGrid ?? DEFAULT_PALETTE_GRID;

        if (isBodyVisible) {
            this.#composeTopLabels();

            const rendererDiagnosticsLabel = this.#isOverlayRendererDiagnosticsBarEnabled
                ? this.#timing.formatRendererDiagnosticsLabel()
                : '';

            this.#bars.drawTopBars(renderer, plan, this.#idxBg);
            this.#timingChart.draw(renderer, plan.timingChart, this.#timingChartStyle, font, currentTick);
            this.#audioMeter.draw(renderer, plan.audioMeterBar, this.#audioMeterStyle, font);

            if (customRows !== undefined && customRows.length > 0) {
                this.#bars.drawCustomRowFills(renderer, plan, customRows, this.#barStyle);
            }

            this.#bars.drawPaletteBandFill(renderer, plan, this.#idxBg);

            this.#paletteView.draw(
                renderer,
                plan.paletteBand,
                palette ?? null,
                paletteGrid,
                usedPaletteMask,
                this.#idxText,
                this.#paletteInteraction.scrollRowOffset,
                this.#paletteInteraction.scrollbarTrackWidth,
                this.#idxText,
            );

            const colorCount = palette?.size ?? MAX_PALETTE_SIZE;

            this.#paletteInteraction.tickCopyStatus(currentTick);

            this.#paletteInteraction.updateHover(pointer, plan, paletteGrid, colorCount);

            this.#bars.drawRowGaps(renderer, plan, this.#idxGap);
            this.#bars.drawClusterSeparators(renderer, plan, this.#idxGap);
            this.#bars.drawHintBarFill(renderer, plan, this.#idxBg);

            if (customRows !== undefined && customRows.length > 0) {
                this.#bars.drawCustomRowLabels(renderer, font, plan, customRows, this.#barStyle);
            }

            this.#bars.drawTopLabels(
                renderer,
                font,
                plan,
                this.#barStyle,
                this.#idxGap,
                this.#topLeftLabel,
                this.#topRightLabel,
                this.#cachedTopMetricsLabel,
                this.#cachedTopTimingLabel,
                rendererDiagnosticsLabel,
            );
        }

        this.#drawToggleAffordance(renderer, plan, isBodyVisible);

        if (isBodyVisible) {
            this.#paletteInteraction.drawTooltipChrome(
                renderer,
                plan,
                paletteGrid,
                this.#layout.displayWidth,
                this.#layout.displayHeight,
                this.#idxBg,
                this.#idxText,
            );

            this.#paletteInteraction.drawTooltipLabel(
                renderer,
                font,
                plan,
                paletteGrid,
                this.#layout.displayWidth,
                this.#layout.displayHeight,
                this.#idxText,
            );
        }
    }

    /**
     * Draws the toggle hint icon and the optional hit-zone debug outline.
     *
     * @param renderer - Active renderer.
     * @param plan - Computed layout plan for this frame.
     * @param isBodyVisible - Whether the overlay body is visible this frame.
     */
    #drawToggleAffordance(renderer: OverlayRenderer, plan: OverlayLayoutPlan, isBodyVisible: boolean): void {
        if (isBodyVisible || this.#isToggleHintVisible) {
            toggleIcon(renderer, plan.hintBar.y, this.#idxText, isBodyVisible);
        }

        if (this.#isToggleHitDebugVisible) {
            drawOutline(renderer, this.#layout.toggleRect, this.#idxText);
        }
    }
}
