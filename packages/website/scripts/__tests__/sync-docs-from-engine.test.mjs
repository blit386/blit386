import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gitEnv } from '../../../../scripts/lib/git-env.mjs';

// Set ENGINE_DOCS_DIR before the dynamic import so the module-level loadSitemap()
// reads from the fixture instead of the real engine repo.
const FIXTURE_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '__fixtures__', 'sync-docs');
process.env.ENGINE_DOCS_DIR = FIXTURE_DIR;

const {
    splitFragment,
    rewriteTarget,
    escapeMdxText,
    transformBody,
    extractTitleAndBody,
    dropDuplicateIntro,
    stripSiteBanner,
    stripGeneratedNote,
    isToolingDirective,
    summarizeComment,
    getLastModified,
    renderPage,
    MDX_COMPONENTS,
} = await import('../sync-docs-from-engine.mjs');

// Injected site-paths map for rewriteTarget tests; matches what the fixture produces.
const TEST_PATHS = {
    'docs/api/renderer.md': '/docs/api/renderer',
    'docs/guide/getting-started.md': '/docs/guide/getting-started',
};

describe('splitFragment', () => {
    test('returns path and empty fragment when no hash', () => {
        assert.deepEqual(splitFragment('foo/bar.md'), { path: 'foo/bar.md', fragment: '' });
    });

    test('splits on first hash', () => {
        assert.deepEqual(splitFragment('foo/bar.md#section'), { path: 'foo/bar.md', fragment: '#section' });
    });

    test('handles anchor-only link', () => {
        assert.deepEqual(splitFragment('#section'), { path: '', fragment: '#section' });
    });

    test('handles multiple hashes by splitting on first', () => {
        assert.deepEqual(splitFragment('a.md#x#y'), { path: 'a.md', fragment: '#x#y' });
    });
});

describe('rewriteTarget', () => {
    test('passes through https URLs unchanged', () => {
        assert.equal(rewriteTarget('https://example.com', 'docs', TEST_PATHS), 'https://example.com');
    });

    test('passes through http URLs unchanged', () => {
        assert.equal(rewriteTarget('http://example.com', 'docs', TEST_PATHS), 'http://example.com');
    });

    test('passes through mailto: links unchanged', () => {
        assert.equal(rewriteTarget('mailto:foo@example.com', 'docs', TEST_PATHS), 'mailto:foo@example.com');
    });

    test('passes through anchor-only links unchanged', () => {
        assert.equal(rewriteTarget('#section', 'docs', TEST_PATHS), '#section');
    });

    test('rewrites published doc to site-relative path', () => {
        assert.equal(rewriteTarget('renderer.md', 'docs/api', TEST_PATHS), '/docs/api/renderer');
    });

    test('rewrites published doc with fragment', () => {
        assert.equal(rewriteTarget('renderer.md#methods', 'docs/api', TEST_PATHS), '/docs/api/renderer#methods');
    });

    test('rewrites cross-section link via parent traversal', () => {
        assert.equal(
            rewriteTarget('../guide/getting-started.md', 'docs/api', TEST_PATHS),
            '/docs/guide/getting-started',
        );
    });

    test('falls back to GitHub blob URL for unknown file path', () => {
        assert.equal(
            rewriteTarget('unknown.md', 'packages/blit386/docs/api', TEST_PATHS),
            'https://github.com/blit386/blit386/blob/main/packages/blit386/docs/api/unknown.md',
        );
    });

    test('falls back to GitHub tree URL for extensionless path', () => {
        assert.equal(
            rewriteTarget('some-dir', 'docs', TEST_PATHS),
            'https://github.com/blit386/blit386/tree/main/docs/some-dir',
        );
    });

    test('preserves fragment on GitHub fallback', () => {
        assert.equal(
            rewriteTarget('unknown.md#heading', 'packages/blit386/docs', TEST_PATHS),
            'https://github.com/blit386/blit386/blob/main/packages/blit386/docs/unknown.md#heading',
        );
    });

    test('trims surrounding whitespace from target', () => {
        assert.equal(rewriteTarget('  https://example.com  ', 'docs', TEST_PATHS), 'https://example.com');
    });
});

