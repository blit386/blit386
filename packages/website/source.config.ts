import { defineConfig, defineDocs } from 'fumadocs-mdx/config';
import { blogMetaSchema, blogPageSchema, metaSchema, pageSchema } from 'fumapress/adapters/mdx/schema';
import { transformerTwoslash } from 'fumadocs-twoslash';
import { z } from 'zod';
import {
    capHoverInfo,
    createLinkJoiningTwoslasher,
    isTwoslashEnabled,
    TWOSLASH_COMPILER_OPTIONS,
} from './scripts/twoslash-config.mjs';
import { rehypePackPopups } from './scripts/twoslash-popup-tree.mjs';
import { rewriteForMarkdown } from './src/home-markdown';

// Gated in scripts/twoslash-config.mjs: on for CLOUDFLARE or WORKERS_CI (Waku's own
// adapter-selection vars, so this tracks "is this a Cloudflare build"), with
// BLIT386_TWOSLASH overriding either way. Keep the check there rather than inlining an
// env read here: covering only CLOUDFLARE is what let a WORKERS_CI build ship every
// popup missing and silent (BT-188).
//
// Dev is opt-in (`pnpm run dev:twoslash`) because the annotated page payload is huge,
// not because the language service is: one shared service handled all 155 blocks (the
// count when measured) in ~320 MB, but a twoslashed page renders ~6.8 MB of HTML against
// ~0.6 MB plain, and the dev server retains roughly 2 GB per distinct page visited.
// Measurements and the resulting usage limits: CLAUDE.md, Twoslash.
const twoslashEnabled = isTwoslashEnabled();

// The homepage's layout wrappers (see CLAUDE.md, Homepage): their children are the page's real markdown - the
// headline, the full prompt and the developer line - so the markdown export (llms.txt, markdown negotiation, the MCP
// server) prints the children without the tags. Manual-sync hazard: the names are the components registered in
// `press.config.tsx`'s MDX map.
const UNWRAPPED_IN_MARKDOWN = new Set(['HomeStart', 'PromptBox']);

export default defineConfig({
    mdxOptions: {
        // Runs after the code highlighter: packs each popup into a string (#1312).
        rehypePlugins: [rehypePackPopups],
        rehypeCodeOptions: {
            themes: { light: 'github-light', dark: 'github-dark' },
            defaultColor: false,
            // Stock github-light/github-dark token colors miss WCAG AA 4.5:1 on the code card (BT-899): comments
            // (#6a737d) on both themes, and on the light card (#ebebed) keywords (#d73a49, 3.84), tag names
            // (#22863a, 3.89) and orange tokens (#e36209, 2.93). Every other stock color passes. Keys are the
            // lowercase stock hex values; each replacement keeps the hue, darker on light and lighter on dark.
            colorReplacements: {
                'github-light': {
                    '#6a737d': '#57606a',
                    '#d73a49': '#b31d28',
                    '#22863a': '#116329',
                    '#e36209': '#a04100',
                },
                'github-dark': { '#6a737d': '#8b949e' },
            },
            langs: ['js', 'jsx', 'ts', 'tsx'],
            transformers: twoslashEnabled
                ? [
                      transformerTwoslash({
                          throws: false,
                          twoslashOptions: { compilerOptions: TWOSLASH_COMPILER_OPTIONS },
                          // Keeps a sentence in one paragraph around each {@link} in a popup's JSDoc (BT-920).
                          twoslasher: createLinkJoiningTwoslasher({ compilerOptions: TWOSLASH_COMPILER_OPTIONS }),
                          // Caps long hover types; `BT`'s was the largest share of a heavy page's HTML (BT-902).
                          rendererRich: { processHoverInfo: capHoverInfo },
                      }),
                  ]
                : [],
        },
    },
});

export const docs = defineDocs({
    dir: 'content',

    docs: {
        async: true,
        schema: pageSchema.extend({ lastModified: z.coerce.date().optional() }),
        postprocess: {
            includeProcessedMarkdown: {
                stringify(node, _parent, state, info) {
                    if (node.type !== 'mdxJsxFlowElement' || !UNWRAPPED_IN_MARKDOWN.has(node.name ?? '')) {
                        return undefined;
                    }

                    return state.containerFlow({ ...node, children: node.children.map(rewriteForMarkdown) }, info);
                },
            },
        },

        // Explicit include list so content/blog/** is owned solely by the blog
        // collection. Negation patterns don't work in this codegen (normalizeViteGlobPath
        // prepends "./" before "!", turning "!blog/**" into "./!blog/**" which is a
        // literal path match instead of a negation).
        files: ['*.{mdx,md}', 'docs/**/*.{mdx,md}'],
    },

    meta: {
        schema: metaSchema,
        files: ['*.{json,yaml}', 'docs/**/*.{json,yaml}'],
    },
});

// fumapress hands raw tags to waku as route paths, so a tag with a space or slash breaks the
// whole static build with an error that names no post (BT-930). Reject it here instead.
const blogTagSchema = z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Blog tags must be slugs: lowercase letters, digits and single hyphens only');

export const blog = defineDocs({
    dir: 'content/blog',

    docs: {
        async: true,
        schema: blogPageSchema.extend({
            author: z.string().optional(),
            date: z.coerce.date().optional(),
            tags: z.array(blogTagSchema).optional(),
        }),
        postprocess: {
            includeProcessedMarkdown: true,
        },
    },

    meta: {
        schema: blogMetaSchema,
    },
});
