/**
 * Bootstrap Utilities for BLIT386
 *
 * Provides a one-liner demo bootstrap that resolves the canvas, calls
 * {@link BTAPI#init}, and displays initialization errors on failure. Backend
 * selection and WebGPU fallback are handled inside BTAPI.
 */

import { BTAPI } from '../core/BTAPI';
import type { IBTDemo } from '../core/IBTDemo';
import { isHotActive } from '../hot/HotRuntime';
import { hotSwapDemo } from '../hot/HotSwap';
import type { ErrorContent } from './BootstrapHelpers';
import {
    clearErrorPanel,
    DEFAULT_CANVAS_ID,
    DEFAULT_CONTAINER_ID,
    displayError,
    getCanvas,
    setErrorContainerID,
} from './BootstrapHelpers';
import { canvasNotFoundError, INIT_FAILED_MESSAGE } from './errorMessages';

/**
 * Options for the bootstrap function.
 *
 * @since 0.2.0
 */
export interface BootstrapOptions {
    /**
     * Canvas element ID to use.
     * Default: 'blit386-canvas'
     */
    canvasID?: string;

    /**
     * @deprecated Deprecated since 1.1.1 (2026-05-31). Use `canvasID` instead.
     */
    canvasId?: string;

    /**
     * Container element ID for error display.
     * Default: 'canvas-container'
     */
    containerID?: string;

    /**
     * @deprecated Deprecated since 1.1.1 (2026-05-31). Use `containerID` instead.
     */
    containerId?: string;

    /**
     * Custom callback on successful initialization. If it throws synchronously, the error is logged and the game keeps
     * running.
     */
    onSuccess?: () => void;

    /** Custom callback on initialization error. */
    onError?: (error: Error) => void;

    /**
     * Whether to automatically handle DOM ready state.
     * Default: true
     */
    isWaitingForDOMReady?: boolean;

    /**
     * @deprecated Deprecated since 1.1.1 (2026-05-31). Use `isWaitingForDOMReady` instead.
     */
    waitForDOMReady?: boolean;

    /**
     * Whether to assign the `BT` namespace to `window.BT`, for browser-console debugging
     * (`window.BT.captureFrame()`). Undefined follows `BT.isDevMode` - exposed in development,
     * not in a consumer's production build. Set `true` to force it on in release too, or `false`
     * to disable it even in development. Applied when `bootstrap()` finishes, whether the boot
     * succeeded or failed - poll `window.BT?.isReady` to wait for a running game.
     *
     * @since 1.7.0
     */
    exposeGlobal?: boolean;
}

/**
 * Constructor type for demo classes.
 *
 * @since 1.9.0
 */
export type DemoConstructor = new () => IBTDemo;

/**
 * Internal result type for bootstrap steps.
 */
interface Result {
    success: boolean;
    error?: Error;
}

/**
 * Waits for DOM to be ready if it's still loading.
 *
 * @returns Promise that resolves when DOM is ready.
 */
async function waitForDOM(): Promise<void> {
    if (document.readyState === 'loading') {
        await new Promise<void>((resolve) => {
            document.addEventListener('DOMContentLoaded', () => resolve(), { once: true });
        });
    }
}

/**
 * Whether the page may focus the canvas on load. A cross-origin iframe may not until the user has
 * interacted with it: Chrome blocks that `focus()` and logs a permissions-policy violation.
 *
 * @returns `false` only inside a cross-origin frame with no user activation yet.
 */
function canAutoFocus(): boolean {
    if (window.self === window.top || navigator.userActivation?.hasBeenActive) {
        return true;
    }

    try {
        // Reading a cross-origin parent's document throws a SecurityError.
        return window.top?.document !== undefined;
    } catch {
        return false;
    }
}

/**
 * Focuses the canvas so keyboard events reach it, unless {@link canAutoFocus} says the browser would block it.
 *
 * @param canvas - The game canvas.
 */
function autoFocus(canvas: HTMLCanvasElement): void {
    if (!canAutoFocus()) {
        return;
    }

    try {
        canvas.focus({ preventScroll: true });
    } catch {
        canvas.focus();
    }
}

/**
 * Handles a bootstrap error by displaying it and invoking the callback.
 *
 * @param title - Error title for display.
 * @param message - Error message for display.
 * @param error - The Error object.
 * @param containerID - Container ID for error display.
 * @param onError - Optional error callback.
 * @returns Result indicating failure.
 */
function handleError(
    title: string,
    message: ErrorContent,
    error: Error,
    containerID: string,
    onError?: (error: Error) => void,
): Result {
    displayError(title, message, containerID);
    onError?.(error);
    return { success: false, error };
}

/**
 * Validates the canvas element and returns it.
 *
 * @param canvasID - Canvas element ID.
 * @param containerID - Container ID for error display.
 * @param onError - Optional error callback.
 * @returns Canvas element or null with error handling.
 */
function validateCanvas(
    canvasID: string,
    containerID: string,
    onError?: (error: Error) => void,
): { canvas: HTMLCanvasElement | null; result: Result } {
    const canvas = getCanvas(canvasID);
    let result: Result;

    if (canvas) {
        result = { success: true };
    } else {
        result = handleError(
            'Canvas Error',
            canvasNotFoundError(canvasID),
            new Error(`Canvas element '${canvasID}' not found`),
            containerID,
            onError,
        );
    }

    return { canvas, result };
}

/**
 * Initializes the engine with the provided demo and canvas.
 *
 * @param DemoClass - Demo class constructor.
 * @param canvas - Canvas element.
 * @param containerID - Container ID for error display.
 * @param onSuccess - Optional success callback.
 * @param onError - Optional error callback.
 * @returns Result with success status.
 */
