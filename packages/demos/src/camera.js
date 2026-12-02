/*

Camera: scroll a view across a world larger than the screen.
@description Scroll a camera over a world larger than the screen, then reset it so the HUD and mini-map stay put.

Part of the BLIT386 demo series.

Prerequisites:
  - Basics: https://demos.blit386.dev/basics
  - Primitives: https://demos.blit386.dev/primitives

Live version: https://demos.blit386.dev/camera

Guides:
  - Game Loop: https://blit386.dev/docs/guides/game-loop#smoothing-motion-between-updates
  - Overlay: https://blit386.dev/docs/guides/overlay#custom-rows
  - Random: https://blit386.dev/docs/guides/random#deterministic-by-default

Reference:
  - Camera: https://blit386.dev/docs/api/camera
  - Game Loop: https://blit386.dev/docs/api/game-loop#interpolating-render-state-with-renderalpha
  - Overlay: https://blit386.dev/docs/api/overlay#palette-grid-sizing
  - Random: https://blit386.dev/docs/api/random#spatial-helpers

---

WHAT YOU WILL SEE
-----------------

An 800x600 pixel world seen through a 320x240 screen. The ground is sky blue with green
grid lines every 40 pixels and a red rectangle around the world's edge. Scattered over it
are 50 trees (brown trunk, green canopy with a darker outline), 20 buildings in random
blue-gray tints with pale-yellow windows, and one 16x16 red square - the "player" - that
never moves from world position (400, 300). The camera drifts on its own along a looping
wave path, so the whole world slides around under the screen. The path swings past the
world's edges, so the view stops and waits at each edge until the path turns back.

A UI kit panel in the top-left corner shows the camera position and the world size. A
mini-map in the bottom-right corner shows the whole world at once: a dot per building, a
yellow box for the part of the world the screen is showing, and a tiny red square for the
player. The engine overlay gets two custom rows (camera position and world size), a
palette grid, and the timing chart.

WHAT YOU WILL LEARN
-------------------

- BT.cameraSet(offset) shifts every later draw call by that offset, so world coordinates
  land in the right place on screen. BT.cameraReset() switches back to plain screen
  coordinates for the HUD.
- BT.cameraClamp(pos, worldSize, viewSize) keeps the camera from looking past the world's
  edges.
- Smooth scrolling between ticks: remember the camera position from the start of
  update(), then blend it toward the new one in render() using BT.renderAlpha.
- Placing things at random with BT.random.int(), BT.random.pointInRange(), and
  BT.random.insideRect().
- Giving each building its own palette slot with palette.set(), so draw calls pass a slot
  number instead of a color.
- Reusing a few Vector2i and Rect2i objects instead of creating new ones every frame.
- Custom overlay rows via overlayRows(), plus configure() flags for the overlay palette
  grid and timing chart.

HOW THE CAMERA WORKS
--------------------

Imagine looking through a window: the window does not move, but you can shift which part
of the outside world you see through it. That is what a camera does in a game. Here the
camera is just an offset - how far the view has scrolled to the right and down from the
world's top-left corner. A camera X of 200 means the left edge of the screen shows world
pixel column 200, so the world appears to have slid 200 pixels to the left.

update() moves the camera along a smooth looping path built from sine and cosine (a
Lissajous curve) and clamps it to the world. render() applies the blended offset with
BT.cameraSet(), draws the world, calls BT.cameraReset(), and then draws the panel and
mini-map in screen coordinates so they stay put.

TRY THIS
--------

- Press the backquote key (`) to open the engine overlay. Two custom rows repeat the
  camera position and world size, and a palette grid shows 32 swatches per row, 2 rows at
  a time - scroll the wheel over the grid to browse the rest of the 256 slots.
- Watch the yellow box on the mini-map: it traces the same path the view takes.

*/

import { bootstrap, BT, Color32, Rect2i, Vector2i } from 'blit386';

import { applyTheme, ui, UI_ANCHORS } from './shared/ui.js';

/** @typedef {import('blit386').Palette} Palette */

