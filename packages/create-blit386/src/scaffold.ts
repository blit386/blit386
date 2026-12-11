/**
 * Turns the templates plus the kit's canonical docs into a ready-to-run game project.
 *
 * Sources:
 *   - ../templates/base  (language-agnostic: index.html, vite config, README, public/, .gitignore, .editorconfig,
 *                        .gitattributes, .node-version, biome.json, prettier.config.js + .prettierignore +
 *                        scripts/prettier-plugin-compact-tables.mjs)
 *   - ../templates/js    (the JavaScript game + package.json + jsconfig)
 *   - ../templates/ts    (the TypeScript game + package.json + tsconfig)
 *   - ../templates/optional/ci (wizard opt-in GitHub Actions workflow; assistant files come from the kit)
 *   - @blit386/kit content (AGENTS.md + docs/) - the single source for the AI/human guidance
 *
 * After emitting all files, scaffold writes `.blit/manifest.json` (the ownership manifest) and
 * `.blit/base/` (pristine copies of kit-owned and shared files) so future `blit agents sync` runs
 * can detect what the user has modified and handle conflicts without clobbering edits.
 */

import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    agentsFile,
    type AgentKind,
    BASE_DIR,
    BLIT_DIR,
    type BlitManifest,
    classifyFile,
    collectDocs,
    GAME_FILE_JS,
    GAME_FILE_TS,
    type GeneratedFile,
    generateAgentFiles,
    isKitManaged,
    MANIFEST_FILE,
    type ManifestEntry,
    readKitVersion,
    render,
    resolveKitRoot,
    sha256,
    type TemplateVars,
} from '@blit386/kit/adapters';

import { NODE_FLOOR } from './env';

/**
 * blit386 version range written into the generated package.json. Derived, not hand-edited: `scripts/bump-lockstep.mjs`
 * (repo root) writes it together with the kit's `blit386.engineRange`, and `pnpm run bump:check` fails on drift.
 */
const BLIT386_RANGE = '^1.10.0';

/**
 * Yarn 2+ (a `yarn@2.x` or later `packageManager` pin) installs with Plug'n'Play by default, which makes no
 * `node_modules`: `npx blit`, the `biome.json` `$schema` path, and the agent hooks would all miss the local packages.
 * Such a game gets this `.yarnrc.yml` so Yarn installs a classic `node_modules` instead.
 */
const YARN_BERRY_PIN = /^yarn@(?:[2-9]|[1-9]\d+)\./;
const YARNRC_FILE = '.yarnrc.yml';
const YARNRC_CONTENT = 'nodeLinker: node-modules\n';

/** Output directory name for the optional CI template. */
const GITHUB_DIR = '.github';

/** Which language layer to scaffold. */
export type LanguageChoice = 'js' | 'ts';

export interface ScaffoldOptions {
    targetDir: string;
    projectName: string;
    pmInstall: string;
    pmRunDev: string;
    pmRunBuild: string;
    pmRunFormat: string;
    pmRunLint: string;

    /** Lockfile-strict install for the CI workflow. Required when `includeCi` is true. */
    pmCiInstall?: string;

    /** CI step that provides the package manager on a runner. Required when `includeCi` is true. */
    pmCiPrepare?: string;
    includeCi?: boolean;

    /** AI assistants to generate config for. Empty means none. Each entry writes its own adapter tree. */
    agents: readonly AgentKind[];

    /**
     * Corepack `packageManager` field (`name@version`) written into the generated `package.json`.
     * Omit for bun; Corepack accepts only npm, pnpm, and yarn.
     */
    packageManager?: string;

    /** Language layer to use; defaults to `'js'`. */
    language?: LanguageChoice;
}

function templatesDir(): string {
    // dist/index.js -> ../templates (templates ships alongside dist in the published package).
    return fileURLToPath(new URL('../templates', import.meta.url));
}

function stripTmpl(name: string): string {
    return name.endsWith('.tmpl') ? name.slice(0, -'.tmpl'.length) : name;
}

/**
 * Template names that become dotfiles in the generated project. `templates/` keeps them without the dot because npm
 * drops or renames some dotfiles (`.gitignore`) when it packs this package.
 */
const DOTFILE_NAMES = new Map([
    ['gitignore', '.gitignore'],
    ['editorconfig', '.editorconfig'],
    ['gitattributes', '.gitattributes'],
    ['node-version', '.node-version'],
    ['prettierignore', '.prettierignore'],
]);

