// A band around the canvas that the visitor can widen and narrow with two drag handles,
// for demos that use the engine's responsive display mode (`responsiveDisplay` in
// configure()).
//
// In that mode the engine measures the canvas's parent element and picks the game's width
// from it. This helper makes that parent: a box with an exact width and height in CSS
// pixels, centered on the page, with a handle on its left and right edge. Dragging either
// handle moves both edges by the same amount, so the canvas stays centered. While you
// drag, a dithered outline (like resizing a window in Windows 95) shows the width you
// will get; the band only changes size when you let go, and the engine then resizes the
// game.
//
// The band's height never changes, so the pixel scale stays the same while you drag.
//
// Styles live in styles/layout.css under `.resize-band`.

// How wide each handle is, in CSS pixels. Manual-sync hazard: `.resize-handle` in
// styles/layout.css uses the same width.
const HANDLE_W = 16;

// How many game pixels one arrow-key press moves a focused handle.
const KEY_STEP = 8;

// Picks the biggest pixel scale, up to `preferred`, at which the smallest allowed game
// width plus both handles still fits in `available` CSS pixels. Never below 1.
export function pickScale(minWidth, preferred, available) {
    for (let scale = preferred; scale > 1; scale--) {
        if (minWidth * scale + HANDLE_W * 2 <= available) {
            return scale;
        }
    }

    return 1;
}

// Keeps a band width (CSS pixels) inside the allowed range and rounds it down to a whole
// number of game pixels, so the canvas fills the band exactly with no sliver left over.
//
// The range is minWidth to maxWidth game pixels, and never wider than `available` CSS
// pixels (the page width minus room for the handles). When the page is too narrow even
// for minWidth, the minimum wins and the band hangs over the page edges a little.
export function clampBandWidth(cssWidth, { minWidth, maxWidth, scale, available }) {
    const smallest = minWidth * scale;
    const largest = Math.max(smallest, Math.min(maxWidth * scale, available));
    const clamped = Math.min(Math.max(cssWidth, smallest), largest);

    return Math.floor(clamped / scale) * scale;
}

