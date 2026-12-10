/**
 * Overlay gating: whether the engine overlay runs at all on this page load.
 *
 * Three layers, resolved in order: an explicit `HardwareSettings.isOverlayEnabled` from
 * `configure()`, then the valueless `?nooverlay` URL flag, then the default (on). Same
 * shape and precedence as the splash's `?nosplash` gating in `splash/gating.ts`: the
 * game's own choice wins, and the URL only fills in what the game left unset. That lets
 * a page embedding an unedited game hide the overlay from the URL alone.
 *
 * Split into a pure resolver ({@link resolveOverlayEnabled}) and a thin reader so the
 * precedence is unit-testable in the default Node vitest environment. Applied after the
 * `configure()` merge by `RendererSetup` and `HotSwap`, beside the `?backend=` override, so
 * `mergeHardwareSettings` stays a pure function of `configure()` output.
 */

import type { HardwareSettings } from '../core/IBTDemo';

/** Valueless URL flag that switches the overlay off when `configure()` left it unset. */
const FLAG_OFF = 'nooverlay';

/** Inputs to {@link resolveOverlayEnabled}. */
export interface OverlayGatingSignals {
    /** Explicit `HardwareSettings.isOverlayEnabled` (or its legacy alias). Always wins when defined. */
    configureFlag?: boolean | undefined;

    /** Whether `?nooverlay` is present in the query string. */
    urlForceOff: boolean;
}

/**
 * Resolves whether the overlay subsystem runs, from already-gathered signals.
 *
 * @param signals - See {@link OverlayGatingSignals}.
 * @returns `true` when the overlay should run.
 */
export function resolveOverlayEnabled(signals: OverlayGatingSignals): boolean {
    return signals.configureFlag ?? !signals.urlForceOff;
}

/**
 * Reads the valueless `?nooverlay` flag from the current URL, with the same
 * `globalThis.location` guard as the splash flags, so this stays safe in Node and SSR.
 *
 * @returns `true` when `?nooverlay` is present; `false` when it is absent or there is no location.
 */
export function readNoOverlayFlag(): boolean {
    const search = typeof globalThis.location?.search === 'string' ? globalThis.location.search : '';

    return search !== '' && new URLSearchParams(search).has(FLAG_OFF);
}

/**
 * Resolves {@link HardwareSettings#isOverlayEnabled} on already-merged settings from the
 * game's own `configure()` value (current name first, then the legacy `overlayEnabled`
 * alias, matching the merge) and the `?nooverlay` URL flag.
 *
 * @param settings - Merged settings; `isOverlayEnabled` is overwritten in place.
 * @param configured - Raw `configure()` output, or `undefined` when there was none or it threw.
 */
export function applyOverlayUrlFlag(
    settings: HardwareSettings,
    configured: Partial<HardwareSettings> | undefined,
): void {
    settings.isOverlayEnabled = resolveOverlayEnabled({
        configureFlag: configured?.isOverlayEnabled ?? configured?.overlayEnabled,
        urlForceOff: readNoOverlayFlag(),
    });
}