describe('escapeMdxText', () => {
    test('escapes < in prose', () => {
        assert.equal(escapeMdxText('value < 50'), 'value &lt; 50');
    });

    test('does not escape < before PascalCase (opening MDX tag)', () => {
        assert.equal(escapeMdxText('<Callout>'), '<Callout>');
    });

    test('does not escape < before slash-PascalCase (closing MDX tag)', () => {
        assert.equal(escapeMdxText('</Callout>'), '</Callout>');
    });

    test('escapes { to &#123;', () => {
        assert.equal(escapeMdxText('{value}'), '&#123;value&#125;');
    });

    test('escapes } to &#125;', () => {
        assert.equal(escapeMdxText('}'), '&#125;');
    });

    test('escapes lowercase HTML-like tags', () => {
        assert.equal(escapeMdxText('<div>'), '&lt;div>');
    });

    test('leaves plain text unchanged', () => {
        assert.equal(escapeMdxText('no special chars'), 'no special chars');
    });
});

describe('transformBody', () => {
    test('passes fenced code blocks through unchanged', () => {
        const input = '```js\nconst x = { a: 1 };\n```';
        const { body } = transformBody(input, 'docs');
        assert.equal(body, input);
    });

    test('rewrites Markdown links to site paths using module-level SITE_PATHS', () => {
        const { body } = transformBody('[Renderer](renderer.md)', 'docs/api');
        assert.ok(body.includes('/docs/api/renderer'));
    });

    test('does not escape braces inside MDX component blocks', () => {
        const input = '<Callout type={{ key: "val" }}>text</Callout>';
        const { body } = transformBody(input, 'docs');
        assert.equal(body, input);
    });

    test('strips HTML comments from prose and collects them', () => {
        const { body, comments } = transformBody('text <!-- a note --> more', 'docs');
        assert.ok(!body.includes('<!-- a note -->'));
        assert.ok(comments.length > 0);
    });

    test('fails on an HTML comment still open at the end of the document, naming file, line and text (BT-891)', () => {
        assert.throws(
            () => transformBody('intro\n<!-- todo\n\nA paragraph.\n\n## Heading', 'docs', 'docs/page.md'),
            /docs\/page\.md \(body line 2: "<!-- todo"\)/u,
        );
    });

    test('keeps `<!--` inside an inline code span and the text after it (BT-891)', () => {
        const input = 'Write `<!--` to open a comment.\nNext line kept?';
        const { body, comments } = transformBody(input, 'docs');
        assert.equal(body, input);
        assert.deepEqual(comments, []);
    });

    test('still strips a real comment after an inline code span on the same line (BT-891)', () => {
        const { body, comments } = transformBody('`x` <!-- note --> y', 'docs');
        assert.equal(body, '`x`  y');
        assert.deepEqual(comments, [' note ']);
    });

    test('escapes braces in plain prose outside fenced blocks', () => {
        const { body } = transformBody('```\n{ safe }\n```\n\n{escaped}', 'docs');
        assert.ok(body.includes('{ safe }'));
        assert.ok(body.includes('&#123;escaped&#125;'));
    });
});

describe('transformBody fences (BT-774)', () => {
    test('passes a ~~~ fence through unchanged', () => {
        const input = '~~~ts\nconst a = {b: 1};\n~~~';
        assert.equal(transformBody(input, 'docs').body, input);
    });

    test('a three-backtick example inside a four-backtick fence does not close it', () => {
        const fenced = '````md\n```ts\nconst a = {b: 1};\n```\n{still code}\n````';
        const { body } = transformBody(`${fenced}\n\n{prose}`, 'docs');
        assert.equal(body, `${fenced}\n\n&#123;prose&#125;`);
    });

    test('a ~~~ line does not close a backtick fence', () => {
        const fenced = '```text\n~~~\n{still code}\n```';
        assert.equal(transformBody(fenced, 'docs').body, fenced);
    });
});

