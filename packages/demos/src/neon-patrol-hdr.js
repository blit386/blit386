/*

Neon Patrol HDR: a side-scrolling shooter whose shots outshine the city.
@description A side-scrolling shooter whose shots and sparks outshine white. Made for an HDR screen.
@pageTitle BLIT386 Demo – Neon Patrol HDR

Part of the BLIT386 demo series.

Prerequisites:
  - Basics: https://demos.blit386.dev/basics
  - Animation: https://demos.blit386.dev/animation
  - HDR Headroom: https://demos.blit386.dev/hdr-headroom

Live version: https://demos.blit386.dev/neon-patrol-hdr

Guides:
  - Palette: https://blit386.dev/docs/guides/palette#choosing-intensities

Reference:
  - Palette: https://blit386.dev/docs/api/palette#hdr-intensity
  - Core: https://blit386.dev/docs/api/core#hdr-canvas

---

WHAT YOU WILL SEE
-----------------

A ship patrolling a neon city at dusk. An autopilot plays until you take over. On an HDR
screen, shots, fresh sparks, hits on the boss, and the foes' blinking lights are brighter
than white. The sky, the sun, the city, the road, and the score are not.

The game started as a ChatGPT-generated (GPT-6.2) example for the blit386.dev homepage.

WHAT YOU WILL LEARN
-------------------

- isHDREnabled and palette.setIntensity(slot, number) in a real game.
- Choosing an intensity: high for white cores, low for colored glows.
- Switching a whole effect on and off by rewriting four palette slots.
- BT.isHDRActive for a message when the screen cannot show the effect.

WHY DO THE SHOTS HAVE THEIR OWN COLORS?
---------------------------------------

Intensity belongs to a palette slot, not to a shape. The boss's bolts are the same pink as
the neon on the roofs. If they shared a slot, boosting the bolts would boost half the city
too, and nothing would stand out.

So slots 18 to 21 hold copies of city colors, and only the glowing things use them.

WHY ARE THE WHITE CORES SO MUCH BRIGHTER?
-----------------------------------------

Every screen has a limit to how far past white it can go, and red, green, and blue each
stop there on their own. In a strongly boosted orange, red stops first while green keeps
rising, and the orange turns yellow. That is why the orange and pink glows stay near 2.5.

White has equal red, green, and blue, so it cannot change hue. The cores go to 8. A small
white core inside a modest colored glow reads as one very hot colored light.

WITHOUT AN HDR SCREEN
---------------------

The slots show their normal colors, and the game plays the same. In Safari on a Mac, the
glow can start out too dim until you switch to another app and back.

TRY THIS
--------

- Press H or tap the HDR button to compare the glow with the normal colors.
- Steer with Up and Down or W and S, and fire with Space or B. On a touch screen, tap to
  fire and drag to steer.
- Press M or tap the Sound button to mute the game.
- Drag the handles at the sides to make the screen wider or narrower.
- In HDR_SLOTS, raise the first intensity to 20, press H twice, and see it turn yellow.

*/

import { bootstrap, BT } from 'blit386';

import { makeClips, music, play, playPickup } from './shared/neon-patrol-audio.js';
import { box, CITY_COLORS, paintCity, paintSky, print, SLOT } from './shared/neon-patrol-city.js';
import { createResizeBand } from './shared/resize-band.js';
import { applyTheme, POINTER_SLOTS, THEME_OVERLAY_STYLE, ui, UI_ANCHORS } from './shared/ui.js';

/** @typedef {import('blit386').Palette} Palette */

// The HDR slots: copies of city colors that only the brightest things draw with.
const C_HDR_SHOT = 18; // orange glow of the player's shots
const C_HDR_CORE = 19; // white-hot centers, fresh sparks, the flash of a hit boss
const C_HDR_BOLT = 20; // pink glow of the boss's bolts
const C_HDR_LIGHT = 21; // blinking lights on foes and the boss

