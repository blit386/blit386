/*

Duck Pool: a swimming pool you can widen and narrow, full of rubber ducks.
@description Twenty rubber ducks in a pool you widen and narrow by dragging: the responsive display mode.

Part of the BLIT386 demo series.

Prerequisites:
  - Random Basics: https://demos.blit386.dev/random-basics
  - Nine-Slice Panels: https://demos.blit386.dev/nine-slice-panels

Live version: https://demos.blit386.dev/duck-pool

Guides:
  - Random: https://blit386.dev/docs/guides/random#deterministic-by-default

Reference:
  - Responsive display: https://blit386.dev/docs/api/core#responsive-display
  - Nine-slice panels: https://blit386.dev/docs/api/rendering#nine-slice-panels

---

WHAT YOU WILL SEE
-----------------

A swimming pool seen from above: a border of tiles three tiles wide, water inside it, a
sign painted on the pool floor that always stays in the middle, and twenty rubber ducks
paddling around over it without ever bumping into each other. On each side of the pool
there is a drag handle. Drag one and a dotted outline shows how wide the pool will be; let
go and the pool grows or shrinks to fit. Above the pool, in the tile border, a label says
how big the game is right now, in game pixels.

WHAT YOU WILL LEARN
-------------------

- responsiveDisplay in configure(): the game's height in pixels never changes, and its
  width follows the space around the canvas, at a whole-number zoom so pixels stay crisp.
- onDisplayResize(size): the engine calls it after the space changed size. Everything the
  game worked out from the old size is the game's own job to work out again.
- A tiled nine-slice keeps its tiles the same size however big the box is - only the
  number of tiles changes.
- Loading several PNG files into one palette with SpriteSheet.loadIndexed(), each file
  taking the palette slots right after the one before it.
- Drawing ordinary web page text (HTML) on top of the game, and turning a game pixel
  position into a page position.
- Simple steering: each duck adds up a few small pushes every tick and moves a little.

WHY THE POOL WAITS UNTIL YOU LET GO
-----------------------------------

Rebuilding the game at a new size is real work, so the engine waits until the space has
stopped changing for 150 milliseconds before it does it once. The drag handles (in
src/shared/resize-band.js, not in this file) go one step further and only change the
space when you let go - like resizing a window in Windows 95, where you dragged an
outline and the window followed afterward.

HTML ON TOP OF THE GAME
-----------------------

The size label is not drawn by the engine at all: it is a normal web page element placed
over the canvas. That is handy for text that should be sharp, selectable or read out by a
screen reader. The catch is that anything drawn this way is not part of the game's
picture, so a frame capture (BT.captureFrame, the screenshots on the demo site) does not
include it.

TRY THIS
--------

- Drag the right handle slowly to the right, let go, and watch the ducks spread out into
  the new water.
- Make the pool as narrow as it goes. Ducks caught on the tiles get squished, then
  waddle back into the water.
- Open public/sprites/duck-pool/sign.png in a paint program, draw something else, and
  save: with the dev server running, the pool shows your picture. Used a new color?
  Reload the page so it gets a palette slot.
- Click a handle and press the left and right arrow keys to resize in small steps.

*/

import { bootstrap, BT, Color32, NineSlice, Rect2i, SpriteSheet, Vector2i } from 'blit386';

import { createResizeBand } from './shared/resize-band.js';

/** @typedef {import('blit386').Palette} Palette */

// The responsive display settings, in game pixels. The game is always 200 pixels tall,
// and between 160 and 800 pixels wide, depending on how wide the band around the canvas
// is. The same object goes to the engine in configure() and to the drag handles below,
// so the two always agree.
const RESPONSIVE = { height: 200, minWidth: 160, maxWidth: 800 };

// The zoom: every game pixel is 3x3 page pixels when the page is wide enough, so the
// band is 600 page pixels tall. The drag handles never change it.
const PREFERRED_SCALE = 3;

// How wide the pool starts, in game pixels.
const START_WIDTH = 240;

// One tile is 8x8 pixels, and the tile border is three tiles deep on every side.
const TILE = 8;
const BORDER = TILE * 3;

// Where the art starts in the palette. Slot 0 stays see-through.
const COLOR_BASE = 10;