describe('transformBody MDX component depth (BT-774)', () => {
    test('an unregistered generic like Array<T> in prose is escaped and opens nothing', () => {
        const { body } = transformBody('returns Array<T> here\n\nthen {braces} later', 'docs');
        assert.equal(body, 'returns Array&lt;T> here\n\nthen &#123;braces&#125; later');
    });

    test('a lowercase <br/> inside a component does not close it', () => {
        const input = '<Callout>\na<br/>b\n{expression}\n</Callout>';
        assert.equal(transformBody(input, 'docs').body, input);
    });

    test('a multi-line self-closing component still closes', () => {
        const { body } = transformBody('<TypeTable type={{\n  a: 1,\n}} />\n\n{prose}', 'docs');
        assert.ok(body.endsWith('&#123;prose&#125;'));
    });

    test('escapes prose braces on a line that also holds an inline component', () => {
        const { body } = transformBody('Returns {x} here <Since symbol="Foo" />', 'docs');
        assert.equal(body, 'Returns &#123;x&#125; here <Since symbol="Foo" />');
    });

    test('escapes only the text outside a one-line component', () => {
        const { body } = transformBody('{x} <Callout type={{ a: 1 }}>{y}</Callout> {z}', 'docs');
        assert.equal(body, '&#123;x&#125; <Callout type={{ a: 1 }}>{y}</Callout> &#123;z&#125;');
    });

    test('fails when a component is still open at the end of the document', () => {
        assert.throws(() => transformBody('<Callout>\nnever closed', 'docs'), /depth 1 at end/u);
    });
});

describe('transformBody link targets (BT-774)', () => {
    const API_DIR = 'packages/website/scripts/__fixtures__/sync-docs/api';

    test('keeps a link title out of the rewritten path', () => {
        const { body } = transformBody('[api](renderer.md "The renderer")', API_DIR);
        assert.equal(body, '[api](/docs/api/renderer "The renderer")');
    });

    test('keeps a parenthesized link title out of the rewritten path', () => {
        const { body } = transformBody('[api](renderer.md (The renderer))', API_DIR);
        assert.equal(body, '[api](/docs/api/renderer (The renderer))');
    });

    test('keeps balanced parentheses inside the target', () => {
        const { body } = transformBody('[notes](notes_(draft).md) after', API_DIR);
        assert.equal(body, `[notes](https://github.com/blit386/blit386/blob/main/${API_DIR}/notes_(draft).md) after`);
    });
});

describe('MDX_COMPONENTS matches press.config.tsx (BT-774)', () => {
    test('lists exactly the PascalCase components the site registers', async () => {
        const pkg = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
        const config = readFileSync(join(pkg, 'press.config.tsx'), 'utf8');
        const added = /\.\.\.defaultMdxComponents,([\s\S]*?)\};/u.exec(config)?.[1] ?? '';
        const { default: defaults } = await import('fumadocs-ui/mdx');
        const registered = new Set([
            ...[...added.matchAll(/^\s+([A-Z]\w*)\s*[,:]/gmu)].map((match) => match[1]),
            ...Object.keys(defaults).filter((name) => /^[A-Z]/u.test(name)),
        ]);
        assert.deepEqual([...MDX_COMPONENTS].sort(), [...registered].sort());
    });
});

describe('extractTitleAndBody', () => {
    test('extracts H1 as title and returns remaining body', () => {
        const { title, body } = extractTitleAndBody('# My Title\n\nBody text.', 'test.md');
        assert.equal(title, 'My Title');
        assert.equal(body, 'Body text.');
    });

    test('throws when no H1 is found', () => {
        assert.throws(() => extractTitleAndBody('No heading here.', 'test.md'), /has no H1/u);
    });

    test('strips leading blank lines from body', () => {
        const { body } = extractTitleAndBody('# Title\n\n\nBody.', 'test.md');
        assert.equal(body, 'Body.');
    });

    test('handles H1 that is not on the first line', () => {
        const { title } = extractTitleAndBody('Preamble\n# Late Title\nBody.', 'test.md');
        assert.equal(title, 'Late Title');
    });

    test('skips a # line inside a code fence (BT-891)', () => {
        const { title, body } = extractTitleAndBody('```sh\n# a shell comment\n```\n# Real Title\nBody.', 'test.md');
        assert.equal(title, 'Real Title');
        assert.equal(body, '```sh\n# a shell comment\n```\nBody.');
    });
});