// Where each HDR slot gets its color, and how many times brighter than that color it is.
const HDR_SLOTS = [
    { slot: C_HDR_SHOT, source: SLOT.ORANGE, intensity: 2.5 },
    { slot: C_HDR_CORE, source: SLOT.WHITE, intensity: 8 },
    { slot: C_HDR_BOLT, source: SLOT.PINK, intensity: 2.5 },
    { slot: C_HDR_LIGHT, source: SLOT.WHITE, intensity: 3 },
];

// How far up and down the ship can fly, and its speed in pixels per tick.
const SHIP_MIN_Y = 26;
const SHIP_MAX_Y = 214;
const SHIP_SPEED = 2.7;

// How many ticks the ship stays safe after a hit.
const HIT_SHIELD_TICKS = 86;

// Every fifth wave is a boss.
const BOSS_WAVE_INTERVAL = 5;

// Both buttons share one width, so they do not move when their labels change.
const BUTTON_WIDTH = 70;
const BUTTON_GAP = 4;

// How wide the HDR note is, and how far above the bottom the sound note starts.
const HDR_NOTE_WIDTH = 132;
const SOUND_NOTE_OFFSET = 54;

// How long the Sound button ignores presses after sound unlocks: half a second.
const UNLOCK_GRACE_TICKS = 30;

// The game is as wide as the page allows. It measures the box around its canvas: the
// band, zoomed in up to 3 times, as long as the game fits the window's height.
const RESPONSIVE = { height: 240, minWidth: 240, maxWidth: 640 };
const ZOOM = Math.max(1, Math.min(3, Math.floor(window.innerHeight / RESPONSIVE.height)));

const band = createResizeBand(document.getElementById('blit386-canvas'), RESPONSIVE, ZOOM, RESPONSIVE.maxWidth);

// A finger dragged up or down steers the ship, so it must not also scroll the page.
band.element.style.touchAction = 'none';

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

// The game itself: its rules and its picture. Demo below adds the engine and controls.
class Patrol {
    // Starts a new game on a screen `width` pixels wide.
    start(width, isAuto = true) {
        Object.assign(this, {
            width,
            x: Math.floor(width * 0.16),
            y: 115,
            isAuto,
            time: 0,
            score: 0,
            lives: 3,
            wave: 0,
            kills: 0,
            boss: null,
            foes: [],
            shots: [],
            bolts: [],
            sparks: [],
            drops: [],

            // Countdowns in ticks. Zero or less means "not active".
            cooldownTicks: 0,
            shieldTicks: 0,
            guardTicks: 0,
            tripleTicks: 0,

            // When the last drop was collected, for its sound. -Infinity means "never".
            pickupTime: -Infinity,
        });

        this.spawnWave(0.55);
    }

    // Keeps everything at the same relative position when the screen changes width.
    resize(width) {
        const scale = width / this.width;

        for (const thing of [this, ...this.foes, ...this.shots, ...this.sparks, ...this.drops, ...this.bolts]) {
            thing.x *= scale;
        }

        this.width = width;
    }

    // Adds a boss or a group of five foes. `start` is where the group begins, as a
    // fraction of the screen's width: above 1 is off screen, to the right.
    spawnWave(start = 1.05) {
        const index = this.wave++;
        const baseY = 55 + ((index * 71 + 60) % 125);

        if (this.wave % BOSS_WAVE_INTERVAL === 0) {
            const hp = 24 + 4 * (this.wave / BOSS_WAVE_INTERVAL);

            this.boss = { isBoss: true, x: this.width + 40, y: 116, color: SLOT.PINK, age: 0, hp, maxHp: hp, flash: 0 };
            this.foes.push(this.boss);

            return;
        }

        for (let i = 0; i < 5; i++) {
            const y = clamp(baseY + [0, -42, 42, -21, 21][i], 39, 197);
            const color = [SLOT.CYAN, SLOT.PINK, SLOT.GREEN, SLOT.GOLD, SLOT.PURPLE][(index + i) % 5];

            this.foes.push({ x: this.width * start + i * 38, y, baseY: y, phase: i * 2, color });
        }
    }

