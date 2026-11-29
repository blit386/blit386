/**
 * Tests for {@link Overlay#setLayout} (the responsive display mode): the new size reaches the top-right label and
 * the layout, and the toggle state survives.
 */

import { describe, expect, it } from 'vitest';

import { createMockRenderer, getBitmapTextCalls, mockFont } from '../__test__/overlayFixtures';
import { createOverlayLayout, overlayRightAlignedDividerLabelX } from './layout/layoutHelpers';
import { Overlay } from './Overlay';

describe('Overlay.setLayout', () => {
    it('draws the new size and keeps the overlay open', () => {
        const overlay = new Overlay(createOverlayLayout(320, 240, 14), 'Game', 'webgpu', {
            targetFPS: 60,
            isOverlayVisibleAtStart: true,
            isOverlayTimingChartEnabled: true,
        });

        overlay.setLayout(createOverlayLayout(200, 150, 14), 10);

        const renderer = createMockRenderer();

        overlay.updateAndRender(renderer, mockFont, null, null, 10);

        const calls = getBitmapTextCalls(renderer);
        const backendLabel = calls.find((call) => call.text === 'webgpu');

        expect(overlay.isBodyVisible).toBe(true);
        expect(calls.some((call) => call.text === '200x150')).toBe(true);
        expect(backendLabel?.pos.x).toBe(overlayRightAlignedDividerLabelX('webgpu|200x150', 200));
    });
});