// The art lives in public/sprites/duck-pool/ as plain PNG files - open them in any
// paint program and save, and the running demo swaps the picture in. Each file's colors
// get their own run of palette slots when the demo starts (see init()), so a color the
// file did not have before only shows up after a page reload.
const TILES_URL = '/sprites/duck-pool/tiles.png';
const WATER_URL = '/sprites/duck-pool/water.png';
const DUCKS_URL = '/sprites/duck-pool/ducks.png';

// The sign painted on the pool floor, under the ducks. It can be any size: the demo reads
// its size from the file every frame, so a redrawn sign stays centered.
const SIGN_URL = '/sprites/duck-pool/sign.png';

// tiles.png is 7x7 tiles: the three-tile border on every side, around one center tile.
// The nine-slice cuts it at that center tile.
const TILES_CENTER = new Rect2i(BORDER, BORDER, TILE, TILE);

// water.png is 16x16: a 4-pixel rim around an 8x8 middle.
const WATER_CENTER = new Rect2i(4, 4, 8, 8);

// ducks.png is one row of 16x16 frames, all facing right, each duck centered in its
// frame: two paddle frames, the squished duck, then two waddle steps.
const FRAME = 16;
const frameRect = (index) => new Rect2i(index * FRAME, 0, FRAME, FRAME);
const SWIM_RECTS = [frameRect(0), frameRect(1)];
const SQUISH_RECT = frameRect(2);
const WADDLE_RECTS = [frameRect(3), frameRect(4)];

// The ducks.
const DUCK_COUNT = 20;
const DUCK_RADIUS = 6; // ducks are treated as circles this big when they bump
const MIN_GAP = DUCK_RADIUS * 2 + 2; // the closest two duck centers may ever get

// Steering: every tick a duck adds up a few small pushes, then moves. These numbers are
// how strong each push is - make one bigger and that behavior wins more often.
const PUSH_RANGE = 48; // ducks further apart than this ignore each other
const PUSH_STRENGTH = 0.05; // how hard a close duck pushes
const WALL_RANGE = 14; // how close to a wall before it starts pushing back
const WALL_STRENGTH = 0.04;
const WANDER_PUSH = 0.02; // the steady paddle forward
const WANDER_SPREAD = 0.15; // how much the heading wobbles each tick, in radians
const MAX_SPEED = 0.6; // pixels per tick
const DAMPING = 0.96; // a little drag from the water every tick

// A duck that has stayed near a wall this many ticks (2 seconds at 60 ticks per second)
// heads for the far side of the pool, and gives up on that after GOAL_TICKS.
const STUCK_TICKS = 120;
const NEAR_WALL = DUCK_RADIUS + 6;
const SEEK_STRENGTH = 0.05;
const GOAL_TICKS = 240;

// Stranded ducks: how long one stays squished, and how fast it waddles back.
const SQUISH_TICKS = 45;
const WADDLE_SPEED = 0.5;

// What a duck is doing. A frozen object, so a misspelled name reads as undefined instead
// of quietly being a different string.
const DUCK_STATE = Object.freeze({ SWIM: 'swim', SQUISHED: 'squished', WADDLE: 'waddle' });

// Wrap the canvas in the resizable band before the engine starts, so the engine's very
// first measurement already sees the band. `band.element` is the box around the canvas,
// and `band.scale` the zoom it picked.
const band = createResizeBand(document.getElementById('blit386-canvas'), RESPONSIVE, PREFERRED_SCALE, START_WIDTH);

// Keeps `value` from going below `min` or above `max`.
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

// A pool of rubber ducks that fills whatever width the band gives it.
class Demo {
    /** @type {Palette | null} */
    palette = null;

    // The art: the tiles and the water as nine-slices, and the sheet of duck frames.
    duckSheet = null;
    signSheet = null;
    tiles = null;
    water = null;

    // Where the pool and the water are right now. layout() rewrites them on every resize.
    poolRect = new Rect2i(0, 0, 0, 0);
    waterRect = new Rect2i(0, 0, 0, 0);

    // The part of the sign sheet to draw (all of it) and where its top-left corner goes.
    signRect = new Rect2i(0, 0, 0, 0);
    signPos = new Vector2i(0, 0);

    // Every duck, plus a second list of the same ducks sorted top to bottom for drawing.
    ducks = [];
    drawOrder = [];

    // Counts update ticks, for the paddle and waddle animations.
    ticks = 0;

    // Reused every draw instead of making new objects 60 times a second.
    drawPos = new Vector2i(0, 0);
    spriteParams = { flags: 0 };

    // The size label: a web page element, not something the engine draws.
    readout = null;