async function initDemo(
    DemoClass: DemoConstructor,
    canvas: HTMLCanvasElement,
    containerID: string,
    onSuccess?: () => void,
    onError?: (error: Error) => void,
): Promise<Result> {
    const demo = new DemoClass();

    if (typeof demo.update !== 'function' || typeof demo.render !== 'function') {
        return handleError(
            'Demo Setup Error',
            'Your Demo class is missing update() or render(). Add both methods so the engine knows what to run each frame.',
            new Error('Demo class is missing update() or render()'),
            containerID,
            onError,
        );
    }

    let initialized: boolean;
    let initError: Error | undefined;

    try {
        initialized = await BTAPI.instance.init(demo, canvas);
    } catch (err) {
        initError = err instanceof Error ? err : new Error(String(err));
        console.error('[BT] Engine initialization threw an unexpected error:', initError);
        initialized = false;
    }

    let result: Result;

    if (initialized) {
        console.log('[BT] Demo started successfully');

        // The game is already running: a bug in the caller's callback is logged, never turned into a boot failure.
        try {
            onSuccess?.();
        } catch (err) {
            console.error('[BT] onSuccess threw after the game started; the game keeps running:', err);
        }

        result = { success: true };
    } else {
        const displayMessage: ErrorContent = initError
            ? { text: INIT_FAILED_MESSAGE, code: initError.message }
            : INIT_FAILED_MESSAGE;

        result = handleError(
            'Initialization Failed',
            displayMessage,
            initError ?? new Error('Engine initialization failed'),
            containerID,
            onError,
        );
    }

    return result;
}

/**
 * Routes an already-running engine's `bootstrap()` call to the hot-swap path, or logs a
 * double-bootstrap guard error when no hot-reload context is registered.
 *
 * @param DemoClass - Newly evaluated demo class constructor.
 * @returns The bootstrap result when the engine is already initialized (hot-swapped or
 *   guarded); `null` when a cold boot should proceed instead.
 */
async function routeIfAlreadyInitialized(DemoClass: DemoConstructor): Promise<boolean | null> {
    if (BTAPI.instance.isInitializing()) {
        console.error(
            '[BT] bootstrap() was called while the engine is still initializing. Wait for the first call to settle.',
        );

        return false;
    }

    if (!BTAPI.instance.isInitialized()) {
        return null;
    }

    if (isHotActive()) {
        const isSwapped = await hotSwapDemo(DemoClass);

        // The swap may have fixed whatever raised the panel; if not, the error shows again on its next call.
        if (isSwapped) {
            clearErrorPanel();
        }

        return isSwapped;
    }

    console.error(
        '[BT] bootstrap() was called again while already initialized, with no hot-reload context ' +
            'registered. Reload the page instead of calling bootstrap() a second time.',
    );

    return false;
}

/**
 * Handles canvas retrieval and engine initialization for a bootstrap call. Backend selection
 * (WebGPU or software fallback) is managed internally by BTAPI.
 *
 * Internal implementation - `BLIT386.ts` wraps this as the public `bootstrap()` export (see its
 * JSDoc for the full public contract, `@since`/`@changed` history, and usage examples) to also
 * expose `BT` on `window` per {@link BootstrapOptions#exposeGlobal} once this resolves.
 *
 * @param DemoClass - Demo class constructor implementing `IBTDemo` (optional `configure()` for hardware settings).
 * @param options - Optional configuration for IDs and callbacks.
 * @returns `true` when the demo boots successfully; otherwise `false`.
 */
export async function bootstrap(DemoClass: DemoConstructor, options: BootstrapOptions = {}): Promise<boolean> {
    // One microtask yield before anything else runs. Module top-level evaluation is
    // synchronous and this function is async, so the snippet's un-awaited
    // `__blit386_registerHotReload(import.meta.hot)` call - which runs synchronously right after a
    // demo's own un-awaited `bootstrap(Game);` call, at the same module top level - always
    // completes before this function proceeds past this line, regardless of
    // `isWaitingForDOMReady`.
    await Promise.resolve();

    const routedResult = await routeIfAlreadyInitialized(DemoClass);

    if (routedResult !== null) {
        return routedResult;
    }

    const {
        canvasID: providedCanvasID,
        canvasId,
        containerID: providedContainerID,
        containerId,
        onSuccess,
        onError,
        isWaitingForDOMReady: providedIsWaitingForDOMReady,
        waitForDOMReady,
    } = options;
    const canvasID = providedCanvasID ?? canvasId ?? DEFAULT_CANVAS_ID;
    const containerID = providedContainerID ?? containerId ?? DEFAULT_CONTAINER_ID;
    const isWaitingForDOMReady = providedIsWaitingForDOMReady ?? waitForDOMReady ?? true;

    setErrorContainerID(containerID);

    let success: boolean;

    if (isWaitingForDOMReady) {
        await waitForDOM();
    }

    try {
        const { canvas, result: canvasResult } = validateCanvas(canvasID, containerID, onError);

        success = canvasResult.success;

        if (success && canvas) {
            canvas.tabIndex = 0;

            autoFocus(canvas);

            const initResult = await initDemo(DemoClass, canvas, containerID, onSuccess, onError);

            success = initResult.success;
        }
    } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));

        console.error('[BT] Bootstrap error:', error);

        handleError(
            'Unexpected Error',
            {
                text: 'An unexpected error occurred during initialization:',
                code: error.message,
            },
            error,
            containerID,
            onError,
        );

        success = false;
    }

    return success;
}
