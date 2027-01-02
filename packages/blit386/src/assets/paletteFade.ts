/**
 * Fade helpers shared by the palette effects: range snapshots, eased progress, and the
 * per-entry and per-range lerp that `FadeEffect` and `FadeRangeEffect` apply.
 */

import { clampUnit, type Color32 } from '../utils/Color32';
import type { EasingFunction } from '../utils/Easing';
import { applyEasing } from '../utils/Easing';
import type { Palette } from './Palette';

/** Saved state of one palette slot. */
export interface FadeEntry {
    /** Copy of the slot's authored color. */
    readonly color: Color32;

    /** HDR intensity of the slot. */
    readonly intensity: number;
}

/**
 * Snapshots a contiguous palette index range into a new array.
 *
 * @param source - Palette to read from.
 * @param start - First index (inclusive).
 * @param end - Last index (inclusive).
 * @returns Independent copies of each slot's color and intensity.
 */
export function snapshotPaletteRange(source: Palette, start: number, end: number): FadeEntry[] {
    return Array.from({ length: end - start + 1 }, (_, index) => ({
        color: source.get(start + index),
        intensity: source.getIntensity(start + index),
    }));
}

/**
 * Applies one fade step to a slot's intensity, landing on the exact target.
 *
 * @param palette - Active palette to modify.
 * @param index - Palette index to update.
 * @param from - Intensity at fade start.
 * @param to - Intensity at fade end.
 * @param progress - Progress of this slot, already clamped to [0, 1]: {@link Palette#setIntensity} throws on overshoot.
 */
export function fadeIntensity(palette: Palette, index: number, from: number, to: number, progress: number): void {
    palette.setIntensity(index, progress >= 1 ? to : from + (to - from) * progress);
}

/**
 * Computes normalized and eased fade progress for the current elapsed time.
 *
 * @param elapsed - Elapsed fade time in milliseconds.
 * @param durationMs - Total fade duration in milliseconds.
 * @param easing - Easing curve to apply.
 * @returns Normalized `t`, eased factor, and whether the fade is still running.
 */
export function computeFadeProgress(
    elapsed: number,
    durationMs: number,
    easing: EasingFunction,
): { t: number; easedT: number; isRunning: boolean } {
    const rawT = durationMs <= 0 ? 1 : elapsed / durationMs;
    const t = clampUnit(rawT);
    const easedT = applyEasing(t, easing);

    return { t, easedT, isRunning: t < 1 };
}

/**
 * Applies one fade step to a single palette entry.
 *
 * @param palette - Active palette to modify.
 * @param index - Palette index to update.
 * @param snap - Color and intensity at fade start.
 * @param tgt - Color and intensity at fade end.
 * @param t - Normalized progress in [0, 1].
 * @param easedT - Eased progress factor.
 */
export function applyFadeEntry(
    palette: Palette,
    index: number,
    snap: FadeEntry,
    tgt: FadeEntry,
    t: number,
    easedT: number,
): void {
    if (t >= 1) {
        palette.getRef(index).copyFrom(tgt.color);
    } else {
        palette.getRef(index).copyFrom(snap.color).lerpInPlace(tgt.color, easedT);
    }

    fadeIntensity(palette, index, snap.intensity, tgt.intensity, clampUnit(easedT));
}

/**
 * Applies one fade step to a contiguous sub-range of palette entries.
 *
 * Both `FadeEffect` and `FadeRangeEffect` use this helper.
 * Snapshot arrays use zero-based local indices; `offset` maps them to palette
 * indices: `snapshot[i - offset]` corresponds to palette entry `i`.
 *
 * @param palette - Active palette to modify.
 * @param snapshot - Starting slots indexed from `0`.
 * @param targets - Target slots indexed from `0`.
 * @param from - First palette index to update (inclusive).
 * @param to - Last palette index to update (inclusive).
 * @param offset - Value subtracted from a palette index to get the snapshot array index.
 * @param t - Normalized progress in [0, 1].
 * @param easedT - Eased progress factor.
 */
export function applyFadeToRange(
    palette: Palette,
    snapshot: FadeEntry[],
    targets: FadeEntry[],
    from: number,
    to: number,
    offset: number,
    t: number,
    easedT: number,
): void {
    for (let i = from; i <= to; i++) {
        const localIdx = i - offset;

        // eslint-disable-next-line security/detect-object-injection -- localIdx derived from loop bounds
        const snap = snapshot[localIdx];

        // eslint-disable-next-line security/detect-object-injection -- localIdx derived from loop bounds
        const tgt = targets[localIdx];

        if (!snap || !tgt) {
            continue;
        }

        applyFadeEntry(palette, i, snap, tgt, t, easedT);
    }
}