// Every color in this demo is pre-registered in a numbered palette slot. Slot 0 is always
// transparent, so custom colors start at 1. Static colors (fixed forever) live here; the
// 20 random building colors are added later. The title panel and the mini-map frame use
// the shared UI kit theme instead, which applyTheme() installs into slots 240-251.
const C_SKY = 2; // sky blue: screen background
const C_GRID = 3; // medium green: grid lines on the ground
const C_WORLD_BORDER = 4; // red: rectangle around the entire world boundary
const C_TRUNK = 5; // brown: tree trunk
const C_FOLIAGE = 6; // dark green: tree foliage fill
const C_FOLIAGE_OUTLINE = 7; // darker green: tree foliage outline
const C_BUILDING_OUTLINE = 8; // very dark gray: building border
const C_WINDOW = 9; // pale yellow (semi-transparent): building windows
const C_PLAYER = 10; // salmon red: player square fill
const C_PLAYER_OUTLINE = 11; // darker red: player square border
const C_BUILDING_DOT = 16; // blue-gray: building dot on the mini-map
const C_VIEWPORT = 17; // yellow: viewport rectangle on the mini-map
const C_OVERLAY_BAR = 40; // semi-transparent bar behind overlay custom rows
const C_OVERLAY_TEXT = 41; // light gray text for camera position in the overlay
const C_OVERLAY_AMBER = 42; // amber accent for world size in the overlay
const C_OVERLAY_GAP = 43; // gray: gap between overlay rows

// Each of the 20 buildings gets its own randomly chosen color stored at slots 20-39.
const C_BUILDING_BASE = 20; // building 0 is at slot 20, building 1 at 21, and so on

// A procedurally generated city seen through an auto-scrolling camera. Buildings and
// trees are placed at random once in init(); after that only the camera moves.
class Demo {
    // The total size of the game world in pixels. The screen is only 320x240, but the
    // world is much bigger.
    worldWidth = 800;
    worldHeight = 600;

    // Where the camera is currently looking, in world coordinates. (0, 0) means the
    // top-left corner of the world is visible.
    cameraPos = new Vector2i(0, 0);

    // Where the camera was at the start of the most recent update() tick, before that
    // tick's sine/cosine math moved it. render() blends between cameraPrevPos and
    // cameraPos using BT.renderAlpha, so the camera pans smoothly between ticks instead
    // of jumping - see the Game Loop guide linked in the header.
    cameraPrevPos = new Vector2i(0, 0);

    // Reused every render() call for the blended camera position, so no new Vector2i is
    // allocated per frame.
    cameraRenderPos = new Vector2i(0, 0);

    // A stationary red square called the "player" - it stays in place while the camera
    // moves around it.
    playerPos = new Vector2i(400, 300);

    // The randomly generated world objects. Each building has a position, a size, and a
    // palette slot number (colorIndex). Each tree just has a position.
    buildings = [];
    trees = [];

    // The palette holds all the colors this demo uses.
    /** @type {Palette | null} */
    palette = null;

    // Reused every frame for the engine overlay (camera position and world size). This keeps
    // one array and updates the text strings in place, so nothing new is allocated on each
    // screen refresh.
    overlayRowData = [
        { leftText: 'Camera (0, 0)', textPaletteIndex: C_OVERLAY_TEXT },
        { leftText: 'World 800x600', textPaletteIndex: C_OVERLAY_AMBER },
    ];

    // Scratch objects reused every frame instead of creating new ones in the draw loop.
    // Reusing objects is faster because the browser does not have to clean up old ones.
    tempVec1 = new Vector2i(0, 0);
    tempVec2 = new Vector2i(0, 0);
    tempRect = new Rect2i(0, 0, 0, 0);
    worldSize = new Vector2i(800, 600); // matches worldWidth/worldHeight above

    // Called once before init(). Turns on the overlay's palette grid (32 swatches per
    // row, 2 rows visible at a time - scroll the band to browse the rest of the 256
    // slots) and the timing chart, and picks palette slots for the overlay bars and text.
    configure() {
        return {
            isOverlayPaletteEnabled: true,
            overlayPaletteColumns: 32,
            overlayPaletteRowsVisible: 2,

            overlayStyle: {
                barPaletteIndex: C_OVERLAY_BAR,
                textPaletteIndex: C_OVERLAY_TEXT,
                gapPaletteIndex: C_OVERLAY_GAP,
            },

            isOverlayTimingChartEnabled: true,

            overlayTimingChartStyle: {
                updateBarPaletteIndex: C_OVERLAY_TEXT,
                renderBarPaletteIndex: C_OVERLAY_AMBER,
                warningPaletteIndex: C_OVERLAY_AMBER,
                errorPaletteIndex: C_OVERLAY_AMBER,
                tagPaletteIndex: C_OVERLAY_TEXT,
            },
        };
    }

