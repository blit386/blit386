// {{projectName}} - a tiny BLIT386 game called "Catcher".
//
// Move the paddle to catch the blocks falling from the top.
// On a phone or tablet: drag or tap - the paddle centers under your finger.
// On a computer: move the mouse, or use the left and right arrow keys (or A and D).
// Catch one: +1 point. Miss one: lose a life. Run out of lives and the game starts over.
//
// Every BLIT386 game is one class with three required methods:
//   init()   - runs once at the start (we set up our colors here).
//   update() - runs about 60 times a second (we move things and check for catches here).
//   render() - runs about 60 times a second (we draw everything here).
//
// Plus optional hooks. This file uses testState(), which hands the score, lives, and positions to a play-tester as
// plain numbers (engine 1.8.0+). Three more you can add later: configure() for screen settings or to turn off the
// BLIT386 splash, onDisplayResize() for a screen that grows and shrinks with the window, and onHotReload() to keep
// score across init() edits while the Vite plugin hot-reloads (see the commented examples below).
//
// We do not write a configure() method, so we get the default screen: 320 by 240 pixels at 60 frames per second.
// Want to learn more? Read AGENTS.md or the docs/ folder at the top of your game folder.
//
// Testing tip: add `?seed=42` to the page address to get the same falling blocks every run, and open the browser
// console and type `BT.testState()` to see the score, lives, and positions as numbers.

import { bootstrap, BT, Color32, Rect2i, Vector2i } from 'blit386';

// Color slot numbers. We put real colors into these slots in init(), then draw using the numbers.
// Slot 0 is always transparent, so we start counting at 1.
const COLOR_BACKGROUND = 1;
const COLOR_PADDLE = 2;
const COLOR_ITEM = 3;
const COLOR_TEXT = 4;

// Pointer slots. The engine tracks four pointers at once, numbered 0 to 3 (more about them in update()).
// NO_SLOT means "no pointer is steering the paddle this step".
const POINTER_SLOTS = 4;
const NO_SLOT = -1;

// Sizes and speeds. These are the fun knobs to turn. Change a number, save, and watch what happens.
const PADDLE_WIDTH = 48;
const PADDLE_HEIGHT = 8;
const ITEM_SIZE = 10;
const PADDLE_SPEED = 3; // how many pixels the paddle moves each step
const ITEM_FALL_SPEED = 2; // how many pixels a block falls each step
const SPAWN_EVERY = 45; // a new block appears every this many steps (60 steps is about one second)
const STARTING_LIVES = 3;

// A snapshot of the game that a test (or an AI agent driving a browser) can read instead of guessing from pixels.
interface GameState {
    ticks: number;
    score: number;
    lives: number;
    paddle: { x: number; y: number; width: number; height: number };
    items: { x: number; y: number }[];
}

// Read `?seed=1234` from the page address. The same seed makes the blocks fall in the same places every run,
// which is how you replay a bug or give a test a fixed starting point. No seed means a different game every time.
function readSeed(): number | null {
    const raw = new URLSearchParams(window.location.search).get('seed');

    if (raw === null) {
        return null;
    }

    const seed = Number(raw);

    if (!Number.isSafeInteger(seed)) {
        console.warn(`[game] Ignoring ?seed=${raw}: it must be a whole number.`);

        return null;
    }

    return seed;
}

class Game {
    // How big the screen is. layout() sets the real size.
    screen: Vector2i = new Vector2i(320, 240);

    // The paddle's initial position.
    paddlePos: Vector2i = new Vector2i(0, 0);

    // The blocks falling right now. Each one is a Vector2i holding its top-left corner.
    items: Vector2i[] = [];

    // The player's score and lives.
    score: number = 0;
    lives: number = STARTING_LIVES;