describe('dropDuplicateIntro', () => {
    test('removes first paragraph when it exactly matches description', () => {
        assert.equal(dropDuplicateIntro('The intro.\n\nMore content.', 'The intro.'), 'More content.');
    });

    test('leaves body unchanged when first paragraph differs from description', () => {
        const body = 'Different intro.\n\nMore content.';
        assert.equal(dropDuplicateIntro(body, 'Not the same.'), body);
    });

    test('returns empty string when entire body matches description', () => {
        assert.equal(dropDuplicateIntro('Only paragraph.', 'Only paragraph.'), '');
    });

    test('trims whitespace before comparing', () => {
        assert.equal(dropDuplicateIntro('  Match  \n\nMore.', 'Match'), 'More.');
    });

    test('drops a lead paragraph that Prettier wrapped across lines', () => {
        assert.equal(dropDuplicateIntro('One two\nthree.\n\nMore.', 'One two three.'), 'More.');
    });
});

describe('stripSiteBanner', () => {
    test('removes the blit386.dev banner block', () => {
        const input = 'Before.\n<!-- blit386.dev-banner:start -->\nbanner\n<!-- blit386.dev-banner:end -->\nAfter.';
        const result = stripSiteBanner(input);
        assert.ok(!result.includes('blit386.dev-banner'));
        assert.ok(!result.includes('banner'));
        assert.ok(result.includes('After.'));
    });

    test('leaves content without a banner unchanged', () => {
        const input = 'No banner here.';
        assert.equal(stripSiteBanner(input), input);
    });
});

describe('stripSiteBanner with more than one banner (BT-774)', () => {
    test('removes every banner and keeps the paragraphs around them apart', () => {
        const banner = '<!-- blit386.dev-banner:start -->\nbanner\n<!-- blit386.dev-banner:end -->';
        assert.equal(stripSiteBanner(`${banner}\n\nFirst.\n\n${banner}\n\nSecond.`), 'First.\n\nSecond.');
    });
});

describe('stripGeneratedNote', () => {
    test('removes the generated-notice block, including its blockquote body', () => {
        const input =
            'Before.\n<!-- generated:start -->\n\n> [!NOTE]\n> Do not hand-edit.\n\n<!-- generated:end -->\nAfter.';
        const result = stripGeneratedNote(input);
        assert.ok(!result.includes('generated:start'));
        assert.ok(!result.includes('Do not hand-edit'));
        assert.ok(result.includes('After.'));
    });

    test('leaves content without a generated notice unchanged', () => {
        const input = 'No generated notice here.';
        assert.equal(stripGeneratedNote(input), input);
    });
});

describe('isToolingDirective', () => {
    test('recognizes cspell directives', () => {
        assert.equal(isToolingDirective('cspell:ignore fooBar'), true);
    });

    test('recognizes prettier-ignore', () => {
        assert.equal(isToolingDirective('prettier-ignore'), true);
    });

    test('recognizes markdownlint directives', () => {
        assert.equal(isToolingDirective('markdownlint-disable MD013'), true);
    });

    test('is case-insensitive', () => {
        assert.equal(isToolingDirective('CSPELL:ignore foo'), true);
    });

    test('returns false for non-directive prose', () => {
        assert.equal(isToolingDirective('This is a real comment.'), false);
    });
});

describe('summarizeComment', () => {
    test('returns short text unchanged', () => {
        assert.equal(summarizeComment('short comment'), 'short comment');
    });

    test('collapses multiple spaces to one', () => {
        assert.equal(summarizeComment('a  b'), 'a b');
    });

    test('trims leading and trailing whitespace', () => {
        assert.equal(summarizeComment('  hello  '), 'hello');
    });

    test('truncates at 120 chars with ellipsis when input exceeds 120 chars', () => {
        const long = 'a'.repeat(121);
        const result = summarizeComment(long);
        assert.equal(result.length, 120);
        assert.ok(result.endsWith('...'));
    });

    test('does not truncate exactly-120-char collapsed strings', () => {
        const exact = 'a'.repeat(120);
        assert.equal(summarizeComment(exact), exact);
    });
});