    // Throws 24 sparks out of an explosion.
    burst(x, y, color) {
        play(this.clips.sparks);
        play(this.clips.explosion);

        for (let i = 0; i < 24; i++) {
            const angle = BT.random.float(0, 2 * Math.PI);
            const speed = BT.random.float(0.6, 3.2);

            this.sparks.push({
                x,
                y,
                velocityX: speed * Math.cos(angle),
                velocityY: speed * Math.sin(angle),
                life: BT.random.float(14, 29),
                color: [color, SLOT.GOLD, SLOT.WHITE][i % 3],
            });
        }
    }

    // Advances the game by one tick. `direction` is -1, 0, or 1. `touchY` is the height
    // of a finger to follow, or null. Any of the three ends the autopilot.
    step(direction, isFiring, touchY) {
        this.moveSparks();

        if (this.lives === 0) {
            if (isFiring) {
                this.start(this.width, false);
            }

            return;
        }

        if (direction !== 0 || isFiring || touchY !== null) {
            this.isAuto = false;
        }

        music(this.clips, this.time, this.boss !== null);
        this.moveDrops();

        this.time++;
        this.cooldownTicks--;
        this.shieldTicks--;

        this.moveFoes();
        this.moveBolts();

        if (this.lives === 0) {
            return;
        }

        this.moveShip(direction, isFiring, touchY);

        // Shots come before contact, so a foe shot down this tick cannot hurt the ship.
        this.moveShots();
        this.hitShip();

        this.foes = this.foes.filter((foe) => !foe.isDead && foe.x > -13);
        this.spawnWhenClear();
    }

    moveSparks() {
        this.sparks = this.sparks.filter((spark) => {
            spark.x += spark.velocityX;
            spark.y += spark.velocityY;
            spark.velocityY += 0.055; // gravity

            return --spark.life > 0;
        });
    }

    // Slides the drops left and gives the ship the ones it touches.
    moveDrops() {
        this.guardTicks--;
        this.tripleTicks--;

        this.drops = this.drops.filter((drop) => {
            drop.x -= 1.35;

            if (Math.abs(drop.x - this.x) >= 17 || Math.abs(drop.y - this.y) >= 15) {
                return drop.x > -10;
            }

            if (drop.isGuard) {
                this.guardTicks = 360;
            } else {
                this.tripleTicks = 540;
            }

            this.pickupTime = this.time;

            return false;
        });

        playPickup(this.clips, this.time - this.pickupTime);
    }

    // Foes ride a wave to the left, faster each time. The boss stays at the right.
    moveFoes() {
        const speed = Math.min(1.65, 0.85 + this.wave * 0.035);

        for (const foe of this.foes) {
            if (foe.isBoss) {
                this.moveBoss(foe);
                continue;
            }

            foe.x -= speed;
            foe.phase += 0.041;
            foe.y = foe.baseY + 13 * Math.sin(foe.phase);
        }
    }

    moveBoss(boss) {
        boss.x = Math.max(this.width - 52, boss.x - 1.6);
        boss.flash--;
        boss.y = 118 + 65 * Math.sin(++boss.age * 0.022);

        // Every 82 ticks, fire three bolts: one at the ship, one above it, and one below.
        if (boss.age % 82 === 65) {
            const muzzleX = boss.x - 36;
            const speedX = 2.15 + this.width / 480;
            const speedY = ((this.y - boss.y) * speedX) / (muzzleX - this.x);

            for (const spread of [-0.48, 0, 0.48]) {
                this.bolts.push({ x: muzzleX, y: boss.y, speedX, speedY: speedY + spread });
            }

            play(this.clips.bolt);
        }
    }

    moveBolts() {
        this.bolts = this.bolts.filter((bolt) => {
            bolt.x -= bolt.speedX;
            bolt.y += bolt.speedY;

            if (Math.abs(bolt.x - this.x) >= 12 || Math.abs(bolt.y - this.y) >= 8) {
                return bolt.x > 0 && bolt.y > 16 && bolt.y < 240;
            }

            // The autopilot never loses a life, so the demo can run forever.
            if (!this.isAuto && this.shieldTicks <= 0 && this.guardTicks <= 0) {
                this.shieldTicks = HIT_SHIELD_TICKS;
                this.lives--;
                this.burst(this.x, this.y, SLOT.ORANGE);
            }

            return false;
        });
    }

