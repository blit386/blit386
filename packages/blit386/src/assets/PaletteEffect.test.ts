import { describe, expect, it, vi } from 'vitest';

import { Color32, srgbToLinear } from '../utils/Color32';
import type { EasingFunction } from '../utils/Easing';
import { Palette } from './Palette';
import {
    CycleEffect,
    ExposureFadeEffect,
    FadeEffect,
    FadeRangeEffect,
    FlashEffect,
    PaletteEffectManager,
    paletteSwap,
} from './PaletteEffect';

/** Creates a 16-entry palette with distinct colors for testing. */
function makeTestPalette(): Palette {
    const p = new Palette(16);

    for (let i = 1; i < 16; i++) {
        p.set(i, new Color32(i * 16, i * 8, i * 4));
    }

    return p;
}

/** Palette slot indices 1..15 (slot 0 is reserved for transparency). */
const NON_TRANSPARENT_SLOTS = Array.from({ length: 15 }, (_, index) => index + 1);

/** Fills every non-transparent slot in `palette` with `color`. */
function fillNonTransparentSlots(palette: Palette, color: Color32): void {
    NON_TRANSPARENT_SLOTS.forEach((slot) => {
        palette.set(slot, color);
    });
}

/** Asserts every non-transparent slot in `palette` matches the given RGB. */
function expectNonTransparentSlotsRgb(palette: Palette, r: number, g: number, b: number): void {
    NON_TRANSPARENT_SLOTS.forEach((slot) => {
        expect(palette.getRef(slot).r).toBe(r);
        expect(palette.getRef(slot).g).toBe(g);
        expect(palette.getRef(slot).b).toBe(b);
    });
}

/** Creates a controllable time provider for deterministic tests. */
function makeTimeClock() {
    let now = 1000;

    return {
        provider: () => now,
        advance: (ms: number) => {
            now += ms;
        },
    };
}

describe('HDR palette fades', () => {
    it('snapshots both multipliers and fades identical colors without changing untouched slots', () => {
        const source = makeTestPalette();
        const target = new Palette(4);

        source.setIntensity(1, 6);
        source.setIntensity(5, 4);
        target.set(1, source.get(1));
        const fade = new FadeEffect(source, target, 1000);

        source.setIntensity(1, 2);
        target.setIntensity(1, 8);
        fade.update(source, 500);
        expect(source.getIntensity(1)).toBe(3.5);
        fade.update(source, 500);
        expect(source.getIntensity(1)).toBe(1);
        expect(source.getIntensity(5)).toBe(4);
    });

    it('uses the range offset and copies the exact endpoint on an instant fade', () => {
        const source = makeTestPalette();
        const target = source.clone();

        target.setIntensity(4, 6);
        target.setIntensity(5, 8);
        target.setIntensity(6, 9);
        new FadeRangeEffect(5, 5, source, target, 0).update(source, 0);

        expect(source.getIntensity(4)).toBe(1);
        expect(source.getIntensity(5)).toBe(8);
        expect(source.getIntensity(6)).toBe(1);
    });

    it('follows exposure timing for dark slots before reaching the target multiplier', () => {
        const source = new Palette(2);
        const target = source.clone();

        target.setIntensity(1, 5);
        const fade = new ExposureFadeEffect(source, target, 1000, { highlightLead: 0.5 });

        fade.update(source, 500);
        expect(source.getIntensity(1)).toBe(1);
        fade.update(source, 250);
        expect(source.getIntensity(1)).toBe(3);
        fade.update(source, 250);
        expect(source.getIntensity(1)).toBe(5);
    });
});

/** Easing curves that leave 0-1 in the middle of a fade. */
const OVERSHOOTING_EASINGS: EasingFunction[] = [
    'back-in',
    'back-out',
    'back-in-out',
    'elastic-in',
    'elastic-out',
    'elastic-in-out',
];

/** Reads the intensities of slots 1 to 3. */
function firstIntensities(palette: Palette): number[] {
    return [1, 2, 3].map((slot) => palette.getIntensity(slot));
}

