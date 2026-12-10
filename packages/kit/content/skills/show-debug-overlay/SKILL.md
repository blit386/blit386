---
name: show-debug-overlay
description:
  Show live values on screen (FPS, score, your own rows, palette grid, timing chart) with the engine's built-in debug
  overlay - do not hand-roll a HUD. Use when the user wants to see numbers while developing. To run code only in dev
  builds, use `use-dev-mode` instead.
---

# Show the debug overlay

The engine draws a built-in overlay (FPS, backend, resolution, and your own rows). Turn parts on in `configure()` and
feed it rows from your game.

## Turn it on in configure()

```js
configure() {
    return {
        isOverlayEnabled: true, // master switch (on by default)
        isOverlayVisibleAtStart: true, // show the body on frame 1 (default: hidden until toggled)
        isOverlayPaletteEnabled: true, // live palette swatch grid
        isOverlayTimingChartEnabled: true, // scrolling update/render timing chart
        isOverlayAudioMetersEnabled: true, // volume meters for the sound buses
        isOverlayRendererDiagnosticsBarEnabled: true, // extra renderer details bar
    };
}
```

The body toggles with the Backquote key or the bottom-left corner. Hide the hint icon with
`isOverlayToggleHintVisible: false`; lock visibility with `isOverlayToggleEnabled: false`; turn the whole overlay off
with `isOverlayEnabled: false`. Without touching the code, adding `?nooverlay` to the page URL turns it off for that
load, unless `configure()` sets `isOverlayEnabled` itself.

## Add your own rows

```js
overlayRows() {
    return [
        { leftText: 'Score', rightText: String(this.score) },
        { leftText: 'Lives', rightText: String(this.lives) },
    ];
}
```

## Mark events on the timing chart

```js
update() {
    // Drop the marker once, the moment the level starts - not every frame, or you stack duplicates.
    if (this.levelStarted && !this.levelTagged) {
        BT.assignTag('Level 2'); // a labeled marker on the chart
        this.levelTagged = true;
    }
}
```

## Key calls

- Configure flags (all `is*`): `isOverlayEnabled`, `isOverlayVisibleAtStart`, `isOverlayToggleHintVisible`,
  `isOverlayToggleEnabled`, `isOverlayPaletteEnabled`, `isOverlayTimingChartEnabled`, `isOverlayAudioMetersEnabled`
  (live volume meters for the sound buses), `isOverlayRendererDiagnosticsBarEnabled` (an extra bar with renderer
  details).
- `overlayRows()` - optional method on your game class returning `{ leftText, rightText? }[]`.
- `BT.assignTag(label?)` (method) - drop a labeled marker (needs the timing chart enabled).

## Notes

- The overlay draws after your `render()`, so leave a little space at top and bottom, or disable it for immersive
  scenes.
- Rebuild the rows array cheaply; `overlayRows()` runs every frame.