    // Steers and fires, from the player's input or from the autopilot.
    moveShip(direction, isFiring, touchY) {
        let moveY = direction * SHIP_SPEED;
        let wantsToFire = isFiring;

        if (touchY !== null && direction === 0) {
            moveY = clamp(touchY - this.y, -SHIP_SPEED, SHIP_SPEED);
        }

        if (this.isAuto) {
            const target = this.foes.find((foe) => foe.x > this.x + 15);

            moveY = clamp(this.autopilotY(target) - this.y, -SHIP_SPEED, SHIP_SPEED);
            wantsToFire = target !== undefined && Math.abs(target.y - this.y) < 9 && this.cooldownTicks <= 0;
        }

        this.y = clamp(this.y + moveY, SHIP_MIN_Y, SHIP_MAX_Y);

        if (wantsToFire) {
            for (const speedY of this.tripleTicks > 0 ? [-0.55, 0, 0.55] : [0]) {
                this.shots.push({ x: this.x + 12, y: this.y, speedY });
            }

            play(this.clips.shot);
            this.cooldownTicks = 10;
        }
    }

    // Where the autopilot wants to be: level with its target, or away from a threat.
    autopilotY(target) {
        const threat = [...this.bolts, ...this.foes].find(
            (thing) => Math.abs(thing.x - this.x) < 42 && Math.abs(thing.y - this.y) < 24,
        );

        if (threat) {
            return threat.y + (threat.y > 110 ? -38 : 38);
        }

        return target ? target.y : 110;
    }

    moveShots() {
        this.shots = this.shots.filter((shot) => {
            shot.x += 5;
            shot.y += shot.speedY;

            const foe = this.foes.find(
                ({ isDead, isBoss, x, y }) =>
                    !isDead && Math.abs(x - shot.x) < (isBoss ? 39 : 14) && Math.abs(y - shot.y) < (isBoss ? 18 : 7),
            );

            if (!foe) {
                return shot.x < this.width + 5;
            }

            if (foe.isBoss) {
                this.hitBoss(foe);
            } else {
                this.defeatFoe(foe);
            }

            return false;
        });
    }

    hitBoss(boss) {
        boss.flash = 4;

        if (--boss.hp > 0) {
            play(this.clips.hit);

            return;
        }

        for (let i = -2; i <= 2; i++) {
            this.burst(boss.x + i * 16, boss.y + 12 * Math.sin(i * 2), i % 2 ? SLOT.PINK : SLOT.CYAN);
        }

        boss.isDead = true;
        this.boss = null;
        this.bolts = [];
        this.score += 2000;
        play(this.clips.defeat);
    }

    defeatFoe(foe) {
        this.burst(foe.x, foe.y, foe.color);
        foe.isDead = true;
        this.score += 100;

        // Every third foe leaves something behind: a triple shot or a guard, in turns.
        if (++this.kills % 3 === 1) {
            this.drops.push({ x: foe.x, y: foe.y, isGuard: this.kills % 6 === 4 });
        }
    }

    // A foe that touches the ship explodes and costs a life. The autopilot jumps aside.
    hitShip() {
        for (const foe of this.foes) {
            const isTouching = Math.abs(foe.x - this.x) <= 17 && Math.abs(foe.y - this.y) <= 10;

            if (foe.isDead || this.shieldTicks > 0 || !isTouching) {
                continue;
            }

            if (this.isAuto) {
                this.y = clamp(foe.y + (foe.y > 110 ? -24 : 24), SHIP_MIN_Y, SHIP_MAX_Y);
                continue;
            }

            this.burst(foe.x, foe.y, foe.color);
            foe.isDead = true;
            this.shieldTicks = HIT_SHIELD_TICKS;

            if (this.guardTicks <= 0 && --this.lives === 0) {
                this.burst(this.x, this.y, SLOT.ORANGE);
            }
        }
    }

    // Sends the next wave when the last foe is far enough in. A boss arrives alone.
    spawnWhenClear() {
        const isBossNext = (this.wave + 1) % BOSS_WAVE_INTERVAL === 0;
        const hasRoom = this.boss === null && !isBossNext && this.foes.at(-1)?.x < this.width - 205;

        if (this.foes.length === 0 || hasRoom) {
            this.spawnWave();
        }
    }

