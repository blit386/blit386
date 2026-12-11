# Candidate chat prompt (draft 1, 2026-11-24)

**Moved (BT-858, 2026-11-27).** The maintained prompt is
[`packages/website/public/prompt.txt`](../../packages/website/public/prompt.txt), served at
`https://blit386.dev/prompt.txt` and the one source the new homepage (BT-856) reads. Its pin moves with every lockstep
bump, and the website's `test:scripts` checks its API names against the built engine (see the "Chat prompt" section of
`packages/website/CLAUDE.md`). This page keeps the draft's notes and the proxy-test history. The prompt text is no
longer copied here, so there is no stale second copy.

This is for plain chat apps: ChatGPT, Claude.ai and Gemini, with no Node and no terminal. The user replaces the
bracketed line with their own idea.

Every API name in draft 1 was checked against `blit386@1.9.0` (`dist/blit386.d.ts` plus the kit docs). The jsDelivr URL
was loaded and ran in a browser.

- **Pin:** draft 1 was pinned to 1.9.0. The maintained file is pinned to the current engine version by the lockstep
  bump.
- **Size:** about 650 words in draft 1 (about 800 since the BT-935 touch rule), small enough to paste, and small enough
  for a `?q=` link if a "Open in Claude" button is used instead of copy-paste.

## Proxy test, 2026-11-24

Two fresh Claude Haiku subagents each got only draft 1 and a game idea, with no repo, no docs and no web access. Their
output is in `haiku-test/`.

| Idea | Result in Chrome (localhost) | Invented API |
| --- | --- | --- |
| Breakout, three lives | Played on the first try: ball launches, bricks break, score counts, no console errors. WebGPU present | none |
| Rock dodger with shooting, speed-up and sounds | Played on the first try: rocks fall, ship moves, game over, Space restarts, no console errors. Bullets are 1x4 px, so hard to see | none |

What this shows: the cheat sheet is complete enough for a small model to write a working game without guessing.

What it does not show:

- whether ChatGPT, Claude.ai or Gemini previews allow the CDN import;
- how bigger or older models behave;
- what happens after five rounds of changes.

`window.BT` is not exposed in a CDN build, so the debugging console helpers are unavailable there.

## Proxy test, 2026-11-27 (maintained prompt, pin 1.9.2)

One fresh Claude Haiku subagent, told to use no tools, got `packages/website/public/prompt.txt` with the idea line
filled in and nothing else. It used no tools. Its HTML is `haiku-test/coin-maze.html`, saved unedited.

| Idea | Result in Chrome (localhost, served over HTTP) | Invented API |
| --- | --- | --- |
| A top-down maze: steer a robot to collect every coin before a 60-second timer runs out, walls block, a blip per coin, a win screen | Played on the first try: random maze, WASD and arrow keys move the robot, walls block, coins collect with a blip, the timer turns red under 10 and ends on "TIME UP", Space starts a new maze. Engine v1.9.2 on WebGPU, no console errors or warnings | none |

Testing note: the engine reads keys from the focused canvas, so a synthetic key event has to be held across frames and
sent to the canvas. A one-frame tap sent to the window does nothing, and that is the test harness, not the game.

## Proxy test, 2026-12-09 (touch rule, BT-935)

The prompt now asks every game to also play by tap and hold, reading pointer slots 0 to 3 (the mouse is slot 0, fingers
1 to 3), and not by drag: the canvas keeps `touch-action: pan-y`, so a vertical drag scrolls the page (owner decision).
Three fresh Claude Haiku subagents, each allowed to read only its filled-in prompt and write one file, got the new text.
Their HTML is saved unedited as `haiku-test/touch-dodger.html`, `touch-paddle.html` and `touch-jumper.html`. All three
looped over slots 0 to 3 and mentioned touch in their how-to-play.

| Idea | Result in Chrome mobile emulation (localhost) | Invented API |
| --- | --- | --- |
| A spaceship at the bottom dodges falling meteors and shoots them for points, faster over time | Played on the first try: hold the left or right half to move, tap to fire, tap restarts. Synthetic touch on slot 1 steered right; with that finger lifted, fingers on slots 2 and 3 alone steered left. No console errors | none |
| A paddle bounces a ball to break rows of colored bricks, three lives | Played on the first try: tap launched the ball, hold right or left of the paddle moved it, bricks broke and scored. Slot 1 and then slots 2 and 3 alone each moved the paddle. No console errors | none |
| A runner on a platform jumps over rolling barrels and collects coins | Played on the first try: hold to move, tap jumps (a new finger on slots 2 and 3 jumped and moved left), a crash ends the run, and a real mouse click (slot 0) restarted it. No console errors | none |

After the review of that first wording, the touch rule was reworded (one finger must be enough, a second may help; "hold
on the side of the player it should move toward"; read a slot's position only while it is down) and the skeleton CSS
gained `-webkit-touch-callout:none` and `user-select:none` on the canvas, against the iOS long-press loupe. One more
Haiku run on the final text, saved as `haiku-test/touch-maze.html`:

| Idea | Result in Chrome mobile emulation (localhost) | Invented API |
| --- | --- | --- |
| A top-down maze where a robot collects every coin before a 60-second timer runs out, walls block | Played on the first try: hold on any of the four sides of the robot to move that way (a finger on slot 1 below it moved it down; fingers on slots 2 and 3 alone, right of it, moved it right), a tap or Space restarts. The canvas computes `user-select: none`. No console errors | none |

Testing note: the browser pane's mobile emulation sends clicks as the mouse (slot 0), so fingers were faked with
`PointerEvent`s (`pointerType: 'touch'`, a distinct `pointerId` each) dispatched on the canvas. The page skeleton has no
viewport meta tag, so a phone browser lays it out 980 px wide and scales it down; synthetic events have to use those
layout coordinates. The game still fills the screen. Reading slot state from the console works by importing the same
jsDelivr URL, which returns the page's own engine instance. Not covered: a real phone, real multi-touch timing, and iOS
Safari's long-press and double-tap behavior.

## Proxy test, 2026-12-11 (responsive screen, BT-886)

The prompt now asks for a screen 240 pixels tall whose width follows the window: the skeleton's `configure()` returns
`responsiveDisplay: { height: 240, minWidth: 240, maxWidth: 640 }` (engine 1.10.0) with an empty
`onDisplayResize(size)`, the skeleton CSS no longer forces a 4:3 canvas size, and a "Screen size" section says never to
assume a width, to place everything from `BT.displaySize.x`, and to recompute it in `onDisplayResize`. The owner asked
for it after the first homepage examples, made at 320x240, sat in the middle of the wide band. One fresh Claude Haiku
subagent, allowed to write one file, got the new text; its HTML is saved unedited as
`haiku-test/responsive-submarine.html`.

| Idea | Result in Chrome (localhost, viewport emulation) | Invented API |
| --- | --- | --- |
| A little submarine dodges jellyfish that drift up from the sea floor and collects pearls; it plays itself until someone presses a key or touches the screen | Played on the first try. At 1280x480 the game ran 640x240 at 2x and filled the window; resized to 800x480 it became 400x240 at 2x and the title text re-centered on the new width. The submarine swam on its own on the title screen and Space started a run (steering was not checked: the pane sends key taps, not holds). No console errors | none |

A skeleton-only page (no game code) logged every `onDisplayResize` call: 1280x240 gave 640x240 at 1x, centered, and the
pane's own size gave 266x240 at 3x. Not covered: a real phone, and the chat apps themselves (BT-859's live checklist).

## What to check when it comes back

Live test checklist: `live-test-checklist.md` in this folder.