    // Asks for the responsive display mode instead of a fixed displaySize. The engine
    // then picks the width from the band around the canvas. The engine's debug overlay
    // is switched off: this demo has nothing for it to show.
    configure() {
        return {
            responsiveDisplay: RESPONSIVE,
            isOverlayEnabled: false,
        };
    }

    // Builds the art and the ducks, then lays everything out for the starting size.
    async init() {
        this.palette = BT.paletteCreate(256);

        let tiles;
        let water;

        try {
            // loadIndexed() reads a PNG, copies each of its colors into the palette from
            // the given slot on, and turns its pixels into those slot numbers. `colors`
            // says how many slots it used, so the next file starts right after them.
            tiles = await SpriteSheet.loadIndexed(TILES_URL, this.palette, COLOR_BASE, { sort: 'none' });

            const waterBase = COLOR_BASE + tiles.colors.length;

            water = await SpriteSheet.loadIndexed(WATER_URL, this.palette, waterBase, { sort: 'none' });

            const duckBase = waterBase + water.colors.length;
            const ducks = await SpriteSheet.loadIndexed(DUCKS_URL, this.palette, duckBase, { sort: 'none' });
            const signBase = duckBase + ducks.colors.length;

            const sign = await SpriteSheet.loadIndexed(SIGN_URL, this.palette, signBase, { sort: 'none' });

            this.duckSheet = ducks.sheet;
            this.signSheet = sign.sheet;
        } catch (error) {
            console.error('[DuckPool] Failed to load the art:', error);

            return false;
        }

        // The background behind everything, in the free slot 1.
        this.palette.set(1, new Color32(12, 18, 28));

        BT.paletteSet(this.palette);

        // Both nine-slices tile: the border and the water keep their pattern at its real
        // size however big the pool gets. The tiles' center is one tile in the middle of
        // the 7x7 grid; everything around it is the three-tile border. srcRect is the
        // whole file.
        this.tiles = NineSlice.fromSheet(tiles.sheet, tiles.srcRect, TILES_CENTER, { edges: 'tile', center: 'tile' });
        this.water = NineSlice.fromSheet(water.sheet, water.srcRect, WATER_CENTER, { edges: 'tile', center: 'tile' });

        // Find the label from an earlier run (hot reload runs init() again) or make one,
        // and put it inside the band, on top of the canvas.
        this.readout = band.element.querySelector('output') ?? document.createElement('output');

        band.element.append(this.readout);

        this.styleReadout();

        // The size is already final before init(), so lay out from BT.displaySize now.
        // onDisplayResize() is only called for later changes.
        this.layout(BT.displaySize);

        this.spawnDucks();

        return true;
    }

    // Moves every duck one tick.
    update() {
        this.ticks++;

        for (const duck of this.ducks) {
            if (duck.state === DUCK_STATE.SWIM) {
                this.steer(duck);
            } else {
                this.strand(duck);
            }
        }

        // Moving can leave two ducks a little too close. Push every such pair apart,
        // twice over, so no two ducks ever overlap on screen.
        for (let pass = 0; pass < 2; pass++) {
            this.separate();
        }
    }

    // Draws the pool and the ducks.
    render() {
        BT.clear(1);

        // The tiles fill the whole game, and the water is drawn over the middle.
        BT.drawNineSlice(this.tiles, this.poolRect);
        BT.drawNineSlice(this.water, this.waterRect);

        // The sign on the pool floor goes before the ducks, so they swim over it. Its
        // size is read from the sheet every frame: saving a bigger or smaller sign.png
        // while the demo runs swaps the picture in, and it still lands in the middle.
        // Halving can leave half a pixel, and drawing needs whole pixels, so round down.
        const signSize = this.signSheet.size;

        this.signRect.set(0, 0, signSize.x, signSize.y);

        this.signPos.set(
            Math.floor((this.poolRect.width - signSize.x) / 2),
            Math.floor((this.poolRect.height - signSize.y) / 2),
        );

        BT.drawSprite(this.signSheet, this.signRect, this.signPos);

        // Ducks further down the screen are drawn last, so they overlap the ones behind
        // them. sort() puts the list in order in place, without making a new list.
        this.drawOrder.sort((a, b) => a.y - b.y);

        for (const duck of this.drawOrder) {
            this.drawDuck(duck);
        }
    }

