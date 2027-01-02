/**
 * Palette, palette effect, and HUD preset messages.
 */

/**
 * The "no active palette" error message, used whenever a palette must be set
 * before an operation can proceed.
 */
export const NO_ACTIVE_PALETTE_MESSAGE =
    'No palette set yet. Call BT.paletteSet(somePalette) before drawing or running palette effects.';

/**
 * Returns the error message for a palette index that is negative or not a
 * whole number.
 *
 * @param index - The invalid index value that was supplied.
 * @returns User-facing error string.
 */
export function paletteIndexNegativeError(index: number): string {
    return `The color number must be a whole number that's 0 or higher (got ${index}).`;
}

/**
 * Returns the error message for a palette index that exceeds the palette size.
 *
 * @param index - The out-of-range index that was supplied.
 * @param size - The number of colors in the active palette.
 * @returns User-facing error string.
 */
export function paletteIndexOutOfRangeError(index: number, size: number): string {
    return `The color number ${index} is too big for this palette. The palette has ${size} colors, so use a number from 0 to ${size - 1}.`;
}

/**
 * Returns the error message for a palette intensity outside the allowed range.
 *
 * @param intensity - The invalid intensity that was supplied.
 * @returns User-facing error string.
 */
export function paletteIntensityError(intensity: number): string {
    // The "1" and "100" below are Palette.ts's MIN_INTENSITY and MAX_INTENSITY, re-typed rather than imported:
    // Palette.ts already imports from this file, so importing back would create a cycle.
    return `The intensity must be a number from 1 to 100 (got ${intensity}). To make a color darker, change the color.`;
}

/**
 * Error message when slot 0 gets an intensity above 1.
 */
export const PALETTE_INTENSITY_SLOT_ZERO_MESSAGE =
    "Color number 0 is always transparent, so it can't glow. Use slot 1 or higher.";

/**
 * Error message when the `intensities` list in palette JSON is not a list with one number per color.
 */
export const PALETTE_JSON_INTENSITIES_MESSAGE =
    "The 'intensities' list in this palette file needs exactly one number per color. Fix the list, or remove it.";

/**
 * Error message when a palette effect or swap touches slot 0.
 */
export const PALETTE_EFFECT_SLOT_ZERO_MESSAGE =
    "Palette effects can't use color number 0, because slot 0 is always transparent. Start your range at 1.";

/**
 * Returns the error message when a palette effect range ends past the palette.
 *
 * @param end - The out-of-range end index that was supplied.
 * @param size - The number of colors in the active palette.
 * @returns User-facing error string.
 */
export function paletteEffectEndOutOfRangeError(end: number, size: number): string {
    return `The color number ${end} is too big for this palette. The palette has ${size} colors, so end your range at ${size - 1} or lower.`;
}

/**
 * Returns the error message when a palette fade range starts after it ends.
 *
 * @param start - The start index that was supplied.
 * @param end - The end index that was supplied.
 * @returns User-facing error string.
 */
export function paletteEffectRangeOrderError(start: number, end: number): string {
    return `The range start (${start}) must be a whole number that isn't greater than the range end (${end}).`;
}

/**
 * Returns the error message when `BT.paletteFlash()` gets something other than a `Color32`.
 *
 * @param color - The value passed as the flash color.
 * @returns User-facing error string.
 */
export function paletteFlashColorError(color: unknown): string {
    return `BT.paletteFlash() needs a Color32 for the flash color, like Color32.white (got ${String(color)}).`;
}

/**
 * Returns the error message when `BT.paletteFadeExposure()` gets a `highlightLead` that is not a number.
 *
 * @param highlightLead - The invalid value that was supplied.
 * @returns User-facing error string.
 */
export function paletteExposureHighlightLeadError(highlightLead: number): string {
    return (
        `BT.paletteFadeExposure() needs highlightLead to be a number from 0 to 1 (got ${highlightLead}). ` +
        'Leave it out for the default, or pass a value like 0.5.'
    );
}

/**
 * Returns the error message when `applyHUD` is called with `startSlot` less than 1.
 *
 * @param startSlot - The invalid start slot value that was supplied.
 * @returns User-facing error string.
 */
export function hudStartSlotError(startSlot: number): string {
    // The "0" below is Palette.ts's TRANSPARENT_PALETTE_INDEX, re-typed rather than imported:
    // Palette.ts already imports from this file, so importing back would create a cycle.
    return `HUD preset slots start from 1 (slot 0 is always transparent). Got ${startSlot}.`;
}

/**
 * Returns the error message when the HUD preset slots would exceed the palette size.
 *
 * @param startSlot - The requested start slot.
 * @param count - Number of HUD slots needed.
 * @param size - The palette size.
 * @returns User-facing error string.
 */
export function hudRangeError(startSlot: number, count: number, size: number): string {
    return (
        `HUD preset needs ${count} slots starting at ${startSlot}, ` +
        `but this palette only has ${size} entries (max slot: ${size - 1}).`
    );
}

/**
 * Returns the error message when a `fillBlock` call would exceed the palette size.
 *
 * @param start - The requested start slot.
 * @param count - Number of slots the block needs (`source.length`).
 * @param size - The palette size.
 * @returns User-facing error string.
 */
export function paletteBlockRangeError(start: number, count: number, size: number): string {
    return (
        `fillBlock needs ${count} slots starting at ${start}, ` +
        `but this palette only has ${size} entries (max slot: ${size - 1}).`
    );
}
