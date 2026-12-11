# Placeholder example games

`public/examples/placeholder-1` to `placeholder-6` (and `public/examples/blit386.js`, a vendored engine build they load
for responsive display, which is not on npm before 1.10.0) are placeholders for testing the homepage ticker on
next.blit386.dev; they must never ship to production - delete them and replace them with real examples before the 1.10.0
release tag. The production demos and website deploy jobs (`deploy.yml`) fail while a `placeholder-*` file or
`blit386.js` exists (`pnpm run check:no-placeholders` in `packages/website`). Run it before tagging a release too: the
`release` skill lists it, because a deploy failure after the tag is pushed is the expensive place to find out.

`blit386.js` is a build of unreleased `main` (responsive display, the `?nooverlay` URL flag), built from the working
tree of this repo with `pnpm run build:browser` in `packages/blit386` and copied from `dist/blit386.js`. Rebuild it the
same way when the engine changes before 1.10.0, and delete it with the placeholders.