    // Draws from back to front. Only the methods marked HDR use the boosted slots.
    paint() {
        paintSky(this.width, this.time);
        paintCity(this.width, this.time);

        for (const foe of this.foes) {
            if (foe.isBoss) {
                this.paintBoss(foe);
            } else {
                this.paintFoe(foe);
            }
        }

        this.paintProjectiles();
        this.paintDrops();
        this.paintShip();
        this.paintSparks();
        this.paintHud();
    }

    paintFoe({ x, y, color }) {
        box(x - 6, y - 5, 12, 10, SLOT.INK);
        box(x - 10, y - 2, 20, 6, SLOT.INK);
        box(x - 4, y - 7, 8, 2, color);
        box(x - 6, y - 5, 12, 4, color);
        box(x - 3, y - 6, 3, 2, SLOT.WHITE);
        box(x - 9, y - 2, 18, 2, SLOT.WHITE);
        box(x - 11, y, 22, 3, color);
        box(x - 7, y + 4, 14, 1, color);

        // HDR: three lights that take turns.
        for (let i = -1; i <= 1; i++) {
            box(x + i * 6 - 1, y + 1, 3, 2, (Math.floor(this.time / 6) + i) % 3 ? SLOT.INK : C_HDR_LIGHT);
        }
    }

    paintBoss({ x, y, flash, hp, maxHp }) {
        // HDR: for a moment after a hit, the boss's trim is as bright as a shot's core.
        const trim = flash > 0 ? C_HDR_CORE : SLOT.PINK;

        box(x - 17, y - 24, 34, 8, SLOT.PURPLE);
        box(x - 12, y - 27, 24, 4, SLOT.CYAN);
        box(x - 27, y - 18, 54, 34, SLOT.INK);
        box(x - 35, y - 12, 70, 23, SLOT.VIOLET);
        box(x - 41, y - 6, 82, 13, SLOT.INK);
        box(x - 40, y - 6, 80, 2, trim);
        box(x - 34, y + 7, 68, 3, trim);
        box(x - 23, y + 14, 46, 3, SLOT.CYAN);

        // HDR: lights that chase each other across the hull.
        for (let i = -3; i <= 3; i++) {
            box(x + i * 10 - 3, y - 2, 6, 5, (Math.floor(this.time / 5) + i) % 3 ? SLOT.PURPLE : C_HDR_LIGHT);
        }

        for (const side of [-1, 1]) {
            box(x + side * 18 - 4, y + 17, 8, 4, SLOT.PINK);
            box(x + side * 18 - 2, y + 21, 4, 3 + (this.time % 4), SLOT.GOLD);
        }

        box(x - 14, y - 15, 28, 6, trim);
        box(x - 9, y - 14, 18, 3, SLOT.WHITE);

        // The health bar belongs to the HUD, so it does not glow.
        box(this.width / 2 - 51, 19, 102, 6, SLOT.INK);
        box(this.width / 2 - 50, 20, Math.ceil((100 * hp) / maxHp), 4, SLOT.PINK);
    }

    // HDR: shots and bolts are a colored glow with a much brighter white core.
    paintProjectiles() {
        for (const { x, y } of this.shots) {
            box(x - 6, y - 1, 10, 3, C_HDR_SHOT);
            box(x - 3, y, 9, 1, C_HDR_CORE);
        }

        for (const { x, y } of this.bolts) {
            box(x - 3, y - 3, 7, 7, C_HDR_BOLT);
            box(x - 1, y - 1, 3, 3, C_HDR_CORE);
        }
    }

    paintDrops() {
        for (const { x, y, isGuard } of this.drops) {
            const slot = isGuard ? SLOT.CYAN : SLOT.GREEN;

            box(x - 7, y - 7, 15, 15, slot);
            box(x - 6, y - 6, 13, 13, SLOT.INK);
            print(x, y - 4, slot, isGuard ? 'S' : '3', true);
        }
    }

