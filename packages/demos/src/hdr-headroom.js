/*

HDR Headroom: find out how much brighter than white your screen can go.
@description See how much brighter than white your screen can go. You need an HDR screen to see the effect.
@pageTitle BLIT386 Demo – HDR Headroom

Part of the BLIT386 demo series.

Prerequisites:
  - Basics: https://demos.blit386.dev/basics
  - Palette Animation: https://demos.blit386.dev/palette-animation

Live version: https://demos.blit386.dev/hdr-headroom

Guides:
  - Palette: https://blit386.dev/docs/guides/palette#choosing-intensities

Reference:
  - Palette: https://blit386.dev/docs/api/palette#hdr-intensity
  - Core: https://blit386.dev/docs/api/core#hdr-canvas
  - Browser Support: https://blit386.dev/docs/api/browser-support#hdr-canvas

---

WHAT YOU WILL SEE
-----------------

A row of five white patches. The first is the white you know from every web page. The
others ask the screen for 2, 4, 8 and 16 times as much light. On an HDR screen they get
brighter from left to right, until your screen cannot go any further.

Below them is a test: a small square on a very bright patch, and a slider that sets how
bright the square is. Raise the light until the square disappears. The number next to the
slider is then close to your screen's headroom.

Without an HDR screen, all five patches look the same and a note replaces the test.

WHAT YOU WILL LEARN
-------------------

- isHDREnabled in configure() asks the browser for a canvas that can go past white.
- palette.setIntensity(slot, number) makes one palette color that many times brighter.
- BT.isHDRActive says whether bright colors can be shown right now.
- ui.slider() can print its value your way, with the format option.

WHAT IS HEADROOM?
-----------------

White on a web page is not the brightest light an HDR screen can make. It is more like
normal talking: loud enough, but you could still shout. Headroom is the space between the
two. A headroom of 3 means the screen can shine three times brighter than white.

WHY DOES THE SQUARE VANISH?
---------------------------

The big patch asks for 32 times the light of white, which is more than most screens can
give. So the screen does what it can and shows its brightest white.

While the square asks for less than that, you can see it as a darker shape. Once it also
asks for more than the screen has, it gets the very same brightest white. Two equal whites
side by side look like one, and the square is gone.

The demo cannot see this happen. A browser does not tell a page how much headroom there
is, so your eyes do the measuring.

WHY DOES THE NUMBER CHANGE?
---------------------------

Headroom is not a fixed fact about your screen. Turn the screen's brightness up and normal
white gets brighter too, so less room is left above it. Turn it down and there is more.

In Safari on a Mac, bright colors can start out too dim. Switch to another app and back
before you trust the number.

TRY THIS
--------

- Drag the slider, or press the left and right arrow keys for small steps.
- Change your screen's brightness and do the test again.
- Drag the window to another screen, if you have one, and watch the page change.

*/

import { bootstrap, BT, Color32, Rect2i } from 'blit386';

import { applyTheme, centeredTextX, THEME_OVERLAY_STYLE, ui, UI_ANCHORS } from './shared/ui.js';

/** @typedef {import('blit386').Palette} Palette */

// The five patches in the top row. Each one is the same white, in its own palette slot,
// with its own intensity: how many times more light than normal white it asks for.
const STRIP = [
    { slot: 1, intensity: 1, caption: 'White' },
    { slot: 2, intensity: 2, caption: '2x' },
    { slot: 3, intensity: 4, caption: '4x' },
    { slot: 4, intensity: 8, caption: '8x' },
    { slot: 5, intensity: 16, caption: '16x' },
];

// Where the top row sits. One patch starts every 60 pixels, which leaves a 20-pixel gap.
// The patches stay small on purpose: some HDR screens dim a large bright area.
const STRIP_X = 20;
const STRIP_STEP = 60;
const STRIP_CAPTION_Y = 26;
const STRIP_PATCH_Y = 42;
const STRIP_PATCH_WIDTH = 40;
const STRIP_PATCH_HEIGHT = 32;

// The test has a big patch and a small square in its center. The patch asks for far more
// light than the slider can, so the slider never catches up with it.
const PATCH_SLOT = 6;
const PATCH_INTENSITY = 32;
const PATCH_RECT = new Rect2i(124, 84, 72, 56);

const SQUARE_SLOT = 7;
const SQUARE_RECT = new Rect2i(148, 102, 24, 20);

// The slider counts doublings, not light: 0 is 1x, 1 is 2x, 2 is 4x, 3 is 8x and 4 is
// 16x. Eyes work that way too. Going from 1x to 2x looks like about the same step as 8x
// to 16x.
const MIN_DOUBLINGS = 0;
const MAX_DOUBLINGS = 4;
const START_DOUBLINGS = 1;

// How far one press of a button or an arrow key moves the slider.
const BUTTON_STEP = 0.1;

// Where the text and the controls under the test sit.
const CENTER_X = 160;
const PROMPT_Y = 146;
const CONTROLS_Y = 166;
const SLIDER_X = 20;
const SLIDER_WIDTH = 212;
const MINUS_X = 244;
const PLUS_X = 276;
const BUTTON_WIDTH = 24;
const RESULT_Y = 198;

// What you read instead of the test when the screen cannot show bright colors. Each line
// is its own label, because kit labels do not wrap.
const NO_HDR_LINES = [
    'No HDR here, so every patch is the same white.',
    'You need an HDR screen with HDR on, and a recent',
    'Chrome, Edge or Safari.',
];
const NO_HDR_Y = 104;
const NO_HDR_LINE_HEIGHT = 14;

// Turns doublings into light. ** means "to the power of": 2 ** 3 is 2 * 2 * 2, which is
// 8.
function toIntensity(doublings) {
    return 2 ** doublings;
}

