/**
 * Unit tests for {@link DynamicRange}: the `(dynamic-range: high)` match, its changes, and platforms without it.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { stubDynamicRange } from '../__test__/dynamicRangeFixture';
import { DynamicRange } from './DynamicRange';

describe('DynamicRange', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it.each([true, false])('reads the initial match (%s)', (isHigh) => {
        const { matchMedia } = stubDynamicRange(isHigh);
        const dynamicRange = new DynamicRange();

        expect(dynamicRange.isHigh).toBe(false);

        dynamicRange.attach();

        expect(matchMedia).toHaveBeenCalledWith('(dynamic-range: high)');
        expect(dynamicRange.isHigh).toBe(isHigh);
    });

    it('follows change events both ways', () => {
        const screen = stubDynamicRange(false);
        const dynamicRange = new DynamicRange();

        dynamicRange.attach();
        screen.change(true);

        expect(dynamicRange.isHigh).toBe(true);

        screen.change(false);

        expect(dynamicRange.isHigh).toBe(false);
    });

    it('removes the listener on detach, which is safe to call twice', () => {
        const screen = stubDynamicRange(true);
        const dynamicRange = new DynamicRange();

        dynamicRange.attach();
        dynamicRange.detach();
        dynamicRange.detach();

        expect(screen.removeListener).toHaveBeenCalledOnce();
        expect(screen.removeListener.mock.calls).toEqual(screen.addListener.mock.calls);
        expect(dynamicRange.isHigh).toBe(false);

        screen.change(true);

        expect(dynamicRange.isHigh).toBe(false);
    });

    it('stays false without a warning when matchMedia is missing', () => {
        vi.stubGlobal('matchMedia', undefined);

        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const dynamicRange = new DynamicRange();

        expect(() => dynamicRange.attach()).not.toThrow();
        expect(dynamicRange.isHigh).toBe(false);
        expect(warn).not.toHaveBeenCalled();
    });

    it.each([
        [
            'throws',
            () => {
                throw new Error('matchMedia blocked');
            },
        ],
        ['returns null', () => null],
    ])('stays false and warns once when matchMedia %s', (_case, matchMedia) => {
        vi.stubGlobal('matchMedia', matchMedia);

        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const dynamicRange = new DynamicRange();

        expect(() => dynamicRange.attach()).not.toThrow();
        expect(dynamicRange.isHigh).toBe(false);
        expect(() => dynamicRange.detach()).not.toThrow();
        expect(warn).toHaveBeenCalledOnce();
    });
});
