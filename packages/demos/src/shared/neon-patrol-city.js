/**
 * The background of the neon-patrol-hdr demo: its city palette, the sky, and the skyline, plus
 * the two helpers that everything in the demo is drawn with, box() and print().
 *
 * The sky and the city never glow. They use slots 1 to 17 only, which keep an intensity of 1, so
 * the demo's own file holds everything that is brighter than white.
 */

import { BT, Color32, Rect2i, Vector2i } from 'blit386';

// The palette slots of the city. They always keep an intensity of 1. SKY is the first of
// five bands, slots 2 to 6, and the farthest buildings share the second one, PLUM.
const SLOT = Object.freeze({
    NIGHT: 1,
    SKY: 2,
    PLUM: 3,
    CORAL: 7,
    GOLD: 8,
    INK: 9,
    INDIGO: 10,
    VIOLET: 11,
    PURPLE: 12,
    PINK: 13,
    CYAN: 14,
    WHITE: 15,
    ORANGE: 16,
    GREEN: 17,
});

// The colors for slots 1 to 17, in slot order.
const CITY_COLORS = [
    ...['#100d30', '#211244', '#391958', '#612061', '#982868', '#de397c', '#ff7959', '#ffd572', '#090b22'],
    ...['#17133b', '#483080', '#9655ef', '#ff42ac', '#36e8ff', '#eaffff', '#ff661d', '#77ff9d'],
].map((hex) => Color32.fromHex(hex));

// Reused for every box, so drawing makes no garbage.
const boxScratch = new Rect2i(0, 0, 0, 0);

/**
 * Fills a box. Game positions are fractions, so the corner snaps to a whole pixel.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} width
 * @param {number} height
 * @param {number} slot - Palette slot.
 */
function box(x, y, width, height, slot) {
    BT.drawRectFill(boxScratch.set(Math.floor(x), Math.floor(y), width, height), slot);
}

/**
 * Prints one line of text in the system font.
 *
 * @param {number} x - Left edge, or the middle when isCentered is true.
 * @param {number} y
 * @param {number} slot - Palette slot.
 * @param {string} text
 * @param {boolean} [isCentered]
 */
function print(x, y, slot, text, isCentered = false) {
    const left = isCentered ? x - BT.systemPrintMeasure(text).x / 2 : x;

    BT.systemPrint(new Vector2i(Math.floor(left), Math.floor(y)), slot, text);
}

/**
 * The sunset sky, the stars, and the sun.
 *
 * @param {number} width - Screen width in pixels.
 * @param {number} time - Ticks since the game started; moves the stars.
 */
function paintSky(width, time) {
    for (let i = 0; i < 5; i++) {
        box(0, 51 + i * 27, width, 109 - i * 17, SLOT.SKY + i);
    }

    // Multiplying by large numbers and keeping the remainder scatters the stars, and gives
    // each one the same starting place every time.
    for (let i = 0; i < width / 4; i++) {
        const x = (i * 179 - ((time * 0.12) % width) + width) % width;
        const y = 19 + ((i * i * 31) % 107);

        box(x, y, 1, 1, i % 4 ? SLOT.VIOLET : SLOT.WHITE);

        if (i % 17 === 2) {
            box(x - 1, y, 3, 1, SLOT.CYAN);
            box(x, y - 1, 1, 3, SLOT.CYAN);
        }
    }

    // The sun is a stack of lines, with wider and wider gaps in its lower half.
    for (let y = -39; y <= 39; y++) {
        if (y >= 0 && y % 6 <= Math.floor(y / 16)) {
            continue;
        }

        const half = Math.floor(Math.sqrt(1521 - y * y));
        let slot = SLOT.PINK;

        if (y < -14) {
            slot = SLOT.GOLD;
        } else if (y < 8) {
            slot = SLOT.CORAL;
        }

        box(width * 0.73 - half, 113 + y, half * 2 + 1, 1, slot);
    }
}

/**
 * Three rows of buildings and the road. Closer rows scroll faster, which gives the city depth.
 *
 * @param {number} width - Screen width in pixels.
 * @param {number} time - Ticks since the game started; scrolls the city.
 */
function paintCity(width, time) {
    for (let layer = 0; layer < 3; layer++) {
        const scroll = Math.floor(time * [0.17, 0.43, 0.93][layer]);
        const step = [11, 18, 26][layer];

        for (let j = 0; j < width / step + 1; j++) {
            paintBuilding(layer, j + Math.floor(scroll / step), j * step - (scroll % step), step);
        }
    }

    // The road.
    box(0, 232, width, 8, SLOT.INK);
    box(0, 233, width, 1, SLOT.PURPLE);

    for (let x = -((time * 2) % 34); x < width; x += 34) {
        box(x, 236, 21, 2, SLOT.CYAN);
    }
}

/**
 * One building. Its number decides its height, its neon color, and its lit windows.
 *
 * @param {number} layer - 0 is the farthest row, 2 the closest.
 * @param {number} number - Counts up along the row, so a building keeps its look as it scrolls.
 * @param {number} x - Left edge in display pixels.
 * @param {number} step - Width of one building in this row.
 */
function paintBuilding(layer, number, x, step) {
    const seed = (number * 71 + number * number * 17) % 53;
    const y = 124 + 24 * layer + seed;

    box(x, y, step, 240 - y, [SLOT.PLUM, SLOT.INDIGO, SLOT.INK][layer]);

    // The farthest row is a plain silhouette.
    if (layer === 0) {
        return;
    }

    const isFront = layer === 2;
    const neon = [SLOT.PURPLE, SLOT.PINK, SLOT.CYAN, SLOT.VIOLET][number % 4];

    box(x + 3, y - 4, step - 8, 4, isFront ? SLOT.INK : SLOT.INDIGO);

    if (number % 3 === 0) {
        box(x + 6, y - 16, 1, 13, SLOT.INK);
        box(x + 6, y - 17, 1, 2, SLOT.PINK);
    }

    box(x, y, step - 2, 1, isFront ? neon : SLOT.VIOLET);
    box(x, y, 1, 240 - y, SLOT.VIOLET);

    for (let column = 3; column < step - 3; column += 5) {
        for (let row = 5; row < 240 - y; row += 6) {
            if ((row * column + seed) % 7 < 4) {
                box(x + column, y + row, 3, 2, isFront && row % 4 === 1 ? neon : SLOT.VIOLET);
            }
        }
    }
}

export { box, CITY_COLORS, paintCity, paintSky, print, SLOT };