// Writes the light as text with one decimal, such as "3.0x". The slider calls this too.
function formatIntensity(doublings) {
    return `${toIntensity(doublings).toFixed(1)}x`;
}

// Prints one line of text in the middle of the screen.
function centeredLine(y, text, color) {
    ui.caption(centeredTextX(CENTER_X, text), y, text, { color });
}

// Shows what headroom is, and lets you find out how much of it your screen has.
class Demo {
    /** @type {Palette | null} */
    palette = null;

    // Palette slots of the shared UI colors, filled by applyTheme() in init().
    theme = null;

    // Where the slider is right now, in doublings.
    doublings = START_DOUBLINGS;

    // Reused for every patch in the top row, so drawing makes no new objects.
    patchRect = new Rect2i(0, STRIP_PATCH_Y, STRIP_PATCH_WIDTH, STRIP_PATCH_HEIGHT);

    // Ask for a canvas that can show colors brighter than white. Without this line,
    // setIntensity() below would change nothing on the screen.
    configure() {
        return {
            isHDREnabled: true,
            overlayStyle: THEME_OVERLAY_STYLE,
        };
    }

    // Fills seven slots with the same white, then gives each one its own intensity.
    async init() {
        this.palette = BT.paletteCreate(256);

        for (const { slot, intensity } of STRIP) {
            this.palette.set(slot, Color32.white);
            this.palette.setIntensity(slot, intensity);
        }

        this.palette.set(PATCH_SLOT, Color32.white);
        this.palette.setIntensity(PATCH_SLOT, PATCH_INTENSITY);

        this.palette.set(SQUARE_SLOT, Color32.white);
        this.palette.setIntensity(SQUARE_SLOT, toIntensity(this.doublings));

        // The shared UI colors keep an intensity of 1, so the text stays normal.
        this.theme = applyTheme(this.palette);
        BT.paletteSet(this.palette);

        return true;
    }

    // Nothing moves by itself here. The kit only needs to catch the arrow keys.
    update() {
        ui.tick();
    }

    render() {
        BT.clear(this.theme.bg);

        ui.begin(UI_ANCHORS.TOP_BAR);
        ui.panel('HDR Headroom');
        ui.end();

        this.renderStrip();

        // Ask again on every frame. The answer changes when you drag the window to
        // another screen, or turn HDR on or off in the system settings.
        if (BT.isHDRActive) {
            this.renderTest();
        } else {
            this.renderNote();
        }
    }

    // Draws the top row: a caption above each white patch.
    renderStrip() {
        STRIP.forEach(({ slot, caption }, index) => {
            const x = STRIP_X + index * STRIP_STEP;

            ui.caption(centeredTextX(x + STRIP_PATCH_WIDTH / 2, caption), STRIP_CAPTION_Y, caption);

            this.patchRect.x = x;
            BT.drawRectFill(this.patchRect, slot);
        });
    }

    // Draws the test: the patch, the square on top of it, and the controls.
    renderTest() {
        BT.drawRectFill(PATCH_RECT, PATCH_SLOT);
        BT.drawRectFill(SQUARE_RECT, SQUARE_SLOT);

        centeredLine(PROMPT_Y, 'Raise the light until the square vanishes.', 'text');

        this.renderControls();

        // The palette slot holds the brightness, so changing the slot changes the square.
        this.palette.setIntensity(SQUARE_SLOT, toIntensity(this.doublings));

        // At the end of the slider there is no number to give, only "more than this".
        const result =
            this.doublings >= MAX_DOUBLINGS
                ? 'Still see it? Your screen goes past 16x.'
                : `If it just vanished, your headroom is about ${formatIntensity(this.doublings)}.`;

        centeredLine(RESULT_Y, result, 'accent');
    }

    // The slider for big moves, and two buttons for small ones. The arrow keys press the
    // buttons, so the whole test works without a mouse.
    renderControls() {
        ui.begin(UI_ANCHORS.TOP_LEFT, { x: SLIDER_X, y: CONTROLS_Y, pad: 0 });
        this.doublings = ui.slider('Light', this.doublings, {
            min: MIN_DOUBLINGS,
            max: MAX_DOUBLINGS,
            width: SLIDER_WIDTH,
            format: formatIntensity,
        });
        ui.end();

        ui.begin(UI_ANCHORS.TOP_LEFT, { x: MINUS_X, y: CONTROLS_Y, pad: 0 });

        if (ui.button('-', { key: 'ArrowLeft', width: BUTTON_WIDTH })) {
            this.nudge(-BUTTON_STEP);
        }

        ui.end();

        ui.begin(UI_ANCHORS.TOP_LEFT, { x: PLUS_X, y: CONTROLS_Y, pad: 0 });

        if (ui.button('+', { key: 'ArrowRight', width: BUTTON_WIDTH })) {
            this.nudge(BUTTON_STEP);
        }

        ui.end();
    }

    // Moves the slider by one small step and keeps it between its two ends.
    nudge(step) {
        // Computers store 0.1 slightly wrong, and many small errors add up. Rounding to
        // one decimal after every step keeps the slider on clean values, so it really
        // does arrive at both ends.
        const next = Math.round((this.doublings + step) * 10) / 10;

        this.doublings = Math.max(MIN_DOUBLINGS, Math.min(MAX_DOUBLINGS, next));
    }

    // Explains why the patches all look the same, in place of a test that could not work.
    renderNote() {
        NO_HDR_LINES.forEach((line, index) => {
            centeredLine(NO_HDR_Y + index * NO_HDR_LINE_HEIGHT, line, 'warm');
        });
    }

    // Lets a browser test read the slider without looking at pixels.
    testState() {
        return {
            intensity: toIntensity(this.doublings),
            isHDRActive: BT.isHDRActive,
        };
    }
}

bootstrap(Demo);
