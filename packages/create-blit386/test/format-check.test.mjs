/**
 * A fresh game passes its own `format:check`, whichever package manager scaffolded it. The kit's skills carry
 * `{{pmRunDev}}`-style placeholders inside wrapped prose, so a shorter command (`npm run dev`, `yarn dev`) can pull the
 * next word up a line, and a generated JSON file can come out in a shape Biome reformats. Either one fails the game's
 * first `format:check`, and its CI with it.
 */

import { strict as assert } from 'node:assert';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';

import { AGENT_KINDS } from '@blit386/kit/adapters';

import { gitEnv } from '../../../scripts/lib/git-env.mjs';
import { scaffold } from '../dist/scaffold.js';
import { runBlit } from './helpers.mjs';
import { pmHints } from '../dist/pkgManager.js';

const require = createRequire(import.meta.url);

// The repo's own Biome and Prettier (root devDependencies), run with the generated game's config files.
const BIOME = require.resolve('@biomejs/biome/bin/biome');
const PRETTIER = require.resolve('prettier/bin/prettier.cjs');

/**
 * The two halves of a game's `format:check` script, as this file runs them with the repo's own tools. Each test first
 * checks the generated `package.json` still says exactly this, so a template change cannot leave these behind.
 */
const FORMAT_CHECK = 'biome format . && prettier --check "**/*.{md,mdx,mdc,yml,yaml}"';
const FORMAT_CHECK_RUNS = [
    [BIOME, 'format', '.'],
    [PRETTIER, '--check', '**/*.{md,mdx,mdc,yml,yaml}'],
];

/**
 * Run the game's `format:check` in `project`. Biome reads the game's .gitignore through git, so the project has to be
 * a repository, as a real game is (gitEnv(): under the pre-push hook GIT_DIR points at the real repository and
 * outranks `cwd`). The game's Prettier plugin imports `prettier`, so the game gets the one package it needs in place
 * of an install (a junction on Windows, where a plain directory symlink needs elevation).
 */
function assertFormatCheckPasses(project) {
    const scripts = JSON.parse(readFileSync(join(project, 'package.json'), 'utf8')).scripts;
    assert.equal(scripts['format:check'], FORMAT_CHECK, 'update FORMAT_CHECK_RUNS with the template script');

    spawnSync('git', ['init', '-q'], { cwd: project, env: gitEnv() });
    mkdirSync(join(project, 'node_modules'));
    symlinkSync(dirname(dirname(PRETTIER)), join(project, 'node_modules', 'prettier'), 'junction');

    for (const args of FORMAT_CHECK_RUNS) {
        const result = spawnSync(process.execPath, args, { cwd: project, env: gitEnv(), encoding: 'utf8' });

        assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
    }
}

/** The Corepack pin each manager would write; Bun has none. */
const PINS = { npm: 'npm@10.9.0', pnpm: 'pnpm@11.20.0', yarn: 'yarn@4.9.2', bun: undefined };

describe('a fresh game passes its own format:check', () => {
    const work = mkdtempSync(join(tmpdir(), 'cbt-format-'));

    after(() => rmSync(work, { recursive: true, force: true }));

    for (const [pm, packageManager] of Object.entries(PINS)) {
        it(`scaffolded with ${pm}, every assistant, and CI`, () => {
            const hints = pmHints(pm);
            const project = join(work, pm);

            scaffold({
                targetDir: project,
                projectName: pm,
                pmInstall: hints.installCmd,
                pmRunDev: hints.runDevCmd,
                pmRunBuild: hints.runBuildCmd,
                pmRunFormat: hints.runFormatCmd,
                pmRunLint: hints.runLintCmd,
                pmCiInstall: hints.ciInstallCmd,
                pmCiPrepare: hints.ciPrepareCmd,
                includeCi: true,
                agents: AGENT_KINDS,
                // Bun and Yarn get the JavaScript layer, so both templates' scripts and config are covered.
                language: pm === 'bun' || pm === 'yarn' ? 'js' : 'ts',
                ...(packageManager === undefined ? {} : { packageManager }),
            });

            assertFormatCheckPasses(project);
        });
    }

    it('after blit agents add merges into a config file the game already had', () => {
        const hints = pmHints('npm');
        const project = join(work, 'merged');

        scaffold({
            targetDir: project,
            projectName: 'merged',
            pmInstall: hints.installCmd,
            pmRunDev: hints.runDevCmd,
            pmRunBuild: hints.runBuildCmd,
            pmRunFormat: hints.runFormatCmd,
            pmRunLint: hints.runLintCmd,
            agents: [],
            packageManager: PINS.npm,
        });

        // The game's own settings, in files the kit merges into instead of replacing.
        writeFileSync(join(project, 'opencode.json'), '{\n  "model": "example/model"\n}\n');
        writeFileSync(
            join(project, '.mcp.json'),
            '{\n  "mcpServers": {\n    "mine": {\n      "command": "npx",\n      "args": ["-y", "my-server"]\n    }\n  }\n}\n',
        );

        for (const agent of ['opencode', 'claude']) {
            const added = runBlit(project, ['agents', 'add', agent]);

            assert.equal(added.exitCode, 0, added.output);
        }

        assert.match(readFileSync(join(project, 'opencode.json'), 'utf8'), /"model": "example\/model"/);
        assertFormatCheckPasses(project);
    });
});