    // Runs once when the demo starts. Sets up the palette and generates random buildings
    // and trees to fill the world.
    async init() {
        // Think of a palette like an artist choosing paint colors before painting. Every
        // color the demo might draw with gets a numbered slot. The static colors go in first;
        // the 20 random building colors are added when the buildings are generated.
        this.palette = BT.paletteCreate(256);

        // Static colors - the same every time the demo runs. Each slot's role is
        // described on its C_* constant at the top of the file.
        this.palette.set(C_SKY, new Color32(135, 206, 235));
        this.palette.set(C_GRID, new Color32(100, 180, 100));
        this.palette.set(C_WORLD_BORDER, new Color32(255, 0, 0));
        this.palette.set(C_TRUNK, new Color32(101, 67, 33));
        this.palette.set(C_FOLIAGE, new Color32(34, 139, 34));
        this.palette.set(C_FOLIAGE_OUTLINE, new Color32(20, 100, 20));
        this.palette.set(C_BUILDING_OUTLINE, new Color32(50, 50, 50));
        this.palette.set(C_WINDOW, new Color32(255, 255, 200, 200));
        this.palette.set(C_PLAYER, new Color32(255, 100, 100));
        this.palette.set(C_PLAYER_OUTLINE, new Color32(200, 50, 50));
        this.palette.set(C_BUILDING_DOT, new Color32(150, 150, 200));
        this.palette.set(C_VIEWPORT, new Color32(255, 255, 0));

        // Overlay colors (must match configure().overlayStyle and overlayRowData).
        this.palette.set(C_OVERLAY_BAR, new Color32(0, 0, 0, 200));
        this.palette.set(C_OVERLAY_TEXT, new Color32(200, 200, 200));
        this.palette.set(C_OVERLAY_AMBER, new Color32(220, 180, 60));
        this.palette.set(C_OVERLAY_GAP, new Color32(48, 48, 48));

        // Install the shared UI kit theme. applyTheme() writes twelve UI colors into high
        // palette slots (240-251), far above this demo's scene slots (2-43), so the kit's
        // panels and text never borrow a scene color.
        applyTheme(this.palette);

        // Tell the engine "use this palette from now on."
        BT.paletteSet(this.palette);

        // Generate buildings after the palette is set up: generateBuildings() adds 20
        // random colors to the palette (slots 20-39) and stores the slot number on each
        // building instead of a Color32 object.
        this.generateBuildings();
        this.generateTrees();

        return true;
    }

    // Runs at a fixed rate (60 times per second) to move the camera along a smooth,
    // wave-like path through the world. In a real game you would move the camera based on
    // player input instead.
    update() {
        // Remember where the camera was before this tick's math moves it, so render() has
        // an "old" and a "new" position to blend between.
        this.cameraPrevPos.set(this.cameraPos.x, this.cameraPos.y);

        // t grows slowly each tick and drives the wave motion. Multiplying the tick count
        // by 0.02 keeps the movement nice and slow.
        const t = BT.ticks * 0.02;

        // Math.sin and Math.cos produce values between -1 and +1. Multiplying by 300
        // and 230 turns those into pixel distances; adding 240 and 180 centers the path
        // on the middle of the camera's legal range (0-480 across, 0-360 down). The
        // swing is wider than that range on purpose, so the path overshoots every edge.
        this.cameraPos.x = Math.floor(240 + Math.sin(t) * 300);
        this.cameraPos.y = Math.floor(180 + Math.cos(t * 0.7) * 230);

        // Make sure the camera does not scroll past the edges of the world. The largest
        // allowed X is worldWidth minus the screen width, so the screen never shows empty
        // space beyond the world's right boundary. Because the path above overshoots,
        // you can watch the clamp work: the view pauses at each edge of the world until
        // the path swings back inside.
        this.cameraPos = BT.cameraClamp(this.cameraPos, this.worldSize, BT.displaySize);

        // BT.cameraSet() happens in render(), using a position blended between
        // cameraPrevPos and cameraPos.
    }

