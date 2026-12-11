import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPTS_DIR = fileURLToPath(new URL('../../packages/website/scripts/', import.meta.url));
const SITEMAP = `<?xml version="1.0"?><urlset><url><loc>https://blit386.dev/blog/tags/audio</loc></url><url><loc>https://blit386.dev/blog</loc><priority>1</priority></url></urlset>`;

describe('run-as-main check (BT-918)', () => {
    test('a script started through a symlinked path still does its work', () => {
        const dir = mkdtempSync(join(tmpdir(), 'is-main-'));

        try {
            const link = join(dir, 'link');

            symlinkSync(realpathSync(SCRIPTS_DIR), link);
            mkdirSync(join(dir, 'dist/public'), { recursive: true });
            writeFileSync(join(dir, 'dist/public/sitemap.xml'), SITEMAP);

            execFileSync(process.execPath, [join(link, 'patch-sitemap.mjs')], { cwd: dir });

            assert.equal(readFileSync(join(dir, 'dist/public/sitemap.xml'), 'utf8').includes('/blog/tags'), false);
        } finally {
            rmSync(dir, { recursive: true, force: true });
        }
    });

    test('an argv[1] that is not a file is not the main module (no throw)', () => {
        const moduleUrl = new URL('./is-main-module.mjs', import.meta.url).href;
        const out = execFileSync(
            process.execPath,
            [
                '--input-type=module',
                '-e',
                `import { isMainModule } from ${JSON.stringify(moduleUrl)}; console.log(isMainModule(import.meta.url));`,
                'not-a-file',
            ],
            // Colors off: a shell that forces them would print `false` wrapped in color codes.
            { encoding: 'utf8', env: { ...process.env, FORCE_COLOR: '0' } },
        );

        assert.equal(out.trim(), 'false');
    });
});