    // Called by the engine after the band changed size and the engine has resized
    // itself. `size` is the new game size, the same as BT.displaySize.
    onDisplayResize(size) {
        this.layout(size);
    }

    // Everything worked out from the game size lives here, so the start (init) and every
    // resize do exactly the same thing.
    layout(size) {
        // Both edges of the pool moved by the same amount, but a duck's x is counted from
        // the left edge. So every duck moves by half the change in width - otherwise the
        // whole flock would jump sideways as the left edge slid under it. On the first
        // layout there is no old width yet, so nothing moves.
        const shift = this.poolRect.width > 0 ? (size.x - this.poolRect.width) / 2 : 0;

        // The pool is the whole game; the water sits inside the three-tile border.
        this.poolRect.set(0, 0, size.x, size.y);
        this.waterRect.set(BORDER, BORDER, size.x - BORDER * 2, size.y - BORDER * 2);

        for (const duck of this.ducks) {
            duck.x += shift;

            // A duck crossing to the far side picked that spot in the old pool, where it
            // may now be on the tiles. Forget it; the duck picks a new one if it needs
            // to.
            duck.goal = null;
            duck.wallTicks = 0;

            // Every duck is kept inside the game, so none ends up out of sight past an
            // edge - also one still on the tiles from an earlier shrink. A duck in the
            // water is already inside, so this leaves it where it is.
            duck.x = clamp(duck.x, DUCK_RADIUS, size.x - DUCK_RADIUS);
            duck.y = clamp(duck.y, DUCK_RADIUS, size.y - DUCK_RADIUS);

            // A duck the smaller pool left standing on the tiles gets squished.
            if (duck.state === DUCK_STATE.SWIM && !this.isInWater(duck)) {
                duck.state = DUCK_STATE.SQUISHED;
                duck.timer = SQUISH_TICKS;
            }
        }

        this.updateReadout(size);
    }

    // Drops the ducks into the water at random spots, each heading a random way.
    spawnDucks() {
        const w = this.waterRect;

        for (let i = 0; i < DUCK_COUNT; i++) {
            const duck = {
                x: BT.random.float(w.x + DUCK_RADIUS, w.x + w.width - DUCK_RADIUS),
                y: BT.random.float(w.y + DUCK_RADIUS, w.y + w.height - DUCK_RADIUS),
                vx: 0,
                vy: 0,
                heading: BT.random.float(0, Math.PI * 2),
                state: DUCK_STATE.SWIM,
                timer: 0, // ticks left squished
                wallTicks: 0, // ticks spent near a wall in a row
                goal: null, // the far-side spot a stuck duck is heading for
                goalTicks: 0,
                phase: BT.random.int(0, 32), // so the ducks do not all paddle in step
            };

            this.ducks.push(duck);
            this.drawOrder.push(duck);
        }

        // Random spots can land on top of each other. A few rounds of pushing apart
        // sorts that out before the first frame.
        for (let pass = 0; pass < 20; pass++) {
            this.separate();
        }
    }

    // One tick of swimming: add up the pushes, then move.
    steer(duck) {
        const w = this.waterRect;
        let fx = 0;
        let fy = 0;

        // Every nearby duck pushes this one away, harder the closer it is. That is what
        // makes the ducks spread out across all the water they have.
        for (const other of this.ducks) {
            if (other === duck || other.state !== DUCK_STATE.SWIM) {
                continue;
            }

            const dx = duck.x - other.x;
            const dy = duck.y - other.y;
            const distance = Math.hypot(dx, dy); // straight-line distance, Pythagoras

            if (distance > 0 && distance < PUSH_RANGE) {
                const push = PUSH_STRENGTH * (1 - distance / PUSH_RANGE);

                // dx / distance is the x part of a one-pixel arrow pointing away.
                fx += (dx / distance) * push;
                fy += (dy / distance) * push;
            }
        }

        // The walls push back gently as a duck gets close, so ducks turn before they hit.
        fx += this.wallPush(duck.x - w.x) - this.wallPush(w.x + w.width - duck.x);
        fy += this.wallPush(duck.y - w.y) - this.wallPush(w.y + w.height - duck.y);

        // Wander: the heading drifts by a small random amount every tick. gaussian()
        // gives mostly tiny turns and only now and then a sharp one, which looks like a
        // duck idly changing its mind. The Random Basics demo introduces gaussian().
        duck.heading += BT.random.gaussian(0, WANDER_SPREAD);

        fx += Math.cos(duck.heading) * WANDER_PUSH;
        fy += Math.sin(duck.heading) * WANDER_PUSH;

        // A duck that has hugged a wall too long swims for the far side.
        this.unstick(duck);

        if (duck.goal) {
            const gx = duck.goal.x - duck.x;
            const gy = duck.goal.y - duck.y;
            const distance = Math.hypot(gx, gy);

            duck.goalTicks--;

            if (distance < TILE || duck.goalTicks <= 0) {
                duck.goal = null;
            } else {
                fx += (gx / distance) * SEEK_STRENGTH;
                fy += (gy / distance) * SEEK_STRENGTH;
            }
        }

        // Add the pushes to the speed, let the water slow it a little, and cap it.
        duck.vx = (duck.vx + fx) * DAMPING;
        duck.vy = (duck.vy + fy) * DAMPING;

        const speed = Math.hypot(duck.vx, duck.vy);

        if (speed > MAX_SPEED) {
            duck.vx = (duck.vx / speed) * MAX_SPEED;
            duck.vy = (duck.vy / speed) * MAX_SPEED;
        }

        duck.x += duck.vx;
        duck.y += duck.vy;
        this.bounce(duck);
    }