describe('HDR palette effects', () => {
    it('swaps intensity with the color', () => {
        const palette = makeTestPalette();

        palette.setIntensity(1, 4);
        paletteSwap(palette, 1, 2);

        expect(palette.getIntensity(1)).toBe(1);
        expect(palette.getIntensity(2)).toBe(4);
    });

    it('cycles intensity forward with the color', () => {
        const palette = makeTestPalette();

        palette.setIntensity(1, 4);
        new CycleEffect(1, 3, 1).update(palette, 1000);

        expect(firstIntensities(palette)).toEqual([1, 1, 4]);
    });

    it('cycles intensity backward with the color', () => {
        const palette = makeTestPalette();

        palette.setIntensity(1, 4);
        new CycleEffect(1, 3, -1).update(palette, 1000);

        expect(firstIntensities(palette)).toEqual([1, 4, 1]);
    });

    it('flashes every slot at intensity 1 and restores the saved values', () => {
        const palette = makeTestPalette();
        const effect = new FlashEffect(Color32.white, 100);

        palette.setIntensity(1, 6);
        palette.setIntensity(15, 3);

        effect.update(palette, 0);
        NON_TRANSPARENT_SLOTS.forEach((slot) => {
            expect(palette.getIntensity(slot)).toBe(1);
        });

        effect.update(palette, 100);
        expect(palette.getIntensity(1)).toBe(6);
        expect(palette.getIntensity(2)).toBe(1);
        expect(palette.getIntensity(15)).toBe(3);
    });

    it.each(OVERSHOOTING_EASINGS)('keeps a full-range fade valid on every tick with %s', (easing) => {
        const source = makeTestPalette();
        const target = makeTestPalette();

        // One slot at each end of the range, fading to the other end.
        source.setIntensity(1, 100);
        target.setIntensity(2, 100);

        const fades = [
            new FadeEffect(source, target, 1000, easing),
            new FadeRangeEffect(1, 2, source, target, 1000, easing),
            new ExposureFadeEffect(source, target, 1000, { easing }),
        ];

        fades.forEach((fade) => {
            const palette = source.clone();

            // setIntensity throws outside 1-100, so finishing the loop is the check.
            while (fade.update(palette, 10)) {
                // Keep fading.
            }

            expect(palette.getIntensity(1)).toBe(1);
            expect(palette.getIntensity(2)).toBe(100);
        });
    });
});

describe('PaletteEffectManager', () => {
    it('starts with zero active effects', () => {
        const clock = makeTimeClock();
        const manager = new PaletteEffectManager(clock.provider);

        expect(manager.activeCount).toBe(0);
    });

    it('tracks added effects', () => {
        const clock = makeTimeClock();
        const manager = new PaletteEffectManager(clock.provider);
        const effect: { update: () => boolean } = { update: () => true };

        manager.add(effect);

        expect(manager.activeCount).toBe(1);
    });

    it('removes completed effects after update', () => {
        const clock = makeTimeClock();
        const manager = new PaletteEffectManager(clock.provider);
        let callCount = 0;

        manager.add({
            update: () => {
                callCount++;

                return callCount < 2; // Complete on second call.
            },
        });

        const palette = makeTestPalette();

        clock.advance(16);
        manager.update(palette);

        expect(manager.activeCount).toBe(1);

        clock.advance(16);
        manager.update(palette);

        expect(manager.activeCount).toBe(0);
    });

    it('clear removes all effects', () => {
        const clock = makeTimeClock();
        const manager = new PaletteEffectManager(clock.provider);

        manager.add({ update: () => true });
        manager.add({ update: () => true });

        expect(manager.activeCount).toBe(2);

        manager.clear();

        expect(manager.activeCount).toBe(0);
    });

    it('marks palette dirty when an active effect mutates the palette', () => {
        const clock = makeTimeClock();
        const manager = new PaletteEffectManager(clock.provider);
        const palette = makeTestPalette();

        manager.add({
            update: (p) => {
                p.markDirty();

                return true;
            },
        });
        palette.clearDirty();

        clock.advance(16);
        manager.update(palette);

        expect(palette.isDirty).toBe(true);
    });

    it('does not mark palette dirty when no effect mutates it this tick', () => {
        const clock = makeTimeClock();
        const manager = new PaletteEffectManager(clock.provider);
        const palette = makeTestPalette();

        // An effect that keeps running but never touches the palette (e.g. a slow
        // CycleEffect between step crossings) must not trigger an upload.
        manager.add({ update: () => true });
        palette.clearDirty();

        clock.advance(16);
        manager.update(palette);

        expect(palette.isDirty).toBe(false);
    });

    it('calls palette.markDirty() only on ticks where a CycleEffect crosses a step', () => {
        const clock = makeTimeClock();
        const manager = new PaletteEffectManager(clock.provider);
        const palette = makeTestPalette();
        const markDirtySpy = vi.spyOn(palette, 'markDirty');

        // 1 step/sec over a 15-entry range: a 16ms tick (~60 FPS) accumulates 0.016
        // steps, so most ticks must not cross a whole step.
        manager.add(new CycleEffect(1, 15, 1));

        for (let frame = 0; frame < 10; frame++) {
            clock.advance(16);
            manager.update(palette);
        }

        expect(markDirtySpy).not.toHaveBeenCalled();

        // Advance far enough to guarantee at least one step crossing.
        clock.advance(1000);
        manager.update(palette);

        expect(markDirtySpy).toHaveBeenCalledTimes(1);

        markDirtySpy.mockRestore();
    });

    it('reports delta 0 when updated in the same instant the effect was added', () => {
        const clock = makeTimeClock();
        const manager = new PaletteEffectManager(clock.provider);
        const palette = makeTestPalette();
        let receivedDelta = -1;

        manager.add({
            update: (_p, deltaMs) => {
                receivedDelta = deltaMs;

                return false;
            },
        });

        manager.update(palette);

        expect(receivedDelta).toBe(0);
    });

    it('first update reports the time since the effect was added', () => {
        const clock = makeTimeClock();
        const manager = new PaletteEffectManager(clock.provider);
        const palette = makeTestPalette();
        let receivedDelta = -1;

        manager.add({
            update: (_p, deltaMs) => {
                receivedDelta = deltaMs;

                return false;
            },
        });

        clock.advance(40);
        manager.update(palette);

        expect(receivedDelta).toBe(40);
    });

    it('clamps a clock that moved backwards to a zero delta', () => {
        const clock = makeTimeClock();
        const manager = new PaletteEffectManager(clock.provider);
        const palette = makeTestPalette();
        const deltas: number[] = [];

        manager.add({
            update: (_p, deltaMs) => {
                deltas.push(deltaMs);

                return true;
            },
        });

        clock.advance(-500);
        manager.update(palette);

        expect(deltas).toEqual([0]);
    });

    it('reports the first interval on a clock that starts at 0, like the engine tick clock at boot', () => {
        let now = 0;
        const manager = new PaletteEffectManager(() => now);
        const palette = makeTestPalette();
        const deltas: number[] = [];

        manager.add({
            update: (_p, deltaMs) => {
                deltas.push(deltaMs);

                return true;
            },
        });

        manager.update(palette);
        now = 1000 / 60;
        manager.update(palette);

        // The old `lastTime === 0` sentinel read the tick-0 timestamp as "no previous frame" and
        // swallowed this interval too.
        expect(deltas).toEqual([0, 1000 / 60]);
    });

    it('computes correct delta between frames', () => {
        const clock = makeTimeClock();
        const manager = new PaletteEffectManager(clock.provider);
        const palette = makeTestPalette();
        const deltas: number[] = [];

        manager.add({
            update: (_p, deltaMs) => {
                deltas.push(deltaMs);

                return deltas.length < 3;
            },
        });

        manager.update(palette); // First call: delta = 0.

        clock.advance(16);
        manager.update(palette); // delta = 16.

        clock.advance(33);
        manager.update(palette); // delta = 33.

        expect(deltas).toEqual([0, 16, 33]);
    });

    it('supports multiple simultaneous effects', () => {
        const clock = makeTimeClock();
        const manager = new PaletteEffectManager(clock.provider);
        const palette = makeTestPalette();
        let aRan = false;
        let bRan = false;

        manager.add({
            update: () => {
                aRan = true;

                return true;
            },
        });
        manager.add({
            update: () => {
                bRan = true;

                return true;
            },
        });

        clock.advance(16);
        manager.update(palette);

        expect(aRan).toBe(true);
        expect(bRan).toBe(true);
        expect(manager.activeCount).toBe(2);
    });
});