/** Map template file/dir names to their output names in the generated project. */
function mapOutputName(name: string): string {
    return DOTFILE_NAMES.get(name) ?? stripTmpl(name);
}

/** The npm names a language layer's `package.json.tmpl` depends on. */
function templateDependencies(languageDir: string): Set<string> {
    const pkg = JSON.parse(readFileSync(join(languageDir, 'package.json.tmpl'), 'utf8')) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
    };

    return new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})]);
}

/**
 * Turn a folder name into a valid npm package name (lowercase, dashes, no surprises). A name that matches one of the
 * game's own dependencies (a folder called `vite` or `blit386`) gets a `-game` suffix: npm refuses to install a
 * package that depends on itself.
 */
function toPackageName(name: string, dependencies: ReadonlySet<string>): string {
    const cleaned = name
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-+|-+$/g, '');
    const packageName = cleaned.length > 0 ? cleaned : 'my-blit-game';

    return dependencies.has(packageName) ? `${packageName}-game` : packageName;
}

/** Copy a template tree, renaming special files/dirs, stripping `.tmpl`, and rendering placeholders. */
function copyTemplateTree(srcDir: string, destDir: string, vars: TemplateVars, written: Set<string>): void {
    mkdirSync(destDir, { recursive: true });

    for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
        const srcPath = join(srcDir, entry.name);
        const outName = mapOutputName(entry.name);
        const destPath = join(destDir, outName);

        if (entry.isDirectory()) {
            copyTemplateTree(srcPath, destPath, vars, written);
        } else {
            const content = readFileSync(srcPath, 'utf8');
            writeFileSync(destPath, render(content, vars));
            written.add(destPath);
        }
    }
}

/**
 * Write `.blit/manifest.json` recording every generated file's path, class, kit version, and hash.
 * Also write pristine copies of kit-owned and shared files under `.blit/base/` so a future
 * `blit agents sync` run can perform a proper three-way merge instead of clobbering user edits.
 */
function writeBlitManifest(targetDir: string, writtenPaths: Set<string>, kitVer: string, vars: TemplateVars): void {
    const blitDir = join(targetDir, BLIT_DIR);
    const baseDir = join(blitDir, BASE_DIR);
    mkdirSync(baseDir, { recursive: true });

    const entries: ManifestEntry[] = [];

    for (const absPath of writtenPaths) {
        const relPath = relative(targetDir, absPath).replace(/\\/g, '/');

        // Skip files that are inside .blit/ itself (manifest and base copies).
        if (relPath.startsWith(`${BLIT_DIR}/`)) {
            continue;
        }

        const fileClass = classifyFile(relPath);
        const digest = sha256(absPath);

        entries.push({ path: relPath, class: fileClass, kitVersion: kitVer, sha256: digest });

        // Keep a pristine copy for future three-way merges (kit-owned and shared files only).
        if (isKitManaged(fileClass)) {
            const baseCopyPath = join(baseDir, relPath);
            mkdirSync(dirname(baseCopyPath), { recursive: true });
            copyFileSync(absPath, baseCopyPath);
        }
    }

    // Sort by path for a stable, human-readable manifest.
    entries.sort((a, b) => a.path.localeCompare(b.path));

    const manifest: BlitManifest = {
        kitVersion: kitVer,
        createdAt: new Date().toISOString(),
        vars,
        files: entries,
    };

    writeFileSync(join(blitDir, MANIFEST_FILE), `${JSON.stringify(manifest, null, 2)}\n`);
}

/**
 * Write kit-generated agent files under `targetDir` and record each path in `writtenPaths`.
 * Generation lives in `@blit386/kit/adapters`; scaffold only persists the bytes to disk.
 */
function writeGeneratedFiles(targetDir: string, files: GeneratedFile[], writtenPaths: Set<string>): void {
    for (const file of files) {
        const dest = join(targetDir, file.path);
        mkdirSync(dirname(dest), { recursive: true });
        writeFileSync(dest, file.content);
        writtenPaths.add(dest);
    }
}