    // Runs once per screen refresh to draw the world and then the HUD. Anything drawn
    // before BT.cameraReset() is shifted by the camera; anything drawn after it is in
    // plain screen coordinates.
    render() {
        // Clear the screen to sky blue.
        BT.clear(C_SKY);

        // Blend cameraPrevPos toward cameraPos by BT.renderAlpha - a fraction from 0 (a
        // tick just finished) to just under 1 (the next tick is about to happen) - so the
        // camera's on-screen position matches this exact render moment instead of only
        // its last-tick position. Set it here, right before any world drawing, so every
        // draw call this frame uses the same smoothed offset.
        this.cameraRenderPos.set(
            Math.floor(this.cameraPrevPos.x + (this.cameraPos.x - this.cameraPrevPos.x) * BT.renderAlpha),
            Math.floor(this.cameraPrevPos.y + (this.cameraPos.y - this.cameraPrevPos.y) * BT.renderAlpha),
        );

        BT.cameraSet(this.cameraRenderPos);

        // Draw all the world content (grid, trees, buildings, player). These are shifted
        // by the camera, so they appear to scroll.
        this.renderWorld();

        // Reset the camera so the UI (panel, mini-map) stays fixed on screen. Without
        // this, the UI would scroll away with the world.
        BT.cameraReset();

        // Draw the HUD (title panel, camera position, mini-map) in screen coordinates.
        this.renderUI();
    }

    // Optional hook: tells the engine what extra lines to draw in the overlay. Custom
    // rows stack upward from just above the bottom FPS bar; their colors come from the
    // palette slots set in init() and from configure().overlayStyle. It returns the same
    // overlayRowData array every time and only changes the text.
    overlayRows() {
        // Use this.cameraPos, not BT.camera: the engine calls this hook after render(),
        // and render() ends with BT.cameraReset(), so BT.camera would read (0, 0) here.
        this.overlayRowData[1].leftText = `World size: ${this.worldWidth}x${this.worldHeight}`;
        this.overlayRowData[0].leftText = `Camera position: (${this.cameraPos.x}, ${this.cameraPos.y})`;

        return this.overlayRowData;
    }

    // Creates 20 buildings with random positions, sizes, and colors. Each building's
    // color is registered in the palette and the slot number is stored on the building -
    // this is why draw calls get numbers (slot indices) instead of Color32 objects.
    generateBuildings() {
        for (let i = 0; i < 20; i++) {
            // Each building gets its own palette slot starting at C_BUILDING_BASE (20).
            const colorIndex = C_BUILDING_BASE + i;

            // Give each building a slightly different blue-gray tint by randomizing R, G,
            // and B. BT.random is the engine's shared random number generator. Its int()
            // method gives a whole number from the first value up to (but not including)
            // the second, so int(100, 200) can be 100, 101, ... 199 - but never 200.
            const r = BT.random.int(100, 200);
            const g = BT.random.int(100, 200);
            const b = BT.random.int(150, 250);

            // Register this building's color in the palette at its reserved slot. Later,
            // renderBuilding() passes colorIndex to BT.drawRectFill() instead of a
            // Color32.
            this.palette.set(colorIndex, new Color32(r, g, b));

            // Size first, then position, so the full rectangle stays inside the world.
            // pointInRange() rolls both numbers of a Vector2i at once: x lands somewhere
            // between the two x values passed in, and y between the two y values. Here
            // that means a width of 30-69 pixels and a height of 40-99.
            const size = BT.random.pointInRange(new Vector2i(30, 40), new Vector2i(70, 100));

            // Now the top-left corner. Stopping the range at "world size minus building
            // size" guarantees the far edge of the building still fits on the map.
            const pos = BT.random.pointInRange(
                new Vector2i(0, 0),
                new Vector2i(this.worldWidth - size.x, this.worldHeight - size.y),
            );

            this.buildings.push({
                pos,
                size,

                // Store the palette slot number, not a Color32 object. When drawing,
                // just pass this number to the draw call.
                colorIndex,
            });
        }
    }