describe('CycleEffect', () => {
    it('rotates entries forward', () => {
        const palette = makeTestPalette();
        const original1 = palette.get(1);
        const original2 = palette.get(2);
        const original3 = palette.get(3);
        const effect = new CycleEffect(1, 3, 1); // 1 step/sec

        // Advance by 1 second -> 1 full step forward.
        effect.update(palette, 1000);

        // Forward rotation: [1,2,3] -> [2,3,1]
        expect(palette.getRef(1).isEqual(original2)).toBe(true);
        expect(palette.getRef(2).isEqual(original3)).toBe(true);
        expect(palette.getRef(3).isEqual(original1)).toBe(true);
    });

    it('rotates entries backward with negative speed', () => {
        const palette = makeTestPalette();
        const original1 = palette.get(1);
        const original2 = palette.get(2);
        const original3 = palette.get(3);
        const effect = new CycleEffect(1, 3, -1); // -1 step/sec

        effect.update(palette, 1000);

        // Backward rotation: [1,2,3] -> [3,1,2]
        expect(palette.getRef(1).isEqual(original3)).toBe(true);
        expect(palette.getRef(2).isEqual(original1)).toBe(true);
        expect(palette.getRef(3).isEqual(original2)).toBe(true);
    });

    it('uses fractional accumulator for sub-frame precision', () => {
        const palette = makeTestPalette();
        const original1 = palette.get(1);
        const effect = new CycleEffect(1, 3, 2); // 2 steps/sec

        // 400ms = 0.8 steps -> no rotation yet.
        effect.update(palette, 400);

        expect(palette.getRef(1).isEqual(original1)).toBe(true);

        // 200ms more = 1.2 steps total -> 1 rotation.
        effect.update(palette, 200);

        // Should have rotated once.
        expect(palette.getRef(1).isEqual(original1)).toBe(false);
    });

    it('handles multiple rotations in a single frame', () => {
        const palette = makeTestPalette();
        const original1 = palette.get(1);
        const original2 = palette.get(2);
        const original3 = palette.get(3);
        const effect = new CycleEffect(1, 3, 1);

        // 3 seconds = 3 full rotations of 3 entries -> back to original.
        effect.update(palette, 3000);

        expect(palette.getRef(1).isEqual(original1)).toBe(true);
        expect(palette.getRef(2).isEqual(original2)).toBe(true);
        expect(palette.getRef(3).isEqual(original3)).toBe(true);
    });

    it('runs indefinitely (always returns true)', () => {
        const palette = makeTestPalette();
        const effect = new CycleEffect(1, 3, 1);

        expect(effect.update(palette, 16)).toBe(true);
        expect(effect.update(palette, 16)).toBe(true);
        expect(effect.update(palette, 10000)).toBe(true);
    });

    it('does nothing with speed=0', () => {
        const palette = makeTestPalette();
        const original1 = palette.get(1);
        const effect = new CycleEffect(1, 3, 0);

        effect.update(palette, 1000);

        expect(palette.getRef(1).isEqual(original1)).toBe(true);
    });

    it('does nothing when start >= end', () => {
        const palette = makeTestPalette();
        const original5 = palette.get(5);
        const effect = new CycleEffect(5, 5, 10);

        effect.update(palette, 1000);

        expect(palette.getRef(5).isEqual(original5)).toBe(true);
    });

    it('does not mark the palette dirty on a tick that does not cross a step', () => {
        const palette = makeTestPalette();
        const effect = new CycleEffect(1, 3, 1); // 1 step/sec
        const markDirtySpy = vi.spyOn(palette, 'markDirty');

        // 400ms = 0.4 steps -> no rotation this tick.
        effect.update(palette, 400);

        expect(markDirtySpy).not.toHaveBeenCalled();

        markDirtySpy.mockRestore();
    });

    it('marks the palette dirty on a tick that crosses a step', () => {
        const palette = makeTestPalette();
        const effect = new CycleEffect(1, 3, 1); // 1 step/sec
        const markDirtySpy = vi.spyOn(palette, 'markDirty');

        // 1000ms = 1 full step -> rotation happens this tick.
        effect.update(palette, 1000);

        expect(markDirtySpy).toHaveBeenCalledTimes(1);

        markDirtySpy.mockRestore();
    });

    it('does not mark the palette dirty when speed is 0', () => {
        const palette = makeTestPalette();
        const effect = new CycleEffect(1, 3, 0);
        const markDirtySpy = vi.spyOn(palette, 'markDirty');

        effect.update(palette, 1000);

        expect(markDirtySpy).not.toHaveBeenCalled();

        markDirtySpy.mockRestore();
    });

    it('does at most one turn of work per tick for a huge speed, landing where steps % range length lands', () => {
        const palette = makeTestPalette();
        const expected = makeTestPalette();
        const getRefSpy = vi.spyOn(palette, 'getRef');

        // 1e9 steps over the 15-entry range 1-15 is 1e9 % 15 = 10 net steps.
        new CycleEffect(1, 15, 1e9).update(palette, 1000);
        new CycleEffect(1, 15, 10).update(expected, 1000);

        for (let i = 1; i < 16; i++) {
            expect(palette.getRef(i).isEqual(expected.getRef(i))).toBe(true);
        }
        expect(getRefSpy.mock.calls.length).toBeLessThan(15 * 17 * 2);
    });

    it('does not mark the palette dirty when a tick lands on whole turns of the range', () => {
        const palette = makeTestPalette();
        const effect = new CycleEffect(1, 3, 3);
        const markDirtySpy = vi.spyOn(palette, 'markDirty');

        effect.update(palette, 1000);

        expect(markDirtySpy).not.toHaveBeenCalled();
    });
});

