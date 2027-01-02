/**
 * Unit tests for {@link defaultConfig} exported from {@link IBTDemo}.
 *
 * Confirms the default display resolution, frame rate, and canvas sizing
 * (`defaultConfig()` includes `drawingBufferSize` by default), and verifies each
 * call to {@link defaultConfig} returns fresh objects so demos do not share
 * mutable settings state.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { Color32 } from '../utils/Color32';
import { validateDimensions } from '../utils/RenderLimits';
import { Vector2i } from '../utils/Vector2i';
import {
    defaultConfig,
    mergeHardwareSettings,
    needsOverlayRendererDiagnostics,
    resolveOverlayTimingChartDiagnostics,
} from './mergeHardwareSettings';

describe('defaultConfig', () => {
    it('should return 320x240 display size', () => {
        const settings = defaultConfig();

        expect(settings.displaySize.x).toBe(320);
        expect(settings.displaySize.y).toBe(240);
    });

    it('should return the 60 FPS target', () => {
        const settings = defaultConfig();

        expect(settings.targetFPS).toBe(60);
    });

    it('should include 640x480 drawingBufferSize by default', () => {
        const settings = defaultConfig();

        expect(settings.drawingBufferSize?.x).toBe(640);
        expect(settings.drawingBufferSize?.y).toBe(480);
    });

    it('should include 960x720 maxCanvasSize by default', () => {
        const settings = defaultConfig();

        expect(settings.maxCanvasSize?.x).toBe(960);
        expect(settings.maxCanvasSize?.y).toBe(720);
    });

    it("should default outputUpscaleFilter to 'nearest'", () => {
        const settings = defaultConfig();

        expect(settings.outputUpscaleFilter).toBe('nearest');
    });

    it("should default backend to 'webgpu'", () => {
        const settings = defaultConfig();

        expect(settings.backend).toBe('webgpu');
    });

    it('should default audioVoices to 16', () => {
        const settings = defaultConfig();

        expect(settings.audioVoices).toBe(16);
    });

    it('should enable overlay by default', () => {
        const settings = defaultConfig();

        expect(settings.isOverlayEnabled).toBe(true);
    });

    it('should disable overlay palette view by default', () => {
        const settings = defaultConfig();

        expect(settings.isOverlayPaletteEnabled).toBe(false);
    });

    it('should hide overlay body by default', () => {
        const settings = defaultConfig();

        expect(settings.isOverlayVisibleAtStart).toBe(false);
    });

    it('should show overlay toggle hint by default', () => {
        const settings = defaultConfig();

        expect(settings.isOverlayToggleHintVisible).toBe(true);
    });

    it('should enable overlay toggle input by default', () => {
        const settings = defaultConfig();

        expect(settings.isOverlayToggleEnabled).toBe(true);
    });

    it('should hide overlay toggle hit debug outline by default', () => {
        const settings = defaultConfig();

        expect(settings.isOverlayToggleHitDebugVisible).toBe(false);
    });

    it('should disable overlay timing chart by default', () => {
        const settings = defaultConfig();

        expect(settings.isOverlayTimingChartEnabled).toBe(false);
    });

    it('should disable overlay audio meters by default', () => {
        const settings = defaultConfig();

        expect(settings.isOverlayAudioMetersEnabled).toBe(false);
    });

    it('should disable wake lock by default', () => {
        const settings = defaultConfig();

        expect(settings.isWakeLockEnabled).toBe(false);
    });

    it('should disable hdr by default', () => {
        const settings = defaultConfig();

        expect(settings.isHDREnabled).toBe(false);
    });

    it('should prefer any orientation by default', () => {
        const settings = defaultConfig();

        expect(settings.preferredOrientation).toBe('any');
    });

    it('should return a fresh object on each call', () => {
        const a = defaultConfig();
        const b = defaultConfig();

        expect(a).not.toBe(b);
        expect(a.displaySize).not.toBe(b.displaySize);
        expect(a.drawingBufferSize).not.toBe(b.drawingBufferSize);
        expect(a.maxCanvasSize).not.toBe(b.maxCanvasSize);
    });
});

describe('mergeHardwareSettings', () => {
    it('returns defaultConfig when partial is undefined', () => {
        const settings = mergeHardwareSettings();

        expect(settings.displaySize.x).toBe(320);
        expect(settings.drawingBufferSize?.x).toBe(640);
        expect(settings.targetFPS).toBe(60);
        expect(settings.backend).toBe('webgpu');
    });

    it('merges targetFPS-only partials with full defaults', () => {
        const settings = mergeHardwareSettings({ targetFPS: 30 });

        expect(settings.displaySize.x).toBe(320);
        expect(settings.drawingBufferSize?.x).toBe(640);
        expect(settings.targetFPS).toBe(30);
        expect(settings.isOverlayPaletteEnabled).toBe(false);
    });

    it('keeps drawingBufferSize unset when displaySize is provided without output sizing', () => {
        const settings = mergeHardwareSettings({
            displaySize: defaultConfig().displaySize,
            targetFPS: 60,
        });

        expect(settings.displaySize.x).toBe(320);
        expect(settings.drawingBufferSize).toBeUndefined();
        expect(settings.targetFPS).toBe(60);
        expect(settings.backend).toBe('webgpu');
    });

    it('merges audioVoices-only partials with full defaults', () => {
        const settings = mergeHardwareSettings({ audioVoices: 32 });

        expect(settings.audioVoices).toBe(32);
        expect(settings.targetFPS).toBe(60);
    });

    it('keeps audioVoices unset when displaySize is provided without an explicit audioVoices', () => {
        const settings = mergeHardwareSettings({
            displaySize: new Vector2i(320, 240),
        });

        expect(settings.audioVoices).toBeUndefined();
    });

    it('applies an explicit audioVoices alongside displaySize', () => {
        const settings = mergeHardwareSettings({
            displaySize: new Vector2i(320, 240),
            audioVoices: 8,
        });

        expect(settings.audioVoices).toBe(8);
    });

    it('merges isWakeLockEnabled-only partials with full defaults', () => {
        const settings = mergeHardwareSettings({ isWakeLockEnabled: true });

        expect(settings.isWakeLockEnabled).toBe(true);
        expect(settings.targetFPS).toBe(60);
    });

    it('keeps isWakeLockEnabled unset when displaySize is provided without an explicit value', () => {
        const settings = mergeHardwareSettings({
            displaySize: new Vector2i(320, 240),
        });

        expect(settings.isWakeLockEnabled).toBeUndefined();
    });

    it('applies an explicit isWakeLockEnabled alongside displaySize', () => {
        const settings = mergeHardwareSettings({
            displaySize: new Vector2i(320, 240),
            isWakeLockEnabled: true,
        });

        expect(settings.isWakeLockEnabled).toBe(true);
    });

    it('merges isHDREnabled-only partials with full defaults', () => {
        const settings = mergeHardwareSettings({ isHDREnabled: true });

        expect(settings.isHDREnabled).toBe(true);
        expect(settings.targetFPS).toBe(60);
    });

    it('keeps isHDREnabled unset when displaySize is provided without an explicit value', () => {
        const settings = mergeHardwareSettings({
            displaySize: new Vector2i(320, 240),
        });

        expect(settings.isHDREnabled).toBeUndefined();
    });

    it('applies an explicit isHDREnabled alongside displaySize', () => {
        const settings = mergeHardwareSettings({
            displaySize: new Vector2i(320, 240),
            isHDREnabled: true,
        });

        expect(settings.isHDREnabled).toBe(true);
    });

    it('merges preferredOrientation-only partials with full defaults', () => {
        const settings = mergeHardwareSettings({ preferredOrientation: 'landscape' });

        expect(settings.preferredOrientation).toBe('landscape');
        expect(settings.targetFPS).toBe(60);
    });

    it('keeps preferredOrientation unset when displaySize is provided without an explicit value', () => {
        const settings = mergeHardwareSettings({
            displaySize: new Vector2i(320, 240),
        });

        expect(settings.preferredOrientation).toBeUndefined();
    });

    it('applies an explicit preferredOrientation alongside displaySize', () => {
        const settings = mergeHardwareSettings({
            displaySize: new Vector2i(320, 240),
            preferredOrientation: 'portrait',
        });

        expect(settings.preferredOrientation).toBe('portrait');
    });

    it('applies only provided fields when displaySize is set', () => {
        const settings = mergeHardwareSettings({
            displaySize: new Vector2i(320, 240),
            drawingBufferSize: new Vector2i(640, 480),
            backend: 'software',
        });

        expect(settings.drawingBufferSize?.x).toBe(640);
        expect(settings.backend).toBe('software');
        expect(settings.targetFPS).toBe(60);
        expect(settings.isOverlayEnabled).toBe(true);
        expect(settings.isOverlayPaletteEnabled).toBe(false);
    });

    it('honors isOverlayEnabled: false from configure()', () => {
        const settings = mergeHardwareSettings({ isOverlayEnabled: false });

        expect(settings.isOverlayEnabled).toBe(false);
    });

    it('merges overlayStyle from configure()', () => {
        const settings = mergeHardwareSettings({
            overlayStyle: { barPaletteIndex: 2, textPaletteIndex: 3, gapPaletteIndex: 4 },
        });

        expect(settings.overlayStyle?.barPaletteIndex).toBe(2);
        expect(settings.overlayStyle?.textPaletteIndex).toBe(3);
        expect(settings.overlayStyle?.gapPaletteIndex).toBe(4);
    });

    it('merges overlay visibility and toggle flags from configure()', () => {
        const settings = mergeHardwareSettings({
            isOverlayVisibleAtStart: true,
            isOverlayToggleHintVisible: false,
            isOverlayToggleEnabled: false,
        });

        expect(settings.isOverlayVisibleAtStart).toBe(true);
        expect(settings.isOverlayToggleHintVisible).toBe(false);
        expect(settings.isOverlayToggleEnabled).toBe(false);
    });

    it('merges isOverlayTimingChartEnabled flags from configure()', () => {
        const settings = mergeHardwareSettings({
            isOverlayTimingChartEnabled: true,
            overlayTimingChartStyle: {
                updateBarPaletteIndex: 20,
                renderBarPaletteIndex: 21,
                warningPaletteIndex: 22,
            },
        });

        expect(settings.isOverlayTimingChartEnabled).toBe(true);
        expect(settings.overlayTimingChartStyle?.updateBarPaletteIndex).toBe(20);
        expect(settings.overlayTimingChartStyle?.renderBarPaletteIndex).toBe(21);
        expect(settings.overlayTimingChartStyle?.warningPaletteIndex).toBe(22);
    });

    it('merges overlayTimingChartHeight from configure()', () => {
        const settings = mergeHardwareSettings({
            isOverlayTimingChartEnabled: true,
            overlayTimingChartHeight: 36,
        });

        expect(settings.overlayTimingChartHeight).toBe(36);
    });

    it('merges renderer diagnostics overlay flags from configure()', () => {
        const settings = mergeHardwareSettings({
            isOverlayTimingChartEnabled: true,
            overlayTimingChartDiagnostics: 'rich',
            isOverlayRendererDiagnosticsBarEnabled: true,
        });

        expect(settings.overlayTimingChartDiagnostics).toBe('rich');
        expect(settings.isOverlayRendererDiagnosticsBarEnabled).toBe(true);
    });

    it('resolveOverlayTimingChartDiagnostics defaults to minimal when chart enabled', () => {
        const settings = mergeHardwareSettings({ isOverlayTimingChartEnabled: true });

        expect(resolveOverlayTimingChartDiagnostics(settings)).toBe('minimal');
    });

    it('needsOverlayRendererDiagnostics is true for diagnostics bar alone', () => {
        const settings = mergeHardwareSettings({
            isOverlayTimingChartEnabled: false,
            isOverlayRendererDiagnosticsBarEnabled: true,
        });

        expect(needsOverlayRendererDiagnostics(settings)).toBe(true);
    });

    it('merges isOverlayToggleHitDebugVisible from configure()', () => {
        const settings = mergeHardwareSettings({ isOverlayToggleHitDebugVisible: true });

        expect(settings.isOverlayToggleHitDebugVisible).toBe(true);
    });

    it('applies isOverlayToggleHitDebugVisible alongside an explicit displaySize', () => {
        const settings = mergeHardwareSettings({
            displaySize: new Vector2i(320, 240),
            isOverlayToggleHitDebugVisible: true,
        });

        expect(settings.isOverlayToggleHitDebugVisible).toBe(true);
    });

    it('merges isOverlayAudioMetersEnabled flags and style from configure()', () => {
        const settings = mergeHardwareSettings({
            isOverlayAudioMetersEnabled: true,
            overlayAudioMeterHeight: 20,
            overlayAudioMeterStyle: {
                levelBarPaletteIndex: 20,
                trackPaletteIndex: 21,
                warningPaletteIndex: 22,
                clipPaletteIndex: 23,
            },
        });

        expect(settings.isOverlayAudioMetersEnabled).toBe(true);
        expect(settings.overlayAudioMeterHeight).toBe(20);
        expect(settings.overlayAudioMeterStyle?.levelBarPaletteIndex).toBe(20);
        expect(settings.overlayAudioMeterStyle?.trackPaletteIndex).toBe(21);
        expect(settings.overlayAudioMeterStyle?.warningPaletteIndex).toBe(22);
        expect(settings.overlayAudioMeterStyle?.clipPaletteIndex).toBe(23);
    });

    it('keeps isOverlayAudioMetersEnabled unset when omitted, defaulting via defaultConfig', () => {
        const settings = mergeHardwareSettings({ targetFPS: 30 });

        expect(settings.isOverlayAudioMetersEnabled).toBe(false);
    });

    it('applies audio meter fields alongside an explicit displaySize', () => {
        const settings = mergeHardwareSettings({
            displaySize: new Vector2i(320, 240),
            isOverlayAudioMetersEnabled: true,
            overlayAudioMeterHeight: 18,
        });

        expect(settings.isOverlayAudioMetersEnabled).toBe(true);
        expect(settings.overlayAudioMeterHeight).toBe(18);
    });

    it('keeps overlayAudioMeterHeight unset when displaySize is provided without an explicit height', () => {
        const settings = mergeHardwareSettings({
            displaySize: new Vector2i(320, 240),
        });

        expect(settings.overlayAudioMeterHeight).toBeUndefined();
    });

    it('surfaces null displaySize via dimension validation instead of returning null', () => {
        const settings = mergeHardwareSettings({
            displaySize: null as unknown as Vector2i,
        });

        expect(settings.displaySize).toEqual(new Vector2i(0, 0));
        expect(validateDimensions(settings)).not.toBeNull();
    });

    it('surfaces null optional vectors via dimension validation in the explicit profile path', () => {
        const settings = mergeHardwareSettings({
            displaySize: new Vector2i(320, 240),
            drawingBufferSize: null as unknown as Vector2i,
        });

        expect(settings.drawingBufferSize).toEqual(new Vector2i(0, 0));
        expect(validateDimensions(settings)).not.toBeNull();
    });

    it('surfaces null maxCanvasSize via dimension validation in the explicit profile path', () => {
        const settings = mergeHardwareSettings({
            displaySize: new Vector2i(320, 240),
            maxCanvasSize: null as unknown as Vector2i,
        });

        expect(settings.maxCanvasSize).toEqual(new Vector2i(0, 0));
        expect(validateDimensions(settings)).not.toBeNull();
    });
});

describe('splash hardware settings', () => {
    it('leaves isSplashEnabled unset when the demo does not configure it', () => {
        const merged = mergeHardwareSettings({ targetFPS: 60 });

        expect(merged.isSplashEnabled).toBeUndefined();
    });

    it('carries an explicit isSplashEnabled: false through the merge', () => {
        const merged = mergeHardwareSettings({ isSplashEnabled: false });

        expect(merged.isSplashEnabled).toBe(false);
    });

    it('carries an explicit isSplashEnabled: true through the merge', () => {
        const merged = mergeHardwareSettings({ isSplashEnabled: true });

        expect(merged.isSplashEnabled).toBe(true);
    });

    it('clones the ramp endpoint colors so callers cannot mutate merged settings', () => {
        const dark = new Color32(10, 10, 10);
        const light = new Color32(240, 240, 240);
        const merged = mergeHardwareSettings({ splashColorDark: dark, splashColorLight: light });

        dark.r = 99;
        light.r = 99;

        expect(merged.splashColorDark?.r).toBe(10);
        expect(merged.splashColorLight?.r).toBe(240);
    });
});

describe('keyboardLayout', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('defaults to versus', () => {
        expect(defaultConfig().keyboardLayout).toBe('versus');
        expect(mergeHardwareSettings({ targetFPS: 30 }).keyboardLayout).toBe('versus');
    });

    it('stays unset when displaySize is provided without an explicit value', () => {
        expect(mergeHardwareSettings({ displaySize: new Vector2i(320, 240) }).keyboardLayout).toBeUndefined();
    });

    it('keeps an explicit layout on both merge paths', () => {
        expect(mergeHardwareSettings({ keyboardLayout: 'single' }).keyboardLayout).toBe('single');
        expect(
            mergeHardwareSettings({ displaySize: new Vector2i(320, 240), keyboardLayout: 'single' }).keyboardLayout,
        ).toBe('single');
    });

    it('warns and falls back to versus for an unknown layout', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

        const settings = mergeHardwareSettings({ keyboardLayout: 'solo' as never });

        expect(settings.keyboardLayout).toBe('versus');
        expect(settings.isCapturingKeyboardScroll).toBe(false);
        expect(warn).toHaveBeenCalledExactlyOnceWith(
            expect.stringContaining("keyboardLayout must be 'versus' or 'single'"),
        );
    });

    it('resolves an unknown layout to versus when displaySize is provided', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);

        const settings = mergeHardwareSettings({
            displaySize: new Vector2i(320, 240),
            keyboardLayout: 'solo' as never,
        });

        expect(settings.keyboardLayout).toBe('versus');
    });

    it('falls back only the layout when the value cannot be serialized', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

        const settings = mergeHardwareSettings({ targetFPS: 30, keyboardLayout: 1n as never });

        expect(settings.keyboardLayout).toBe('versus');
        expect(settings.targetFPS).toBe(30);
        expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('(got <bigint>)'));
    });

    it('turns on keyboard scroll capture for single when the flag is omitted', () => {
        expect(mergeHardwareSettings({ keyboardLayout: 'single' }).isCapturingKeyboardScroll).toBe(true);
        expect(
            mergeHardwareSettings({ displaySize: new Vector2i(320, 240), keyboardLayout: 'single' })
                .isCapturingKeyboardScroll,
        ).toBe(true);
    });

    it('keeps an explicit isCapturingKeyboardScroll: false under single', () => {
        const settings = mergeHardwareSettings({ keyboardLayout: 'single', isCapturingKeyboardScroll: false });

        expect(settings.isCapturingKeyboardScroll).toBe(false);
    });

    it('leaves keyboard scroll capture off for versus', () => {
        expect(mergeHardwareSettings({ keyboardLayout: 'versus' }).isCapturingKeyboardScroll).toBe(false);
    });
});