describe('getLastModified', () => {
    // Real git integration test: init a throwaway repo with one commit (at a fixed
    // author date) under docs/, matching the "docs/<src>" pathspec getLastModified
    // queries, then confirm it reads that date back via `git log`. This exercises
    // the actual command (not a mock) while staying fully deterministic and
    // independent of packages/blit386's real commit history, whose dates are not
    // fixed.
    const repoRoot = mkdtempSync(join(tmpdir(), 'sync-docs-git-'));
    const fixedDate = '2026-01-15T10:30:00+01:00';

    mkdirSync(join(repoRoot, 'docs'), { recursive: true });

    // Every git call below passes gitEnv(): under `.husky/pre-push` these tests inherit GIT_DIR
    // from the hook, which outranks `cwd` and would point `git init` at the real repository. See
    // git-env.mjs, and git-env.test.mjs for the guard.
    execFileSync('git', ['init', '--quiet'], { cwd: repoRoot, env: gitEnv() });
    execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: repoRoot, env: gitEnv() });
    execFileSync('git', ['config', 'user.name', 'Test'], { cwd: repoRoot, env: gitEnv() });
    writeFileSync(join(repoRoot, 'docs', 'placeholder.md'), '# Placeholder\n');
    execFileSync('git', ['add', '-A'], { cwd: repoRoot, env: gitEnv() });
    execFileSync('git', ['commit', '--quiet', '-m', 'initial commit'], {
        cwd: repoRoot,
        env: gitEnv({ GIT_AUTHOR_DATE: fixedDate, GIT_COMMITTER_DATE: fixedDate }),
    });

    test('reads the last commit date for a tracked doc path', () => {
        const result = getLastModified('placeholder.md', repoRoot);
        assert.equal(result, fixedDate);
    });

    test('writes a UTC date as +00:00 whatever form the local git prints', () => {
        const utcRepo = mkdtempSync(join(tmpdir(), 'sync-docs-git-utc-'));

        try {
            mkdirSync(join(utcRepo, 'docs'), { recursive: true });
            execFileSync('git', ['init', '--quiet'], { cwd: utcRepo, env: gitEnv() });
            execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: utcRepo, env: gitEnv() });
            execFileSync('git', ['config', 'user.name', 'Test'], { cwd: utcRepo, env: gitEnv() });
            writeFileSync(join(utcRepo, 'docs', 'utc.md'), '# UTC\n');
            execFileSync('git', ['add', '-A'], { cwd: utcRepo, env: gitEnv() });
            execFileSync('git', ['commit', '--quiet', '-m', 'utc commit'], {
                cwd: utcRepo,
                env: gitEnv({ GIT_AUTHOR_DATE: '2026-01-15T10:30:00Z', GIT_COMMITTER_DATE: '2026-01-15T10:30:00Z' }),
            });

            assert.equal(getLastModified('utc.md', utcRepo), '2026-01-15T10:30:00+00:00');
        } finally {
            rmSync(utcRepo, { recursive: true, force: true });
        }
    });

    test('returns undefined when the path has no history in the repo', () => {
        const result = getLastModified('does-not-exist.md', repoRoot);
        assert.equal(result, undefined);
    });

    test('returns undefined when the target is not a git repository', () => {
        const nonRepoDir = mkdtempSync(join(tmpdir(), 'sync-docs-non-git-'));

        try {
            const result = getLastModified('anything.md', nonRepoDir);
            assert.equal(result, undefined);
        } finally {
            rmSync(nonRepoDir, { recursive: true, force: true });
        }
    });

    // Regression guard for the monorepo move: a rename must not become the doc's
    // last-modified date. Without --follow --diff-filter=AM, `git log -1` stops at the
    // rename commit, which is how 32 of 34 engine docs came to report the phase-1 merge
    // date. Reproduce that shape in its own repo (so the tests above keep their fixture
    // unmoved): create, edit, then move, and assert the edit wins over the move.
    //
    // The second case is why the filter is AM and not M: a doc added and never edited
    // has no M commit, so M alone yields an empty string and the frontmatter field is
    // silently dropped instead of falling back to the creation date.
    test('skips a rename, and falls back to the creation date for a never-edited doc', () => {
        const createDate = '2026-02-01T09:00:00+01:00';
        const editDate = '2026-03-02T09:00:00+01:00';
        const renameDate = '2026-04-20T09:00:00+01:00';
        const renameRepo = mkdtempSync(join(tmpdir(), 'sync-docs-rename-'));

        /** @type {(message: string, date: string) => void} */
        const commit = (message, date) => {
            execFileSync('git', ['commit', '--quiet', '-m', message], {
                cwd: renameRepo,
                env: gitEnv({ GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date }),
            });
        };

        try {
            mkdirSync(join(renameRepo, 'docs'), { recursive: true });
            execFileSync('git', ['init', '--quiet'], { cwd: renameRepo, env: gitEnv() });
            execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: renameRepo, env: gitEnv() });
            execFileSync('git', ['config', 'user.name', 'Test'], { cwd: renameRepo, env: gitEnv() });

            writeFileSync(join(renameRepo, 'docs', 'edited.md'), '# Edited\n');
            writeFileSync(join(renameRepo, 'docs', 'untouched.md'), '# Untouched\n');
            execFileSync('git', ['add', '-A'], { cwd: renameRepo, env: gitEnv() });
            commit('add docs', createDate);

            writeFileSync(join(renameRepo, 'docs', 'edited.md'), '# Edited\n\nMore.\n');
            execFileSync('git', ['add', '-A'], { cwd: renameRepo, env: gitEnv() });
            commit('edit one doc', editDate);

            mkdirSync(join(renameRepo, 'docs', 'nested'), { recursive: true });
            execFileSync('git', ['mv', 'docs/edited.md', 'docs/nested/edited.md'], {
                cwd: renameRepo,
                env: gitEnv(),
            });
            execFileSync('git', ['mv', 'docs/untouched.md', 'docs/nested/untouched.md'], {
                cwd: renameRepo,
                env: gitEnv(),
            });
            commit('move docs', renameDate);

            assert.equal(getLastModified('nested/edited.md', renameRepo), editDate);
            assert.equal(getLastModified('nested/untouched.md', renameRepo), createDate);
        } finally {
            rmSync(renameRepo, { recursive: true, force: true });
        }
    });

    after(() => {
        rmSync(repoRoot, { recursive: true, force: true });
    });
});