describe('FadeEffect', () => {
    it('reaches exact target values at completion', () => {
        const source = makeTestPalette();
        const target = new Palette(16);

        fillNonTransparentSlots(target, new Color32(255, 0, 0));

        const effect = new FadeEffect(source, target, 1000);

        // Complete the fade.
        effect.update(source, 1000);

        expectNonTransparentSlotsRgb(source, 255, 0, 0);
    });

    it('auto-removes when complete (returns false)', () => {
        const source = makeTestPalette();
        const target = new Palette(16);

        for (let i = 1; i < 16; i++) {
            target.set(i, new Color32(255, 0, 0));
        }

        const effect = new FadeEffect(source, target, 1000);

        expect(effect.update(source, 500)).toBe(true);
        expect(effect.update(source, 500)).toBe(false);
    });

    it('interpolates intermediate values correctly', () => {
        const source = new Palette(16);

        source.set(1, new Color32(0, 0, 0));

        const target = new Palette(16);

        target.set(1, new Color32(200, 100, 50));

        const effect = new FadeEffect(source, target, 1000, 'linear');

        effect.update(source, 500); // t = 0.5

        // At halfway, values should be approximately half of target.
        expect(source.getRef(1).r).toBeCloseTo(100, 0);
        expect(source.getRef(1).g).toBeCloseTo(50, 0);
        expect(source.getRef(1).b).toBeCloseTo(25, 0);
    });

    it('applies easing function', () => {
        const source = new Palette(16);

        source.set(1, new Color32(0, 0, 0));

        const target = new Palette(16);

        target.set(1, new Color32(100, 0, 0));

        const effectEaseIn = new FadeEffect(source, target, 1000, 'ease-in');

        effectEaseIn.update(source, 500); // t = 0.5, ease-in = 0.25

        // ease-in at t=0.5 -> 0.25, so r ~= 25.
        expect(source.getRef(1).r).toBeCloseTo(25, 0);
    });

    it('completes immediately with zero duration', () => {
        const source = makeTestPalette();
        const target = new Palette(16);

        for (let i = 1; i < 16; i++) {
            target.set(i, new Color32(42, 42, 42));
        }

        const effect = new FadeEffect(source, target, 0);
        const result = effect.update(source, 0);

        expect(result).toBe(false);
        expect(source.getRef(1).r).toBe(42);
    });

    it('preserves index 0 as transparent', () => {
        const source = makeTestPalette();
        const target = new Palette(16);

        // Set non-zero entries to white (index 0 stays transparent by Palette rules).
        for (let i = 1; i < 16; i++) {
            target.set(i, new Color32(255, 255, 255));
        }

        const effect = new FadeEffect(source, target, 1000);

        effect.update(source, 1000);

        // Index 0 should remain transparent (unmodified by the fade loop starting at 1).
        expect(source.getRef(0).a).toBe(0);
    });

    it('marks the palette dirty on its terminal (completion) tick', () => {
        const source = makeTestPalette();
        const target = new Palette(16);

        fillNonTransparentSlots(target, new Color32(255, 0, 0));

        const effect = new FadeEffect(source, target, 1000);
        const markDirtySpy = vi.spyOn(source, 'markDirty');

        // This single call both lands on the target and completes the fade - the
        // final colors must still be flagged for upload.
        expect(effect.update(source, 1000)).toBe(false);
        expect(markDirtySpy).toHaveBeenCalledTimes(1);

        markDirtySpy.mockRestore();
    });
});

