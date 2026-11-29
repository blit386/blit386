/**
 * Tests for how {@link mergeHardwareSettings} resolves `responsiveDisplay`: no default drawing buffer or CSS cap is
 * inherited, and `displaySize` starts as a `minWidth x height` placeholder.
 */

import { describe, expect, it } from 'vitest';

import { Vector2i } from '../utils/Vector2i';
import { mergeHardwareSettings } from './mergeHardwareSettings';

describe('mergeHardwareSettings with responsiveDisplay', () => {
    it('inherits no default drawingBufferSize or maxCanvasSize and sets a placeholder displaySize', () => {
        const merged = mergeHardwareSettings({ responsiveDisplay: { height: 150, minWidth: 200 } });

        expect(merged.drawingBufferSize).toBeUndefined();
        expect(merged.maxCanvasSize).toBeUndefined();
        expect(merged.displaySize).toEqual(new Vector2i(200, 150));
        expect(merged.isOverlayEnabled).toBe(true);
        expect(merged.targetFPS).toBe(60);
    });

    it('uses width 1 for the placeholder without minWidth, and copies the settings', () => {
        const responsiveDisplay = { height: 150 };
        const merged = mergeHardwareSettings({ responsiveDisplay });

        expect(merged.displaySize).toEqual(new Vector2i(1, 150));
        expect(merged.responsiveDisplay).toEqual(responsiveDisplay);
        expect(merged.responsiveDisplay).not.toBe(responsiveDisplay);
    });

    it('leaves fixed-size settings unchanged', () => {
        expect(mergeHardwareSettings({}).drawingBufferSize).toEqual(new Vector2i(640, 480));
        expect(mergeHardwareSettings({}).responsiveDisplay).toBeUndefined();
    });
});