    async init(): Promise<boolean> {
        // Remember the screen size so the game fits no matter how big it is (see layout() below).
        this.layout(BT.displaySize);

        // Make a palette (a numbered set of colors) and choose four colors.
        // Color32(red, green, blue) - each value goes from 0 (none) to 255 (full).
        const palette = BT.paletteCreate(16);

        palette.set(COLOR_BACKGROUND, new Color32(18, 22, 40)); // dark blue
        palette.set(COLOR_PADDLE, new Color32(90, 200, 160)); // teal
        palette.set(COLOR_ITEM, new Color32(240, 180, 70)); // warm yellow
        palette.set(COLOR_TEXT, new Color32(235, 240, 255)); // near white

        BT.paletteSet(palette);

        // Put the paddle in the middle. layout() already put it near the bottom.
        this.paddlePos.x = Math.floor((this.screen.x - PADDLE_WIDTH) / 2);

        // Out of the box, player 0 steers with WASD and the arrow keys belong to player 1.
        // This game has one player, so let both sets of keys move the paddle.
        BT.inputMap(0, BT.BTN_LEFT, 'KeyA', 'ArrowLeft');
        BT.inputMap(0, BT.BTN_RIGHT, 'KeyD', 'ArrowRight');

        const seed = readSeed();

        if (seed !== null) {
            BT.randomSeed(seed);
        }

        return true; // tell the engine that setup worked
    }

    // Everything that depends on the screen size lives here. init() calls it once at the start, and a game whose
    // screen changes size calls it again from onDisplayResize() (see the commented example near the bottom).
    // update() already keeps the paddle on the screen, so here we set its height and drop any falling block that a
    // narrower screen has left wholly past the right edge (nobody could catch it, so it should not cost a life).
    layout(size: Vector2i): void {
        this.screen = size;
        this.paddlePos.y = size.y - PADDLE_HEIGHT - 6;
        this.items = this.items.filter((item) => item.x < size.x);
    }

    update(): void {
        // BLIT386 supports two ways to move the paddle: pointer input (mouse and touch) and the keyboard.
        // The engine keeps four "pointer slots": slot 0 is the mouse, and slots 1, 2 and 3 are fingers (or a pen),
        // filled in the order they touch the screen. So on a phone your first finger is slot 1, not slot 0.
        // First we look for a slot that is pressing right now: a finger on the screen, or a held mouse button.
        let followSlot = NO_SLOT;
        for (let slot = 0; slot < POINTER_SLOTS; slot++) {
            // BT.isDown(BT.BTN_POINTER_A, slot) is true while that finger touches or that mouse button is held.
            if (BT.isDown(BT.BTN_POINTER_A, slot)) {
                followSlot = slot;
                break; // the first one we find wins, so a second finger does not fight the first
            }
        }

        // Nothing pressed? A mouse that just moved sideways over the game still steers. BT.pointerDelta(0) is how far
        // the mouse moved since the last step. A mouse resting still does not steer, so it never blocks the keys.
        if (followSlot === NO_SLOT && BT.isPointerActive(0) && BT.pointerDelta(0).x !== 0) {
            followSlot = 0;
        }

        if (followSlot !== NO_SLOT) {
            // BT.pointerPos(followSlot) returns a Vector2i: the exact pixel position of that pointer right now.
            // We want the CENTER of the paddle under the pointer, not its left edge.
            // Subtracting half the paddle width shifts it left so it is balanced around the cursor or finger.
            this.paddlePos.x = BT.pointerPos(followSlot).x - Math.floor(PADDLE_WIDTH / 2);
        } else {
            // No finger or button is down and the mouse is resting, so the arrow keys, A and D
            // (or a connected gamepad) move the paddle.
            // BT.isDown() is true for every frame the button is held down, not just the frame it was pressed.
            if (BT.isDown(BT.BTN_LEFT, 0)) {
                this.paddlePos.x -= PADDLE_SPEED;
            }

            if (BT.isDown(BT.BTN_RIGHT, 0)) {
                this.paddlePos.x += PADDLE_SPEED;
            }
        }

        // Keep the paddle on the screen no matter how it moved.
        const maxX = this.screen.x - PADDLE_WIDTH;

        if (this.paddlePos.x < 0) {
            this.paddlePos.x = 0;
        }

        if (this.paddlePos.x > maxX) {
            this.paddlePos.x = maxX;
        }

        // Every SPAWN_EVERY steps, drop a new block at a random spot along the top.
        if (BT.ticks % SPAWN_EVERY === 0) {
            // BT.random.int(n) picks a whole number from 0 up to (but not including) n. Unlike the browser's own random,
            // BT.random can be seeded: a `?seed=` in the address replays the exact same drops.
            const x = BT.random.int(this.screen.x - ITEM_SIZE);
            this.items.push(new Vector2i(x, -ITEM_SIZE));
        }

        // The paddle as a rectangle, used to check for catches.
        const paddleRect = new Rect2i(this.paddlePos.x, this.paddlePos.y, PADDLE_WIDTH, PADDLE_HEIGHT);

        // Move each block down, then decide: caught, missed, or still falling.
        const stillFalling: Vector2i[] = [];

        for (const item of this.items) {
            item.y += ITEM_FALL_SPEED;
            const itemRect = new Rect2i(item.x, item.y, ITEM_SIZE, ITEM_SIZE);

            if (paddleRect.isIntersecting(itemRect)) {
                this.score += 1; // the paddle touched it: caught
            } else if (item.y > this.screen.y) {
                this.lives -= 1; // it fell off the bottom: missed
            } else {
                stillFalling.push(item); // still on its way down
            }
        }

        this.items = stillFalling;

        // Out of lives? Start a fresh game.
        if (this.lives <= 0) {
            this.score = 0;
            this.lives = STARTING_LIVES;
            this.items = [];
        }
    }