    // How hard a wall `gap` pixels away pushes: nothing past WALL_RANGE, more when
    // closer.
    wallPush(gap) {
        return gap < WALL_RANGE ? WALL_STRENGTH * (1 - gap / WALL_RANGE) : 0;
    }

    // Keeps a duck in the water: if it went past an edge, put it back on the edge and
    // make that part of its speed point back into the water, like a ball off a wall.
    // Math.abs() drops the minus sign, so Math.abs(v) points right or down and
    // -Math.abs(v) left or up. A duck that was pushed over the edge by a neighbor but is
    // already swimming back in keeps going the way it was.
    bounce(duck) {
        const w = this.waterRect;
        const left = w.x + DUCK_RADIUS;
        const right = w.x + w.width - DUCK_RADIUS;
        const top = w.y + DUCK_RADIUS;
        const bottom = w.y + w.height - DUCK_RADIUS;

        if (duck.x < left) {
            duck.x = left;
            duck.vx = Math.abs(duck.vx);
        } else if (duck.x > right) {
            duck.x = right;
            duck.vx = -Math.abs(duck.vx);
        }

        if (duck.y < top) {
            duck.y = top;
            duck.vy = Math.abs(duck.vy);
        } else if (duck.y > bottom) {
            duck.y = bottom;
            duck.vy = -Math.abs(duck.vy);
        }
    }

    // Counts how long a duck has been near a wall. After STUCK_TICKS it picks a spot on
    // the opposite side - its position mirrored through the middle of the pool, plus a
    // little gaussian jitter - and heads there.
    unstick(duck) {
        const w = this.waterRect;
        const gap = Math.min(duck.x - w.x, w.x + w.width - duck.x, duck.y - w.y, w.y + w.height - duck.y);

        duck.wallTicks = gap < NEAR_WALL ? duck.wallTicks + 1 : 0;

        if (duck.wallTicks > STUCK_TICKS && !duck.goal) {
            duck.wallTicks = 0;
            duck.goalTicks = GOAL_TICKS;
            duck.goal = {
                x: clamp(
                    w.x * 2 + w.width - duck.x + BT.random.gaussian(0, 12),
                    w.x + NEAR_WALL,
                    w.x + w.width - NEAR_WALL,
                ),
                y: clamp(
                    w.y * 2 + w.height - duck.y + BT.random.gaussian(0, 12),
                    w.y + NEAR_WALL,
                    w.y + w.height - NEAR_WALL,
                ),
            };
        }
    }

    // One tick for a duck stranded on the tiles: sit squished for a moment, then waddle
    // to the nearest bit of water and start swimming again.
    strand(duck) {
        if (duck.state === DUCK_STATE.SQUISHED) {
            duck.timer--;

            if (duck.timer <= 0) {
                duck.state = DUCK_STATE.WADDLE;
            }

            return;
        }

        // The nearest spot a little way inside the water: the duck's own position,
        // pulled inside the water's edges.
        const w = this.waterRect;
        const inset = DUCK_RADIUS + 2;
        const tx = clamp(duck.x, w.x + inset, w.x + w.width - inset);
        const ty = clamp(duck.y, w.y + inset, w.y + w.height - inset);
        const dx = tx - duck.x;
        const dy = ty - duck.y;
        const distance = Math.hypot(dx, dy);

        // Remember which way it walks, so the picture faces the right way.
        duck.vx = dx;

        if (distance <= WADDLE_SPEED) {
            duck.x = tx;
            duck.y = ty;
            duck.vx = 0;
            duck.vy = 0;
            duck.state = DUCK_STATE.SWIM;

            return;
        }

        duck.x += (dx / distance) * WADDLE_SPEED;
        duck.y += (dy / distance) * WADDLE_SPEED;
    }