describe('renderPage links resolve against the monorepo root (BT-774)', () => {
    // The fixture engine docs live at this repo-relative path, the way the real ones live at
    // packages/blit386/docs. A GitHub fallback must carry the full path, not just docs/...
    const FIXTURE_REPO_DIR = 'packages/website/scripts/__fixtures__/sync-docs';
    const BLOB = 'https://github.com/blit386/blit386/blob/main';
    const { contents } = renderPage({ src: 'api/with-links.md', description: 'Links fixture.' });

    test('a published doc still becomes a site path', () => {
        assert.ok(contents.includes('[Renderer](/docs/api/renderer)'));
    });

    test('an unpublished doc links to its real monorepo path', () => {
        assert.ok(contents.includes(`[Unpublished](${BLOB}/${FIXTURE_REPO_DIR}/api/unpublished.md)`));
    });

    test('a link above the docs root stays inside the package', () => {
        assert.ok(contents.includes(`[Readme](${BLOB}/packages/website/scripts/__fixtures__/README.md)`));
    });

    test('writes no editUrl (nothing renders an edit link)', () => {
        assert.ok(!contents.includes('editUrl:'));
    });
});

describe('renderPage frontmatter (lastModified)', () => {
    const FIXTURE_PAGE = { src: 'api/with-components.md', description: 'Version-history components demo.' };

    test('includes lastModified with the injected date when available', () => {
        const { contents } = renderPage(FIXTURE_PAGE, { lastModifiedFor: () => '2026-02-01T00:00:00Z' });
        assert.match(contents, /lastModified: "2026-02-01T00:00:00Z"/u);
    });

    test('omits lastModified entirely when the lookup returns undefined (e.g. no git history)', () => {
        const { contents } = renderPage(FIXTURE_PAGE, { lastModifiedFor: () => undefined });
        assert.ok(!contents.includes('lastModified:'));
    });

    test('omits lastModified by default when the fixture path has no history', () => {
        // FIXTURE_DIR (scripts/__fixtures__/sync-docs) *is* inside this repo, so git
        // runs fine here - it just has no commit matching the "docs/api/with-components.md"
        // pathspec relative to that directory. The real (non-injected) getLastModified
        // must therefore return undefined on empty output rather than throwing.
        const { contents } = renderPage(FIXTURE_PAGE);
        assert.ok(!contents.includes('lastModified:'));
    });

    test('Since, ApiAvailability, and PageChangelog tags survive verbatim in the generated MDX', () => {
        const { contents } = renderPage(FIXTURE_PAGE);
        assert.ok(contents.includes('<Since symbol="Vector2i" />'));
        assert.ok(contents.includes('<ApiAvailability page="api/core-types" />'));
        assert.ok(contents.includes('<PageChangelog page="api/core-types" />'));
    });
});

