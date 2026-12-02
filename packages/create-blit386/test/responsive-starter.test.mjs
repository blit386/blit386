/**
 * The starter's responsive-display alternative ships commented out, so no other test sees it. This one uncomments it
 * in a scaffolded TypeScript game and typechecks the result against the workspace engine build, so a renamed engine
 * option or a typo in the block fails here instead of in a beginner's first edit.
 */

import { strict as assert } from 'node:assert';
import { execFileSync, spawnSync } from 'node:child_process';
import {
    cpSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    realpathSync,
    rmSync,
    symlinkSync,
    writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { scaffold } from '../dist/scaffold.js';

const here = dirname(fileURLToPath(import.meta.url));

// From the commented responsive configure() through the commented onDisplayResize() that follows it.
const RESPONSIVE_BLOCK =
    /^ {4}\/\/ configure\(\) \{\n {4}\/\/ {5}return \{\n {4}\/\/ {9}responsiveDisplay[\s\S]*?^ {4}\/\/ onDisplayResize[\s\S]*?^ {4}\/\/ \}\n/m;

test('the commented responsive block typechecks once uncommented', () => {
    const engineRoot = join(here, '..', '..', 'blit386');
    execFileSync(process.execPath, [join(engineRoot, '..', '..', 'scripts', 'ensure-engine-built.mjs')], {
        cwd: engineRoot,
        encoding: 'utf8',
    });

    const work = mkdtempSync(join(tmpdir(), 'cbt-responsive-'));

    try {
        const project = join(work, 'ts-game');
        scaffold({
            targetDir: project,
            projectName: 'ts-game',
            pmInstall: 'npm install',
            pmRunDev: 'npm run dev',
            pmRunBuild: 'npm run build',
            pmRunFormat: 'npm run format',
            pmRunLint: 'npm run lint',
            language: 'ts',
            packageManager: 'npm@10.9.2',
            agents: [],
        });

        const gameFile = join(project, 'src', 'game.ts');
        const game = readFileSync(gameFile, 'utf8');
        const block = game.match(RESPONSIVE_BLOCK)?.[0];
        assert.ok(block, 'game.ts should carry the commented responsiveDisplay configure() and onDisplayResize()');
        writeFileSync(gameFile, game.replace(block, block.replace(/^( {4})\/\/ ?/gm, '$1')));

        const enginePkg = JSON.parse(readFileSync(join(engineRoot, 'package.json'), 'utf8'));
        const installedEngine = join(project, 'node_modules', 'blit386');
        cpSync(join(engineRoot, 'dist'), join(installedEngine, 'dist'), { recursive: true });
        cpSync(join(engineRoot, 'package.json'), join(installedEngine, 'package.json'));
        for (const name of Object.keys(enginePkg.dependencies ?? {})) {
            const target = join(project, 'node_modules', name);
            mkdirSync(dirname(target), { recursive: true });
            symlinkSync(realpathSync(join(engineRoot, 'node_modules', name)), target, 'dir');
        }

        // An extra method is legal TypeScript, so a renamed hook would not fail tsc: check the engine still declares it.
        const engineTypes = readFileSync(join(installedEngine, enginePkg.types), 'utf8');
        assert.ok(engineTypes.includes('onDisplayResize?('), 'the engine no longer declares IBTDemo.onDisplayResize');

        const tsc = createRequire(join(engineRoot, 'package.json')).resolve('typescript/bin/tsc');
        const result = spawnSync(process.execPath, [tsc, '--noEmit', '-p', project], { encoding: 'utf8' });
        assert.equal(result.status, 0, `the uncommented responsive block fails tsc:\n${result.stdout}${result.stderr}`);
    } finally {
        rmSync(work, { recursive: true, force: true });
    }
});