    // Pushes apart every pair of swimming ducks that are closer than MIN_GAP, each by
    // half the overlap, then keeps them both in the water.
    separate() {
        for (let i = 0; i < this.ducks.length; i++) {
            const a = this.ducks[i];

            for (let j = i + 1; j < this.ducks.length; j++) {
                const b = this.ducks[j];

                if (a.state !== DUCK_STATE.SWIM || b.state !== DUCK_STATE.SWIM) {
                    continue;
                }

                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const distance = Math.hypot(dx, dy);

                if (distance < MIN_GAP) {
                    // Two ducks on exactly the same spot have no "away" direction, so
                    // pick sideways.
                    const nx = distance > 0 ? dx / distance : 1;
                    const ny = distance > 0 ? dy / distance : 0;
                    const half = (MIN_GAP - distance) / 2;

                    a.x -= nx * half;
                    a.y -= ny * half;
                    b.x += nx * half;
                    b.y += ny * half;

                    this.bounce(a);
                    this.bounce(b);
                }
            }
        }
    }

    // Whether a duck's whole circle is inside the water.
    isInWater(duck) {
        const w = this.waterRect;

        return (
            duck.x >= w.x + DUCK_RADIUS &&
            duck.x <= w.x + w.width - DUCK_RADIUS &&
            duck.y >= w.y + DUCK_RADIUS &&
            duck.y <= w.y + w.height - DUCK_RADIUS
        );
    }

    // Draws one duck centered on its position, with the frame for what it is doing.
    drawDuck(duck) {
        let frame;

        if (duck.state === DUCK_STATE.SQUISHED) {
            frame = SQUISH_RECT;
        } else if (duck.state === DUCK_STATE.WADDLE) {
            // Swap step frames every 8 ticks.
            frame = WADDLE_RECTS[Math.floor(this.ticks / 8) % 2];
        } else {
            // Swap paddle frames every 16 ticks, each duck at its own moment.
            frame = SWIM_RECTS[Math.floor((this.ticks + duck.phase) / 16) % 2];
        }

        // The art faces right. A duck moving left gets the picture flipped sideways.
        this.spriteParams.flags = duck.vx < 0 ? BT.FLIP_H : 0;

        // The position is a fraction of a pixel; drawing needs whole pixels, so round it,
        // and move from the duck's middle to the picture's top-left corner.
        this.drawPos.set(
            Math.round(duck.x) - Math.floor(frame.width / 2),
            Math.round(duck.y) - Math.floor(frame.height / 2),
        );

        BT.drawSprite(this.duckSheet, frame, this.drawPos, this.spriteParams);
    }

    // The size label's look. It is a page element, so it is styled with CSS, like any
    // other part of a web page.
    styleReadout() {
        const style = this.readout.style;

        style.position = 'absolute';
        style.fontFamily = 'DepartureMono, monospace';
        style.color = '#33414a';
        style.pointerEvents = 'none'; // clicks go through to the page underneath
    }

    // Writes the current size into the label and places it over the tile border.
    updateReadout(size) {
        // The zoom, worked out from the canvas itself: how many page pixels wide it is,
        // divided by how many game pixels wide the game is.
        const canvas = document.getElementById('blit386-canvas');
        const scale = Math.round(canvas.clientWidth / size.x);

        this.readout.textContent = `${size.x} x ${size.y} at ${scale}x`;

        // A game pixel position times the zoom is a page pixel position. The label sits
        // one tile in from the left and fills the second row of tiles.
        this.readout.style.left = `${TILE * scale}px`;
        this.readout.style.top = `${TILE * scale}px`;
        this.readout.style.lineHeight = `${TILE * scale}px`;

        // The text must fit in one tile row: 11 page pixels where the row is taller,
        // the row's own height at 1x, where a tile is only 8 page pixels.
        this.readout.style.fontSize = `${Math.min(11, TILE * scale)}px`;
    }
}

bootstrap(Demo);