describe('FadeRangeEffect', () => {
    it('only affects specified range', () => {
        const source = makeTestPalette();
        const originalOutside = source.get(1);
        const target = new Palette(16);

        for (let i = 1; i < 16; i++) {
            target.set(i, new Color32(255, 0, 0));
        }

        const effect = new FadeRangeEffect(5, 10, source, target, 1000);

        effect.update(source, 1000);

        // Index 1 should be unchanged (outside range).
        expect(source.getRef(1).isEqual(originalOutside)).toBe(true);

        // Index 5 should be at target.
        expect(source.getRef(5).r).toBe(255);
        expect(source.getRef(5).g).toBe(0);

        // Index 10 should be at target.
        expect(source.getRef(10).r).toBe(255);
    });

    it('auto-removes when complete', () => {
        const source = makeTestPalette();
        const target = new Palette(16);

        for (let i = 1; i < 16; i++) {
            target.set(i, new Color32(255, 0, 0));
        }

        const effect = new FadeRangeEffect(5, 10, source, target, 500);

        expect(effect.update(source, 250)).toBe(true);
        expect(effect.update(source, 250)).toBe(false);
    });

    it('applies easing function', () => {
        const source = new Palette(16);

        source.set(5, new Color32(0, 0, 0));

        const target = new Palette(16);

        target.set(5, new Color32(100, 0, 0));

        const effect = new FadeRangeEffect(5, 5, source, target, 1000, 'ease-out');

        effect.update(source, 500); // t = 0.5, ease-out = 0.75

        expect(source.getRef(5).r).toBeCloseTo(75, 0);
    });
});