    // Creates 50 trees at random positions across the entire world.
    generateTrees() {
        // renderTree() draws the foliage as a 12x12 square centered on pos, sitting 16
        // pixels above the ground point - so keep a 6-pixel side margin and a 16-pixel
        // top margin.
        const treeMarginX = 6;
        const treeMarginTop = 16;

        // Describe the plantable area once as a rectangle: where it starts, and how wide
        // and tall it is. Trimming the margins off each side keeps the foliage on the
        // map.
        const treeArea = new Rect2i(
            treeMarginX,
            treeMarginTop,
            this.worldWidth - treeMarginX * 2,
            this.worldHeight - treeMarginTop,
        );

        for (let i = 0; i < 50; i++) {
            this.trees.push({
                // insideRect() hands back a Vector2i somewhere inside that rectangle -
                // like closing your eyes and pointing at a spot on a map.
                pos: BT.random.insideRect(treeArea),
            });
        }
    }

    // Draws everything in the game world: the ground grid, the world border, trees,
    // buildings, and the player. All of these are in world coordinates, so the camera
    // offset applies.
    renderWorld() {
        // Draw a green grid over the ground.
        this.renderGrid();

        // Draw a red rectangle around the entire world boundary so you can see the edge.
        this.tempRect.set(0, 0, this.worldWidth, this.worldHeight);
        BT.drawRect(this.tempRect, C_WORLD_BORDER);

        // Draw trees first so buildings appear on top of them.
        for (const tree of this.trees) {
            this.renderTree(tree.pos);
        }

        // Draw each building using its pre-stored palette slot.
        for (const building of this.buildings) {
            this.renderBuilding(building);
        }

        // Draw the player on top of everything else.
        this.renderPlayer();
    }

    // Draws a grid of green lines across the entire world. The grid helps you see that
    // the world is larger than the visible screen.
    renderGrid() {
        const gridSize = 40; // lines every 40 pixels

        // Draw vertical lines (top to bottom).
        for (let x = 0; x < this.worldWidth; x += gridSize) {
            this.tempVec1.set(x, 0);
            this.tempVec2.set(x, this.worldHeight);
            BT.drawLine(this.tempVec1, this.tempVec2, C_GRID);
        }

        // Draw horizontal lines (left to right).
        for (let y = 0; y < this.worldHeight; y += gridSize) {
            this.tempVec1.set(0, y);
            this.tempVec2.set(this.worldWidth, y);
            BT.drawLine(this.tempVec1, this.tempVec2, C_GRID);
        }
    }

    // Draws a single tree: a brown trunk below a green leafy top. `pos` is the
    // center-bottom of the tree in world coordinates.
    renderTree(pos) {
        // Brown trunk: 4 pixels wide, 8 pixels tall, centered on pos.x.
        this.tempRect.set(pos.x - 2, pos.y - 8, 4, 8);
        BT.drawRectFill(this.tempRect, C_TRUNK);

        // Green foliage: 12 pixels wide, 12 pixels tall, centered and above the trunk.
        this.tempRect.set(pos.x - 6, pos.y - 16, 12, 12);
        BT.drawRectFill(this.tempRect, C_FOLIAGE);

        // Darker green outline around the foliage.
        BT.drawRect(this.tempRect, C_FOLIAGE_OUTLINE);
    }

    // Draws a single building: a colored rectangle with a dark outline and small windows.
    // The building's color is its colorIndex (a palette slot number), so no Color32
    // object is created while drawing.
    renderBuilding(building) {
        // Draw the filled body of the building using its stored palette slot.
        this.tempRect.set(building.pos.x, building.pos.y, building.size.x, building.size.y);
        BT.drawRectFill(this.tempRect, building.colorIndex);

        // Draw a dark outline around the building.
        BT.drawRect(this.tempRect, C_BUILDING_OUTLINE);

        // Draw a grid of small windows inside the building: start 10 pixels from the top
        // and 5 from the left, stop 10 from the bottom and 5 from the right, one window
        // every 15 pixels.
        for (let y = 10; y < building.size.y - 10; y += 15) {
            for (let x = 5; x < building.size.x - 5; x += 15) {
                // Each window is an 8x8 filled rectangle in the pale-yellow window color.
                this.tempRect.set(building.pos.x + x, building.pos.y + y, 8, 8);
                BT.drawRectFill(this.tempRect, C_WINDOW);
            }
        }
    }