describe('renderPage twoslash fragment blocks (BT-427)', () => {
    const FIXTURE_PAGE = { src: 'api/with-twoslash.md', description: 'Twoslash fixture.' };

    test('preserves the preamble before // ---cut--- so Twoslash can compile the fragment', () => {
        // Twoslash type-checks the whole fenced block, including everything above
        // `// ---cut---`, and only hides that part from the rendered output - it
        // never sees the mirror's own markdown, only what this generator writes.
        // Deleting the preamble here removes the imports/declarations the visible
        // code depends on, so the block fails to compile (see BT-427).
        const { contents } = renderPage(FIXTURE_PAGE);
        assert.ok(contents.includes("import { BT, Palette } from 'blit386';"));
        assert.ok(contents.includes('// ---cut---'));
        assert.ok(contents.includes("BT.paletteFade(nightPalette, 2000, 'ease-in-out');"));
    });
});

// BT-752: the mirror is generated at build time, so a shallow checkout must fail the sync. A
// depth-1 clone does not leave `git log --follow` empty - the grafted boundary commit makes every
// file look added there, so every page would silently carry the HEAD commit's date.
const { assertFullHistory } = await import('../sync-docs-from-engine.mjs');

describe('assertFullHistory', () => {
    const sourceRepo = mkdtempSync(join(tmpdir(), 'sync-docs-history-'));
    const shallowParent = mkdtempSync(join(tmpdir(), 'sync-docs-shallow-'));
    const shallowRepo = join(shallowParent, 'clone');
    const nonRepoDir = mkdtempSync(join(tmpdir(), 'sync-docs-history-non-git-'));

    /** @param {string[]} args @param {string} cwd */
    const git = (args, cwd) => execFileSync('git', args, { cwd, env: gitEnv(), stdio: 'ignore' });

    git(['init', '--quiet'], sourceRepo);
    git(['config', 'user.email', 'test@example.com'], sourceRepo);
    git(['config', 'user.name', 'Test'], sourceRepo);

    for (const body of ['# One\n', '# Two\n']) {
        writeFileSync(join(sourceRepo, 'doc.md'), body);
        git(['add', '-A'], sourceRepo);
        git(['commit', '--quiet', '-m', body], sourceRepo);
    }

    git(['clone', '--quiet', '--depth', '1', `file://${sourceRepo}`, shallowRepo], shallowParent);

    test('accepts a repository with full history', () => {
        assert.doesNotThrow(() => assertFullHistory(sourceRepo));
    });

    test('rejects a shallow clone, naming the fix', () => {
        assert.throws(() => assertFullHistory(shallowRepo), /shallow.*fetch-depth: 0/su);
    });

    test('rejects a directory that is not a git repository', () => {
        assert.throws(() => assertFullHistory(nonRepoDir), /git history/u);
    });

    after(() => {
        for (const dir of [sourceRepo, shallowParent, nonRepoDir]) {
            rmSync(dir, { recursive: true, force: true });
        }
    });
});