describe('FlashEffect', () => {
    it('sets all non-zero entries to flash color', () => {
        const palette = makeTestPalette();
        const flashColor = new Color32(255, 255, 0);
        const effect = new FlashEffect(flashColor, 200);

        effect.update(palette, 0); // First frame: snapshot + apply.

        for (let i = 1; i < 16; i++) {
            expect(palette.getRef(i).r).toBe(255);
            expect(palette.getRef(i).g).toBe(255);
            expect(palette.getRef(i).b).toBe(0);
        }
    });

    it('preserves index 0 as transparent', () => {
        const palette = makeTestPalette();
        const effect = new FlashEffect(new Color32(255, 255, 255), 200);

        effect.update(palette, 0);

        expect(palette.getRef(0).a).toBe(0);
    });

    it('restores palette after duration', () => {
        const palette = makeTestPalette();
        const originalColors = Array.from({ length: 16 }, (_, index) => palette.get(index));

        const effect = new FlashEffect(new Color32(255, 0, 0), 200);

        effect.update(palette, 0); // Snapshot + flash.
        effect.update(palette, 200); // Restore.

        NON_TRANSPARENT_SLOTS.forEach((slot) => {
            // eslint-disable-next-line security/detect-object-injection -- slot is a controlled palette index
            const original = originalColors[slot];

            if (original) {
                expect(palette.getRef(slot).isEqual(original)).toBe(true);
            }
        });
    });

    it('auto-removes after restore (returns false)', () => {
        const palette = makeTestPalette();
        const effect = new FlashEffect(new Color32(255, 0, 0), 100);

        expect(effect.update(palette, 0)).toBe(true); // Flash applied.
        expect(effect.update(palette, 50)).toBe(true); // Still flashing.
        expect(effect.update(palette, 50)).toBe(false); // Restored.
    });

    it('marks the palette dirty only on the apply and restore ticks, not while holding', () => {
        const palette = makeTestPalette();
        const effect = new FlashEffect(new Color32(255, 0, 0), 100);
        const markDirtySpy = vi.spyOn(palette, 'markDirty');

        effect.update(palette, 0); // Apply - mutates.
        expect(markDirtySpy).toHaveBeenCalledTimes(1);

        effect.update(palette, 50); // Holding - no change.
        expect(markDirtySpy).toHaveBeenCalledTimes(1);

        effect.update(palette, 50); // Restore - mutates, also completes.
        expect(markDirtySpy).toHaveBeenCalledTimes(2);

        markDirtySpy.mockRestore();
    });
});

describe('paletteSwap', () => {
    it('exchanges two palette entries', () => {
        const palette = makeTestPalette();
        const color3 = palette.get(3);
        const color7 = palette.get(7);

        paletteSwap(palette, 3, 7);

        expect(palette.getRef(3).isEqual(color7)).toBe(true);
        expect(palette.getRef(7).isEqual(color3)).toBe(true);
    });

    it('marks palette dirty', () => {
        const palette = makeTestPalette();

        palette.clearDirty();
        paletteSwap(palette, 1, 2);

        expect(palette.isDirty).toBe(true);
    });

    it('rejects slot 0 before writing anything', () => {
        const palette = makeTestPalette();
        const original = palette.get(5);

        expect(() => paletteSwap(palette, 5, 0)).toThrow(/slot 0/);
        expect(() => paletteSwap(palette, 0, 5)).toThrow(/slot 0/);
        expect(palette.getRef(5).isEqual(original)).toBe(true);
    });

    it('leaves slot A unchanged when slot B is out of range', () => {
        const palette = makeTestPalette();
        const original = palette.get(5);

        expect(() => paletteSwap(palette, 5, 999)).toThrow();
        expect(palette.getRef(5).isEqual(original)).toBe(true);
    });

    it('is a no-op when indices are the same', () => {
        const palette = makeTestPalette();
        const original = palette.get(5);

        palette.clearDirty();
        paletteSwap(palette, 5, 5);

        expect(palette.getRef(5).isEqual(original)).toBe(true);
        expect(palette.isDirty).toBe(false);
    });
});

/** Palette index used for the bright entry in exposure-ordering tests. */
const BRIGHT_SLOT = 1;

/** Palette index used for the dark entry in exposure-ordering tests. */
const DARK_SLOT = 2;

/** Bright test color - near the top of the range, so it has the most headroom to emulate. */
const BRIGHT_COLOR = new Color32(240, 240, 240);

/** Dark test color - low enough to sit deep in the sRGB toe. */
const DARK_COLOR = new Color32(40, 40, 40);

/**
 * Builds a two-entry palette holding the bright and dark exposure test colors.
 *
 * @returns Palette with {@link BRIGHT_SLOT} and {@link DARK_SLOT} populated.
 */
function makeExposurePalette(): Palette {
    const p = new Palette(16);

    p.set(BRIGHT_SLOT, BRIGHT_COLOR);
    p.set(DARK_SLOT, DARK_COLOR);

    return p;
}

/** Builds a 16-entry palette with every non-transparent slot black. */
function makeBlackPalette(): Palette {
    const p = new Palette(16);

    fillNonTransparentSlots(p, new Color32(0, 0, 0));

    return p;
}

/**
 * Fraction of the way an entry has traveled from black to `reference`, in linear light.
 *
 * Linear light is the space the exposure curve actually works in, so this is the
 * quantity the per-entry timing offset is supposed to reorder.
 *
 * @param current - Current palette entry.
 * @param reference - Fully lit color the entry is measured against.
 * @returns Fraction in range 0-1.
 */
