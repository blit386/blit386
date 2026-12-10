import { createHash } from 'node:crypto';
import { z } from 'zod';
import { NEXT_CHANNEL } from '../channel-vars.mjs';
import { DEMOS_ORIGIN, NEXT_DEMOS_ORIGIN } from '../csp';
import { CHAT_PROMPT_TEXT } from './chat-prompt';

/**
 * The example games the homepage band rolls through (design doc 4.2). Each example is two files in
 * `packages/demos/public/examples/`: `<slug>.html`, the game exactly as the chat app returned it (served untouched at
 * demos.blit386.dev/examples/<slug>), and `<slug>.json`, its metadata in {@link exampleSchema}'s shape. Adding
 * one is a demos deploy plus a website build; no code changes. Only one-shot runs made inside a chat app that passed
 * the live test (BT-859) belong here.
 */
const exampleSchema = z
    .object({
        /** The game's name in the strip. */
        name: z.string().min(1),

        /** The idea line that produced it, prefilled into the prompt box. */
        idea: z.string().min(1),

        /** The chat app, its plan, and the model, as the caption names them: `ChatGPT`, `free plan`, `GPT-5`. */
        app: z.string().min(1),

        plan: z.string().min(1),
        model: z.string().min(1),

        /** When the run happened, `YYYY-MM-DD`. */
        date: z.iso.date(),

        /**
         * The git blob SHA of the `public/prompt.txt` the run used:
         * `git rev-parse <promptCommit>:packages/website/public/prompt.txt`. Any text other than the current file, a pin
         * bump or a reworded rule alike, marks the caption.
         */
        promptBlob: z.string().regex(/^[0-9a-f]{40}$/u),

        /**
         * The full SHA of a commit whose `public/prompt.txt` is the prompt the run used, so an earlier-prompt caption
         * can link to that exact text. Not a release tag: the first pinned version's tag (1.9.2) predates the file.
         */
        promptCommit: z.string().regex(/^[0-9a-f]{40}$/u),

        /**
         * Band color shown until the game's page paints. The host cannot read the game's own background from inside the
         * cross-origin iframe, and the iframe spans the band, so a fixed-size game is centered on its page's background.
         */
        fill: z.string().regex(/^#[0-9a-f]{6}$/iu),

        /**
         * True only for a run made with the touch-aware prompt (BT-935), so the game plays by tap and hold. Without it, a
         * touch device shows "Best with a keyboard" in place of the caption (design doc 10.3).
         */
        touch: z.boolean().optional(),
    })
    .strict();

/** One validated example, ready for the band and strip. */
export interface HomeExample extends z.infer<typeof exampleSchema> {
    /** The file name without `.json`, which is also the game page's name on demos.blit386.dev. */
    slug: string;

    /** Whether the run used an older prompt than `public/prompt.txt`, so the caption must say so. */
    earlierPrompt: boolean;

    /** The strip text after the game's name, built from the metadata so it is never typed by hand. */
    caption: string;
}

/**
 * The demos site the band's iframes load from. Production demos deploy only on release tags, so the next.blit386.dev
 * preview (`BLIT386_CHANNEL=next`, built from `main`) points at next.demos.blit386.dev, which deploys from `main` too.
 *
 * @param channel `process.env.BLIT386_CHANNEL` at build time.
 */
export const examplesOrigin = (channel: string | undefined): string =>
    channel === NEXT_CHANNEL ? NEXT_DEMOS_ORIGIN : DEMOS_ORIGIN;

const SLUG_RE = /([a-z0-9]+(?:-[a-z0-9]+)*)\.json$/u;

/**
 * Validates the metadata files and orders them by file name.
 *
 * @param files Glob result: path to parsed JSON.
 * @param promptBlob The git blob SHA of the current `public/prompt.txt`.
 * @throws On a file name that is not a kebab-case slug or metadata that does not match the schema, so a bad example
 *   fails the build instead of shipping a broken band.
 */
export function parseExamples(files: Record<string, unknown>, promptBlob: string): HomeExample[] {
    return Object.keys(files)
        .sort()
        .map((path) => {
            const slug = SLUG_RE.exec(path)?.[1];

            if (slug === undefined || !path.endsWith(`/${slug}.json`)) {
                throw new Error(`[home-examples] ${path}: the file name must be a kebab-case slug`);
            }

            const parsed = exampleSchema.safeParse(files[path]);

            if (!parsed.success) {
                throw new Error(`[home-examples] ${path}: ${z.prettifyError(parsed.error)}`);
            }

            const { app, plan, model } = parsed.data;
            const earlierPrompt = parsed.data.promptBlob !== promptBlob;
            const source = earlierPrompt ? 'an earlier version of the prompt below' : 'the prompt below';

            return {
                ...parsed.data,
                slug,
                earlierPrompt,
                caption: `made in ${app} (${plan}, ${model}) from ${source}, first try, unedited`,
            };
        });
}

/**
 * Git's blob SHA-1 of a text (`git hash-object`), so a build without git history can tell whether an example's prompt is
 * the current file.
 *
 * @param text File contents.
 * @returns 40 lowercase hex digits.
 */
export const gitBlobSha = (text: string): string => {
    const bytes = new TextEncoder().encode(text);

    return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
};

export const HOME_EXAMPLES = parseExamples(
    import.meta.glob('../../../demos/public/examples/*.json', { eager: true, import: 'default' }),
    gitBlobSha(CHAT_PROMPT_TEXT),
);