    render(): void {
        // Paint the background first. This also erases last frame's drawing.
        BT.clear(COLOR_BACKGROUND);

        // Draw every falling block.
        for (const item of this.items) {
            BT.drawRectFill(new Rect2i(item.x, item.y, ITEM_SIZE, ITEM_SIZE), COLOR_ITEM);
        }

        // Draw the paddle.
        BT.drawRectFill(new Rect2i(this.paddlePos.x, this.paddlePos.y, PADDLE_WIDTH, PADDLE_HEIGHT), COLOR_PADDLE);

        // Show the score and lives in the top-left corner.
        BT.systemPrint(new Vector2i(6, 6), COLOR_TEXT, `Score ${this.score}`);
        BT.systemPrint(new Vector2i(6, 18), COLOR_TEXT, `Lives ${this.lives}`);
    }

    // The game as plain numbers, for a test or an AI agent that cannot read pixels. The engine never calls this on
    // its own: while the dev server runs, `BT.testState()` in the browser console (or `npx blit play`) reads it.
    // Add a field here when you want to check something new, for example `level: this.level`.
    testState(): GameState {
        return {
            ticks: BT.ticks,
            score: this.score,
            lives: this.lives,
            paddle: { x: this.paddlePos.x, y: this.paddlePos.y, width: PADDLE_WIDTH, height: PADDLE_HEIGHT },
            items: this.items.map((item) => ({ x: item.x, y: item.y })),
        };
    }

    // Optional hardware settings. Uncomment to change the screen size or speed, or to
    // turn off the BLIT386 splash that plays when you build your game for real.
    // Full detail: docs/basics.md
    //
    // configure() {
    //     return {
    //         displaySize: new Vector2i(320, 240),
    //         targetFPS: 60,
    //         isSplashEnabled: false,
    //     };
    // }

    // Want the game to fill a wide window instead (engine 1.10.0+)? Use this configure() INSTEAD of the one above,
    // not both, and uncomment onDisplayResize() too. The screen stays 240 pixels tall, and its width follows the
    // window, from 320 to 640 pixels. The engine calls onDisplayResize() after the window settles on a new size
    // (never at the start), and BT.displaySize already reads the new size by then. Your index.html already gives
    // the game a fixed height, which this mode needs.
    // Full detail: "Filling a wide space" in docs/basics.md
    //
    // configure() {
    //     return {
    //         responsiveDisplay: { height: 240, minWidth: 320, maxWidth: 640 },
    //     };
    // }
    //
    // onDisplayResize(size: Vector2i): void {
    //     this.layout(size);
    // }

    // Optional hot-reload hook (engine 1.4.0+). The blit386() Vite plugin calls this after a
    // save that re-runs init() (or after a method-only swap). Use the snapshot to keep score
    // and other fields when you tweak init(). Leave it commented until you need it.
    // Full detail: docs/hot-reload.md
    //
    // onHotReload(context: { reason: string; snapshot?: Record<string, unknown> }): void {
    //     // Only restore after a re-init (not after a method-only swap).
    //     if (context.reason !== 'reinit' || !context.snapshot) {
    //         return;
    //     }
    //     if (typeof context.snapshot.score === 'number') {
    //         this.score = context.snapshot.score;
    //     }
    //     if (typeof context.snapshot.lives === 'number') {
    //         this.lives = context.snapshot.lives;
    //     }
    // }
}

// Hand the Game class to BLIT386. It builds one game, runs init() once, then update() and render() about 60 times a second.
bootstrap(Game);