    // Draws the player as a red square with a darker red outline. It stays in the center
    // of the world and does not move.
    renderPlayer() {
        // Center the 16x16 square on playerPos by subtracting half the size (8).
        this.tempRect.set(this.playerPos.x - 8, this.playerPos.y - 8, 16, 16);
        BT.drawRectFill(this.tempRect, C_PLAYER);
        BT.drawRect(this.tempRect, C_PLAYER_OUTLINE);
    }

    // Draws the HUD (heads-up display) on top of the world. Everything here is in screen
    // coordinates (not shifted by the camera). The same camera position and world size
    // also appear in overlayRows() above the bottom FPS bar (see the Basics demo for the
    // same pattern).
    renderUI() {
        // The title panel is built with the shared UI kit. Every widget declared between
        // ui.begin() and ui.end() stacks into one anchored group; the kit measures the
        // rows, draws the panel background, and places it for you. The kit draws in
        // whatever camera space is active, so this must run after BT.cameraReset() -
        // otherwise the panel would scroll away with the world.
        ui.begin(UI_ANCHORS.TOP_LEFT);
        ui.panel();
        ui.label('Auto-scrolling camera', { color: 'dim' });

        // Key-value rows showing where the camera is looking right now and how big the
        // world is, so you can watch the numbers change as the view drifts around.
        ui.kv('Camera position:', `${this.cameraPos.x}, ${this.cameraPos.y}`);
        ui.kv('World size:     ', `${this.worldWidth}x${this.worldHeight}`);
        ui.end();

        // Draw the mini-map in the bottom-right corner.
        this.renderMiniMap();
    }

    // Draws a small overview map showing the whole world scaled down. Buildings appear as
    // dots, the visible screen area as a yellow box, and the player as a tiny red square.
    renderMiniMap() {
        // Position and size of the mini-map on screen.
        const mapX = 226;
        const mapY = 166;
        const mapW = 90;
        const mapH = 70;

        // The frame is a kit panel. pad: 0 makes the panel exactly the box asked for.
        // With no padding the kit still adds one pixel below the last row, so the empty
        // row that reserves the map's height is one pixel shorter than the map.
        ui.begin(UI_ANCHORS.TOP_LEFT, { x: mapX, y: mapY, width: mapW, pad: 0 });
        ui.panel();
        ui.spacer(mapH - 1);
        ui.end();

        // Everything inside the frame is drawn with the kit's ui.fillRect() and
        // ui.drawRect(), not BT.drawPixel() or BT.drawRect(). The panel is a sprite, and
        // the engine draws plain shapes before any sprite, so a plain dot would end up
        // hidden underneath the panel.

        // Draw a dot for each building, scaled down to fit the mini-map. Dividing by the
        // world width/height gives a fraction from 0.0 to 1.0; multiplying by the map
        // width/height turns that fraction into mini-map pixels.
        for (const building of this.buildings) {
            const miniX = mapX + Math.floor((building.pos.x / this.worldWidth) * mapW);
            const miniY = mapY + Math.floor((building.pos.y / this.worldHeight) * mapH);

            // A one-by-one fill is a single pixel.
            ui.fillRect(miniX, miniY, 1, 1, C_BUILDING_DOT);
        }

        // Draw a yellow rectangle showing the visible area (the camera viewport).
        const displaySize = BT.displaySize;
        const viewX = mapX + Math.floor((this.cameraPos.x / this.worldWidth) * mapW);
        const viewY = mapY + Math.floor((this.cameraPos.y / this.worldHeight) * mapH);
        const viewW = Math.floor((displaySize.x / this.worldWidth) * mapW);
        const viewH = Math.floor((displaySize.y / this.worldHeight) * mapH);

        this.tempRect.set(viewX, viewY, viewW, viewH);
        ui.drawRect(this.tempRect, C_VIEWPORT);

        // Draw the player position as a small red square on the mini-map.
        const playerMiniX = mapX + Math.floor((this.playerPos.x / this.worldWidth) * mapW);
        const playerMiniY = mapY + Math.floor((this.playerPos.y / this.worldHeight) * mapH);

        ui.fillRect(playerMiniX - 1, playerMiniY - 1, 2, 2, C_PLAYER);
    }
}

// Hand the Demo class to BLIT386 to start the demo loop.
bootstrap(Demo);