// Wraps `canvas` in a resizable band and returns `{ element, scale }`: the band element
// (put anything you want to show on top of the game inside it) and the pixel scale it
// picked. Call it before bootstrap(), so the engine measures the band, not the old
// layout.
//
// `settings` is the same object the demo returns as `responsiveDisplay` - its height,
// minWidth and maxWidth are game pixels. `preferredScale` is the zoom to use when the
// page is wide enough, and `startWidth` is the first band width in game pixels.
export function createResizeBand(canvas, settings, preferredScale, startWidth) {
    if (!canvas) {
        throw new Error("createResizeBand: there is no canvas to wrap - check the canvas element's id");
    }

    // Hot reload can run the demo file again after the band is already on the page. A
    // cache in this module would be wiped by that rerun, so the page itself is checked: a
    // canvas that already sits in a band gets that band back instead of a second one.
    // (An edit to this file itself reloads the whole page - see the end of the file.)
    const existing = canvas.parentElement;

    if (existing?.classList.contains('resize-band')) {
        return { element: existing, scale: Number(existing.dataset.scale) };
    }

    const container = canvas.parentElement;

    if (!container) {
        throw new Error('createResizeBand: the canvas must already sit inside a page element');
    }

    const minWidth = settings.minWidth ?? 1;
    const maxWidth = settings.maxWidth ?? Number.MAX_SAFE_INTEGER;

    // shortcut: the scale is picked once, at start - rotating a phone only re-clamps the
    // width. Re-pick it on window resize if narrow-to-wide rotation turns out to look
    // bad.
    const scale = pickScale(minWidth, preferredScale, container.clientWidth);

    // The page width minus room for both handles, in CSS pixels.
    const available = () => container.clientWidth - HANDLE_W * 2;
    const clamp = (cssWidth) => clampBandWidth(cssWidth, { minWidth, maxWidth, scale, available: available() });

    // The band, with the canvas moved inside it.
    const band = document.createElement('div');

    band.className = 'resize-band';
    band.dataset.scale = String(scale);
    band.style.height = `${settings.height * scale}px`;

    container.insertBefore(band, canvas);

    band.append(canvas);

    // The dithered outline shown while dragging.
    const outline = document.createElement('div');

    outline.className = 'resize-outline';
    outline.hidden = true;

    band.append(outline);

    let width = 0;

    // The drag in progress, or null. There is only ever one, shared by both handles, and
    // it belongs to the one pointer (mouse, pen or finger) that started it: a second
    // finger, or a finger on the other handle, is ignored until that drag ends.
    let drag = null;

    // Sets the band's real width, which is what the engine measures. Screen readers are
    // told the new width, and the widest the page allows right now, in game pixels.
    const applyWidth = (cssWidth) => {
        width = clamp(cssWidth);

        band.style.width = `${width}px`;

        const largest = Math.max(minWidth, Math.min(maxWidth, Math.floor(available() / scale)));

        for (const handle of handles) {
            handle.setAttribute('aria-valuenow', String(width / scale));
            handle.setAttribute('aria-valuemax', String(largest));
        }
    };

    const endDrag = (shouldApply) => {
        const target = drag.target;

        drag = null;
        outline.hidden = true;

        if (shouldApply) {
            applyWidth(target);
        }
    };

    // Whether `event` comes from the pointer that owns the drag in progress.
    const isDragPointer = (event) => drag !== null && event.pointerId === drag.pointerId;

    // side is -1 for the left handle and 1 for the right one: dragging the right handle
    // to the right (positive x) grows the band, dragging the left one to the right
    // shrinks it.
    const makeHandle = (side, label) => {
        const handle = document.createElement('div');

        handle.className = 'resize-handle';
        handle.dataset.side = side < 0 ? 'left' : 'right';
        handle.tabIndex = 0;

        handle.setAttribute('role', 'separator');
        handle.setAttribute('aria-orientation', 'vertical');
        handle.setAttribute('aria-label', label);
        handle.setAttribute('aria-valuemin', String(minWidth));

        handle.addEventListener('pointerdown', (event) => {
            // Only the main button drags: a right-click opens the context menu, which
            // swallows the release and would leave the drag stuck on. Another pointer
            // cannot take over a drag; the same one pressing again starts afresh, since
            // its earlier release must have gone missing.
            if (event.button !== 0 || (drag !== null && event.pointerId !== drag.pointerId)) {
                return;
            }

            // Capturing the pointer keeps the moves coming even when the pointer leaves
            // the thin handle, and works the same for a mouse, a pen and a finger.
            handle.setPointerCapture(event.pointerId);

            drag = { pointerId: event.pointerId, side, startX: event.clientX, target: width };

            outline.style.width = `${width}px`;
            outline.hidden = false;

            event.preventDefault();
        });

        handle.addEventListener('pointermove', (event) => {
            if (!isDragPointer(event)) {
                return;
            }

            // No button held means the release happened somewhere this code never heard about
            // (outside the frame, or after an alt-tab): finish the drag now.
            if (event.buttons === 0) {
                endDrag(true);

                return;
            }

            // Both edges move, so the band changes by twice the distance dragged.
            drag.target = clamp(width + (event.clientX - drag.startX) * 2 * drag.side);
            outline.style.width = `${drag.target}px`;
        });

        handle.addEventListener('pointerup', (event) => isDragPointer(event) && endDrag(true));
        handle.addEventListener('pointercancel', (event) => isDragPointer(event) && endDrag(false));

        // The browser can take the captured pointer away without a pointerup (the window
        // loses focus, the handle is moved in the page). Treat that as letting go.
        handle.addEventListener('lostpointercapture', (event) => isDragPointer(event) && endDrag(true));

        handle.addEventListener('keydown', (event) => {
            // Escape drops a drag in progress without resizing.
            if (event.key === 'Escape' && drag !== null) {
                endDrag(false);

                return;
            }

            const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];

            if (step !== undefined) {
                applyWidth(width + step * side * KEY_STEP * scale);

                event.preventDefault();
            }
        });

        band.append(handle);

        return handle;
    };

    const handles = [
        makeHandle(-1, 'Resize the game from its left edge'),
        makeHandle(1, 'Resize the game from its right edge'),
    ];

    applyWidth(startWidth * scale);

    // A narrower window may leave the band wider than the page: pull it back in.
    window.addEventListener('resize', () => applyWidth(width));

    return { element: band, scale };
}

// The handles' listeners are made once, by the first run of this file, and the check at
// the top of createResizeBand() keeps them. So a hot update of this file could never
// reach them: when this file changes, take the update here and reload the whole page.
// import.meta.hot only exists under the dev server.
import.meta.hot?.accept(() => window.location.reload());