function linearFraction(current: Color32, reference: Color32): number {
    const referenceLinear = srgbToLinear(reference.r / 255);

    return referenceLinear === 0 ? 0 : srgbToLinear(current.r / 255) / referenceLinear;
}

describe('ExposureFadeEffect', () => {
    it('lands exactly on the target at t = 1 for every entry', () => {
        [0, 0.25, 0.5, 0.9].forEach((highlightLead) => {
            const palette = makeTestPalette();
            const target = makeTestPalette();

            fillNonTransparentSlots(target, new Color32(200, 130, 60));

            const effect = new ExposureFadeEffect(palette, target, 1000, { highlightLead });

            effect.update(palette, 1000);

            expectNonTransparentSlotsRgb(palette, 200, 130, 60);
        });
    });

    it('lands exactly on the target without the completion snap', () => {
        // One frame short of the end: the curve itself must already be converging on
        // the target, not jumping to it from far away when the clock runs out.
        const palette = makeBlackPalette();
        const target = makeExposurePalette();

        const effect = new ExposureFadeEffect(palette, target, 1000, { highlightLead: 0.5 });

        effect.update(palette, 999);

        expect(palette.getRef(BRIGHT_SLOT).r).toBeGreaterThanOrEqual(239);
        expect(palette.getRef(DARK_SLOT).r).toBeGreaterThanOrEqual(39);
    });

    it('auto-removes when complete', () => {
        const palette = makeExposurePalette();
        const target = makeBlackPalette();

        const effect = new ExposureFadeEffect(palette, target, 1000);

        expect(effect.update(palette, 500)).toBe(true);
        expect(effect.update(palette, 500)).toBe(false);
    });

    it('brings a high-luminance entry past any fraction before a low-luminance one', () => {
        const palette = makeBlackPalette();
        const target = makeExposurePalette();

        const effect = new ExposureFadeEffect(palette, target, 1000, { highlightLead: 0.5 });

        // Step the fade and record where each entry sits at every sample.
        for (let step = 1; step <= 9; step++) {
            effect.update(palette, 100);

            const bright = linearFraction(palette.getRef(BRIGHT_SLOT), BRIGHT_COLOR);
            const dark = linearFraction(palette.getRef(DARK_SLOT), DARK_COLOR);

            expect(bright).toBeGreaterThan(dark);
        }
    });

    it('leaves a high-luminance entry trailing a low-luminance one on the way out', () => {
        const palette = makeExposurePalette();
        const target = makeBlackPalette();

        const effect = new ExposureFadeEffect(palette, target, 1000, { highlightLead: 0.5 });

        // Fading out, "trailing" means still holding more of its original light.
        for (let step = 1; step <= 9; step++) {
            effect.update(palette, 100);

            const bright = linearFraction(palette.getRef(BRIGHT_SLOT), BRIGHT_COLOR);
            const dark = linearFraction(palette.getRef(DARK_SLOT), DARK_COLOR);

            expect(bright).toBeGreaterThan(dark);
        }
    });

    it('holds the bright entry near its start while the dark entry has collapsed', () => {
        const palette = makeExposurePalette();
        const target = makeBlackPalette();

        const effect = new ExposureFadeEffect(palette, target, 1000, { highlightLead: 0.6 });

        effect.update(palette, 700);

        // Every entry still lands on black together at t = 1 - the shoulder is about
        // how much light each one is still carrying on the way there.
        expect(palette.getRef(BRIGHT_SLOT).r).toBeGreaterThan(BRIGHT_COLOR.r * 0.8);
        expect(palette.getRef(DARK_SLOT).r).toBeLessThan(DARK_COLOR.r * 0.6);
    });

    it('treats every entry on the same schedule when highlightLead is 0', () => {
        const palette = makeBlackPalette();
        const target = makeExposurePalette();

        const effect = new ExposureFadeEffect(palette, target, 1000, { highlightLead: 0 });

        effect.update(palette, 500);

        const bright = linearFraction(palette.getRef(BRIGHT_SLOT), BRIGHT_COLOR);
        const dark = linearFraction(palette.getRef(DARK_SLOT), DARK_COLOR);

        expect(bright).toBeCloseTo(dark, 1);
    });

    it('fades light rather than encoded values when highlightLead is 0', () => {
        const palette = makeBlackPalette();
        const target = new Palette(16);

        target.set(BRIGHT_SLOT, new Color32(255, 255, 255));

        const effect = new ExposureFadeEffect(palette, target, 1000, { highlightLead: 0 });

        effect.update(palette, 500);

        // Half the light encodes to ~188, not to the ~128 an encoded-space lerp gives.
        expect(palette.getRef(BRIGHT_SLOT).r).toBeGreaterThan(180);
        expect(palette.getRef(BRIGHT_SLOT).r).toBeLessThan(195);
    });

    it('stays finite and lands on target when highlightLead is driven to 1', () => {
        [1, 5, Number.POSITIVE_INFINITY].forEach((highlightLead) => {
            const palette = makeBlackPalette();
            const target = makeExposurePalette();

            const effect = new ExposureFadeEffect(palette, target, 1000, { highlightLead });

            effect.update(palette, 500);

            expect(Number.isFinite(palette.getRef(BRIGHT_SLOT).r)).toBe(true);
            expect(Number.isFinite(palette.getRef(DARK_SLOT).r)).toBe(true);

            effect.update(palette, 500);

            expect(palette.getRef(BRIGHT_SLOT).r).toBe(BRIGHT_COLOR.r);
            expect(palette.getRef(DARK_SLOT).r).toBe(DARK_COLOR.r);
        });
    });

    it('clamps a negative highlightLead to a uniform fade', () => {
        const palette = makeBlackPalette();
        const target = makeExposurePalette();

        const effect = new ExposureFadeEffect(palette, target, 1000, { highlightLead: -2 });

        effect.update(palette, 500);

        const bright = linearFraction(palette.getRef(BRIGHT_SLOT), BRIGHT_COLOR);
        const dark = linearFraction(palette.getRef(DARK_SLOT), DARK_COLOR);

        expect(bright).toBeCloseTo(dark, 1);
    });

    it('applies the easing curve to the global schedule', () => {
        const palette = makeBlackPalette();
        const target = makeExposurePalette();

        const linear = new ExposureFadeEffect(palette, target, 1000, { highlightLead: 0 });

        linear.update(palette, 500);

        const linearValue = palette.getRef(BRIGHT_SLOT).r;

        const eased = makeBlackPalette();
        const easedEffect = new ExposureFadeEffect(eased, target, 1000, { highlightLead: 0, easing: 'ease-in' });

        easedEffect.update(eased, 500);

        expect(eased.getRef(BRIGHT_SLOT).r).toBeLessThan(linearValue);
    });

    it('leaves entries beyond the target palette alone', () => {
        // Pinning the contract a side-by-side comparison depends on: a smaller target
        // palette scopes the fade to its own slots, so another effect can own the rest.
        const palette = makeTestPalette();
        const target = new Palette(4);

        target.set(1, new Color32(255, 0, 0));
        target.set(2, new Color32(255, 0, 0));
        target.set(3, new Color32(255, 0, 0));

        const untouched = palette.get(8);

        const effect = new ExposureFadeEffect(palette, target, 1000, { highlightLead: 0.5 });

        effect.update(palette, 1000);

        expect(palette.getRef(1).r).toBe(255);
        expect(palette.getRef(8).isEqual(untouched)).toBe(true);
    });

    it('leaves the transparent sentinel at index 0 alone', () => {
        const palette = makeBlackPalette();
        const target = makeExposurePalette();

        palette.set(0, new Color32(0, 0, 0, 0));

        const effect = new ExposureFadeEffect(palette, target, 1000);

        effect.update(palette, 1000);

        expect(palette.getRef(0).a).toBe(0);
    });

    it('completes on a clock stepped through the manager', () => {
        const clock = makeTimeClock();
        const manager = new PaletteEffectManager(clock.provider);
        const palette = makeBlackPalette();
        const target = makeExposurePalette();

        manager.add(new ExposureFadeEffect(palette, target, 1000, { highlightLead: 0.5 }));

        // First update seeds the clock with delta 0.
        manager.update(palette);

        clock.advance(500);
        manager.update(palette);

        expect(manager.activeCount).toBe(1);
        expect(palette.getRef(BRIGHT_SLOT).r).toBeLessThan(BRIGHT_COLOR.r);

        clock.advance(500);
        manager.update(palette);

        expect(manager.activeCount).toBe(0);
        expect(palette.getRef(BRIGHT_SLOT).r).toBe(BRIGHT_COLOR.r);
        expect(palette.getRef(DARK_SLOT).r).toBe(DARK_COLOR.r);
    });

    it('completes immediately for a zero duration', () => {
        const palette = makeBlackPalette();
        const target = makeExposurePalette();

        const effect = new ExposureFadeEffect(palette, target, 0, { highlightLead: 0.5 });

        expect(effect.update(palette, 0)).toBe(false);
        expect(palette.getRef(BRIGHT_SLOT).r).toBe(BRIGHT_COLOR.r);
    });
});

describe('ExposureFadeEffect highlightLead validation', () => {
    it('throws for a NaN highlightLead instead of using the default', () => {
        const palette = makeTestPalette();
        const target = makeTestPalette();

        expect(() => new ExposureFadeEffect(palette, target, 1000, { highlightLead: Number.NaN })).toThrow(
            /highlightLead/,
        );
    });
});