    paintShip() {
        const { x, y, time, guardTicks, tripleTicks } = this;

        // A ring around the ship, and a bar under the score, while the guard lasts.
        if (guardTicks > 0) {
            for (let i = 0; i < 48; i++) {
                box(x + 18 * Math.cos(i * 0.131), y + 15 * Math.sin(i * 0.131), 2, 2, SLOT.CYAN);
            }

            box(5, 20, Math.ceil(guardTicks / 9), 3, SLOT.CYAN);
        }

        if (tripleTicks > 0) {
            box(5, 25, Math.ceil(tripleTicks / 13.5), 3, SLOT.GREEN);
        }

        // Right after a hit the ship blinks, to show that it cannot be hit again yet.
        if (this.lives === 0 || (this.shieldTicks > 0 && time % 6 >= 4)) {
            return;
        }

        box(x - 19 - (time % 5), y - 1, 13 + (time % 5), 3, SLOT.ORANGE);
        box(x - 15, y, 9, 1, SLOT.GOLD);

        for (let i = 0; i < 6; i++) {
            box(x - 11 + i, y - 8 + i, 3 + i, 2, SLOT.ORANGE);
        }

        box(x - 3, y - 5, 8, 4, SLOT.INK);
        box(x - 2, y - 4, 6, 3, SLOT.CYAN);
        box(x - 10, y - 2, 19, 6, SLOT.ORANGE);
        box(x - 7, y - 2, 16, 2, SLOT.GOLD);
        box(x + 4, y, 10, 2, SLOT.WHITE);
        box(x - 10, y, 13, 2, SLOT.WHITE);

        for (let i = 0; i < 6; i++) {
            box(x - 3 - i, y + 2 + i, 9 - i, 1, i ? SLOT.ORANGE : SLOT.GOLD);
        }
    }

    // HDR: a long-lived spark starts white-hot, then cools to its normal color.
    paintSparks() {
        for (const { x, y, life, color } of this.sparks) {
            box(x, y, life > 12 ? 3 : 1, 2, life > 20 ? C_HDR_CORE : color);
        }
    }

    // The score, the wave, and the lives, drawn last so that no spark covers them.
    paintHud() {
        const { width } = this;
        const mode = this.isAuto ? 'AUTO' : `WAVE ${this.wave}`;
        const status = this.boss ? `BOSS ${this.wave}` : mode;

        box(0, 0, width, 17, SLOT.INK);
        box(0, 16, width, 1, SLOT.VIOLET);
        print(6, 5, SLOT.CYAN, 'SCORE');
        print(42, 5, SLOT.WHITE, String(this.score).padStart(6, '0'));
        print(width / 2, 5, this.isAuto ? SLOT.GOLD : SLOT.GREEN, status, true);

        for (let i = 0; i < 3; i++) {
            box(width - 42 + i * 12, 6, 9, 5, i < this.lives ? SLOT.ORANGE : SLOT.VIOLET);
        }

        if (this.lives === 0) {
            box(width / 2 - 92, 96, 184, 47, SLOT.PINK);
            box(width / 2 - 91, 97, 182, 45, SLOT.INK);
            print(width / 2, 106, SLOT.GOLD, 'GAME OVER', true);
            print(width / 2, 124, SLOT.WHITE, 'TAP, SPACE OR B TO RETRY', true);
        }
    }
}

// Connects the game to the engine: palette, input, and the two buttons.
class Demo extends Patrol {
    /** @type {Palette | null} */
    palette = null;

    // Whether the HDR slots use their own intensities. The HDR button flips it.
    isHdrOn = true;

    // For each pointer: did its current press start on a button? Such a press never
    // steers or fires, even if the finger slides off the button before it lifts.
    isPointerOnUi = new Array(POINTER_SLOTS).fill(false);

    // The last tick on which the browser still blocked sound.
    lockedTick = -Infinity;

    configure() {
        return {
            isHDREnabled: true,
            responsiveDisplay: RESPONSIVE,
            keyboardLayout: 'single',
            overlayStyle: THEME_OVERLAY_STYLE,
        };
    }