/** Generate the project at `targetDir`. The caller guarantees the folder is empty. */
export function scaffold(options: ScaffoldOptions): void {
    // A guessed CI command (for example Corepack for Bun) would ship a workflow that cannot install anything.
    if (options.includeCi === true && (!options.pmCiInstall || !options.pmCiPrepare)) {
        throw new Error('includeCi requires pmCiInstall and pmCiPrepare (see pmHints in src/pkgManager.ts).');
    }

    // The kit npm installed beside this scaffolder - `resolveKitRoot`, not the kit's own `kitRoot()`.
    // `kitRoot()` answers "the kit containing me", which is the `blit` CLI's question: it ships inside a
    // generated game and must read its own content. The scaffolder's question is "the kit this package
    // depends on", so it resolves from this module's URL - the same path the `@blit386/kit/adapters`
    // import above already took, which is what keeps the content root and the loaded generators in
    // agreement. `packages/kit/src/kit-root.ts` holds both answers and documents the difference.
    const kit = resolveKitRoot(import.meta.url);

    // One read serves both consumers: the raw version stamps the manifest, the caret range is pinned
    // into the generated package.json.
    const kitVer = readKitVersion(kit);

    const language: LanguageChoice = options.language ?? 'js';

    // gameFile is the user-readable path (README); entryFile is the HTML script src (leading slash).
    const gameFile = language === 'ts' ? GAME_FILE_TS : GAME_FILE_JS;
    const entryFile = `/${gameFile}`;

    const templates = templatesDir();
    const vars: TemplateVars = {
        projectName: options.projectName,
        packageName: toPackageName(options.projectName, templateDependencies(join(templates, language))),
        blit386Version: BLIT386_RANGE,
        kitVersion: `^${kitVer}`,
        pmInstall: options.pmInstall,
        pmRunDev: options.pmRunDev,
        pmRunBuild: options.pmRunBuild,
        pmRunFormat: options.pmRunFormat,
        pmRunLint: options.pmRunLint,

        // Yarn 2+ deprecates `--frozen-lockfile` (warns YN0050); Yarn 1 ignores `--immutable` and rewrites the
        // lockfile.
        pmCiInstall: YARN_BERRY_PIN.test(options.packageManager ?? '')
            ? (options.pmCiInstall ?? '').replace('--frozen-lockfile', '--immutable')
            : (options.pmCiInstall ?? ''),
        pmCiPrepare: options.pmCiPrepare ?? '',

        packageManager: options.packageManager ?? '',

        // Resolved per language so base templates stay language-agnostic.
        entryFile,

        gameFile,

        // The Node floor is this package's own `engines.node`; `.node-version` takes only its major, so version
        // managers and the CI's setup-node pick the newest release of that line instead of pinning an old patch.
        nodeFloor: NODE_FLOOR,
        nodeMajor: NODE_FLOOR.split('.', 1)[0] ?? NODE_FLOOR,
    };

    // Every file path written, collected for the ownership manifest.
    const writtenPaths = new Set<string>();

    copyTemplateTree(join(templates, 'base'), options.targetDir, vars, writtenPaths);
    copyTemplateTree(join(templates, language), options.targetDir, vars, writtenPaths);
    if (options.packageManager === undefined) {
        const pkgPath = join(options.targetDir, 'package.json');
        writeFileSync(pkgPath, readFileSync(pkgPath, 'utf8').replace(/^[ \t]*"packageManager": "",\r?\n/m, ''));
    }

    if (YARN_BERRY_PIN.test(options.packageManager ?? '')) {
        const yarnrc = join(options.targetDir, YARNRC_FILE);
        writeFileSync(yarnrc, YARNRC_CONTENT);
        writtenPaths.add(yarnrc);
    }

    if (options.includeCi) {
        copyTemplateTree(
            join(templates, 'optional', 'ci', 'github'),
            join(options.targetDir, GITHUB_DIR),
            vars,
            writtenPaths,
        );
    }

    // Every chosen assistant's files through the kit's agent registry, shared output (the `.agents/skills/`
    // folder) included once when any chosen assistant reads it.
    writeGeneratedFiles(options.targetDir, generateAgentFiles(kit, vars, options.agents), writtenPaths);

    // The kit's canonical guidance, emitted by the same generators `blit agents sync` uses, so these
    // destinations cannot drift from the paths `classifyFile` assigns ownership to. Both emitters copy
    // the content verbatim - no `{{placeholder}}` rendering.
    writeGeneratedFiles(options.targetDir, [agentsFile(kit), ...collectDocs(kit)], writtenPaths);

    // Seal the ownership manifest and write pristine base copies.
    writeBlitManifest(options.targetDir, writtenPaths, kitVer, vars);
}
