/** Represents a demo entry for the showcase. */
export type DemoEntry = {
    title: string;

    description: string;

    /** Path to a local thumbnail screenshot under `public/`. */
    thumbnail: string;

    /** Full URL to the hosted demo at demos.blit386.dev. */
    href: string;
};

/**
 * The list of flagship demos to showcase. Each title and description is a copy of that demo's `@pageTitle` /
 * `@description` header in `packages/demos/src/<slug>.js`; `demos.test.ts` fails when they drift. Copied rather
 * than imported because the registry reads the demo files with `node:fs`, which the Worker bundle cannot do.
 */
export const flagshipDemos: readonly DemoEntry[] = [
    {
        title: 'Hello World',
        description: 'The smallest possible BLIT386 program: one line of text, nothing else on screen.',
        thumbnail: '/demos/thumb-hello-world.webp',
        href: 'https://demos.blit386.dev/hello-world',
    },
    {
        title: 'Basics',
        description:
            'Your first BLIT386 program: the engine lifecycle, a bouncing sprite, a palette, and text on the canvas.',
        thumbnail: '/demos/thumb-basics.webp',
        href: 'https://demos.blit386.dev/basics',
    },
    {
        title: 'Patterns',
        description: 'Animated mathematical art from primitives alone: spirals, Lissajous curves, waves, and a tunnel.',
        thumbnail: '/demos/thumb-patterns.webp',
        href: 'https://demos.blit386.dev/patterns',
    },
    {
        title: 'Bunnymark',
        description: 'Spawn bouncing bunnies by the hundred and count the ones held back by the WebGPU sprite cap.',
        thumbnail: '/demos/thumb-bunnymark.webp',
        href: 'https://demos.blit386.dev/bunnymark',
    },
    {
        title: 'Starfield',
        description: 'Parallax scrolling stars at several speeds, so a flat two-dimensional field reads as real depth.',
        thumbnail: '/demos/thumb-starfield.webp',
        href: 'https://demos.blit386.dev/starfield',
    },
    {
        title: 'Palette Animation',
        description:
            'Change palette entries every tick to animate a whole scene at once, without redrawing any pixels.',
        thumbnail: '/demos/thumb-palette-animation.webp',
        href: 'https://demos.blit386.dev/palette-animation',
    },
    {
        title: 'Music Playback',
        description:
            'Crossfade two looping tracks with different fade profiles, plus a third with a seamless loop point.',
        thumbnail: '/demos/thumb-music.webp',
        href: 'https://demos.blit386.dev/music',
    },
    {
        title: 'Hypercube',
        description:
            'A Fez-style rotating tesseract: a four-dimensional cube turning in PICO-8 colors on a 320x320 canvas.',
        thumbnail: '/demos/thumb-hypercube.webp',
        href: 'https://demos.blit386.dev/hypercube',
    },
    {
        title: 'Noise',
        description: 'Value, Perlin, and Simplex noise at matched settings, with an octaves slider and a terrain ramp.',
        thumbnail: '/demos/thumb-noise.webp',
        href: 'https://demos.blit386.dev/noise',
    },
    {
        title: 'Reduced Motion',
        description: 'A warp starfield whose speed, streaks, shake, and blinking all damp for reduced motion.',
        thumbnail: '/demos/thumb-reduced-motion.webp',
        href: 'https://demos.blit386.dev/reduced-motion',
    },
    {
        title: 'Snake Game',
        description:
            'Grid snake with walls, food, keyboard, D-pad, and swipe steering, plus PipBoy CRT post-processing.',
        thumbnail: '/demos/thumb-snake-game.webp',
        href: 'https://demos.blit386.dev/snake-game',
    },
    {
        title: 'Flurry',
        description:
            'A retro screensaver port of the classic macOS Flurry: particle physics driving palette animation.',
        thumbnail: '/demos/thumb-flurry.webp',
        href: 'https://demos.blit386.dev/flurry',
    },
] as const;