    async init() {
        this.clips = await makeClips();

        this.palette = BT.paletteCreate(256);
        this.palette.fillBlock(SLOT.NIGHT, CITY_COLORS, (color) => color);

        for (const { slot, source } of HDR_SLOTS) {
            this.palette.set(slot, this.palette.get(source));
        }

        this.applyIntensities();
        applyTheme(this.palette);
        BT.paletteSet(this.palette);

        this.start(BT.displaySize.x);

        return true;
    }

    update() {
        ui.tick();

        if (!BT.isAudioUnlocked) {
            this.lockedTick = BT.ticks;
        }

        const direction = Number(BT.isDown(BT.BTN_DOWN, 0)) - Number(BT.isDown(BT.BTN_UP, 0));
        let isFiring = BT.isPressed(BT.BTN_A, 0);
        let touchY = null;

        for (let i = 0; i < POINTER_SLOTS; i++) {
            const { x, y } = BT.pointerPos(i);
            const isPressed = BT.isPressed(BT.BTN_POINTER_A, i);

            if (isPressed) {
                this.isPointerOnUi[i] = ui.overWidget(x, y);
            }

            if (this.isPointerOnUi[i]) {
                continue;
            }

            isFiring ||= isPressed;

            if (touchY === null && BT.isDown(BT.BTN_POINTER_A, i)) {
                touchY = y;
            }
        }

        this.step(direction, isFiring, touchY);
    }

    render() {
        BT.clear(SLOT.NIGHT);
        this.paint();
        this.renderControls();
    }

    // The engine calls this when the window or the drag handles change the game's width.
    onDisplayResize(size) {
        this.resize(size.x);
    }

    // Both buttons sit at the bottom right, clear of the overlay's icon at bottom left.
    renderControls() {
        const soundX = BT.displaySize.x - BUTTON_GAP - BUTTON_WIDTH;

        if (!BT.isAudioUnlocked) {
            ui.begin(UI_ANCHORS.BOTTOM_RIGHT, { y: BT.displaySize.y - SOUND_NOTE_OFFSET });
            ui.panel();
            ui.audioUnlockHint({ text: 'Click or press a key for sound' });
            ui.end();
        }

        if (BT.isHDRActive) {
            ui.begin(UI_ANCHORS.BOTTOM_RIGHT, { x: soundX - BUTTON_GAP - BUTTON_WIDTH, pad: 0 });

            if (ui.button(this.isHdrOn ? 'HDR on' : 'HDR off', { id: 'hdr', key: 'KeyH', width: BUTTON_WIDTH })) {
                this.isHdrOn = !this.isHdrOn;
                this.applyIntensities();
            }

            ui.end();
        } else {
            ui.begin(UI_ANCHORS.BOTTOM_RIGHT, { x: soundX - BUTTON_GAP - HDR_NOTE_WIDTH, width: HDR_NOTE_WIDTH });
            ui.panel();
            ui.label('Needs an HDR screen', { color: 'warm' });
            ui.end();
        }

        const isMuted = BT.isAudioMuted('main');
        const label = isMuted ? 'Sound off' : 'Sound on';

        ui.begin(UI_ANCHORS.BOTTOM_RIGHT, { pad: 0 });

        const isClicked = ui.button(label, { id: 'sound', key: 'KeyM', width: BUTTON_WIDTH });

        // The first press turns sound on. If it lands here, it must not mute it too.
        if (isClicked && BT.ticks - this.lockedTick > UNLOCK_GRACE_TICKS) {
            BT.audioMuteSet('main', !isMuted);
        }

        ui.end();
    }

    // The whole HDR effect is these four palette slots. No drawing code changes with it.
    applyIntensities() {
        for (const { slot, intensity } of HDR_SLOTS) {
            this.palette.setIntensity(slot, this.isHdrOn ? intensity : 1);
        }
    }

    // Lets a browser test read the game without looking at pixels.
    testState() {
        return {
            isAuto: this.isAuto,
            isMuted: BT.isAudioMuted('main'),
            isHdrOn: this.isHdrOn,
            isHDRActive: BT.isHDRActive,
            intensities: HDR_SLOTS.map(({ slot }) => this.palette?.getIntensity(slot) ?? null),
            wave: this.wave,
            shots: this.shots.length,
        };
    }
}

bootstrap(Demo);
