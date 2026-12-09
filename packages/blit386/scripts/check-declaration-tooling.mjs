/**
 * Post-build gate over the declaration rollup: reads the build log (path argument or stdin), fails on
 * TypeScript / API Extractor version drift, and checks `dist/blit386.d.ts`, `dist/blit386-ts5.d.ts`
 * and `dist/vite.d.ts` for the members, exports and WebGPU wiring consumers rely on.
 *
 * Usage:
 *   node scripts/check-declaration-tooling.mjs <build.log>
 */

import fs from 'node:fs';
import path from 'node:path';

import { fileURLToPath } from 'node:url';
import { isMainModule } from '../../../scripts/lib/is-main-module.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PACKAGE_JSON_PATH = path.join(REPO_ROOT, 'package.json');
const DECLARATION_OUTPUT = path.join(REPO_ROOT, 'dist', 'blit386.d.ts');
const VITE_DECLARATION_OUTPUT = path.join(REPO_ROOT, 'dist', 'vite.d.ts');

/**
 * Minimum acceptable byte size for `dist/vite.d.ts`. Guards against the plugin's
 * `rollupTypes` single-entry mode silently collapsing the declaration file to a
 * near-empty `export {}` stub (observed at 12 bytes) instead of the real ~3.3KB output.
 */
const VITE_DECLARATION_MIN_BYTES = 500;

/**
 * Public `BT` getters that must appear in rolled-up `dist/blit386.d.ts`.
 * Add entries here when shipping new configure/runtime getters on the facade.
 */
export const REQUIRED_BT_DECLARATION_MEMBERS = ['requestedBackend', 'activeBackend'];

/**
 * Top-level exports that must appear in rolled-up `dist/vite.d.ts`.
 * Add entries here when shipping new public exports from the `blit386/vite` package entry.
 */
export const REQUIRED_VITE_DECLARATION_MEMBERS = ['blit386'];

/** Substrings that indicate TS/API Extractor compiler drift during declaration rollup. */
export const DRIFT_WARNING_PATTERNS = [
    /incompatible versions/i,
    /TypeScript version used (?:for analysis )?is different/i,
    /compiler version.*(?:different|mismatch|drift)/i,
    /typescript.*(?:mismatch|drift)/i,
    /Using TypeScript \d+\.\d+\.\d+ but API Extractor/i,
];

/**
 * Returns the pinned workspace TypeScript version from package.json.
 *
 * @returns {string} Semver string (for example `5.9.3`).
 */
export function readPinnedTypeScriptVersion() {
    const packageJson = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8'));
    const version = packageJson.devDependencies?.typescript;

    if (typeof version !== 'string' || version.length === 0) {
        throw new Error('package.json devDependencies.typescript is missing or invalid');
    }

    return version;
}

/**
 * Scans build log text for known declaration-tooling drift warnings.
 *
 * @param {string} logText Full stdout/stderr from `pnpm build`.
 * @returns {string[]} Human-readable failure messages (empty when clean).
 */
export function findDriftWarnings(logText) {
    const failures = [];

    for (const pattern of DRIFT_WARNING_PATTERNS) {
        const match = logText.match(pattern);

        if (match) {
            failures.push(`Declaration tooling drift pattern matched: ${match[0]}`);
        }
    }

    return failures;
}

/**
 * Verifies API Extractor reports the same bundled TypeScript version as the workspace pin.
 *
 * @param {string} logText Full stdout/stderr from `pnpm build`.
 * @param {string} expectedVersion Workspace TypeScript version from package.json.
 * @returns {string[]} Human-readable failure messages (empty when aligned).
 */
export function findAlignmentFailures(logText, expectedVersion) {
    const failures = [];
    const alignmentPattern = /Analysis will use the bundled TypeScript version (\d+\.\d+\.\d+)/i;
    const match = logText.match(alignmentPattern);

    if (!match) {
        failures.push(
            'Expected API Extractor alignment log line "Analysis will use the bundled TypeScript version X.Y.Z" was not found',
        );

        return failures;
    }

    const reportedVersion = match[1];

    if (reportedVersion !== expectedVersion) {
        failures.push(
            `API Extractor bundled TypeScript ${reportedVersion} does not match workspace pin ${expectedVersion}`,
        );
    }

    return failures;
}

/** Opening forms for the rolled-up `BT` object type in `dist/blit386.d.ts`. */
const BT_DECLARATION_OPENERS = [
    /(?:export\s+)?declare\s+const\s+BT\s*:\s*\{/,
    /(?:export\s+)?declare\s+namespace\s+BT\s*\{/,
    /(?:export\s+)?declare\s+interface\s+BT\s*\{/,
    /(?:export\s+)?type\s+BT\s*=\s*\{/,
    /\binterface\s+BT\s*\{/,
];

/** `BT` typed as an intersection of its parts: `declare const BT: typeof constants & typeof lifecycle;`. */
const BT_INTERSECTION_DECLARATION =
    /(?:export\s+)?declare\s+const\s+BT\s*:\s*(typeof\s+\w+(?:\s*&\s*typeof\s+\w+)*)\s*;/;

/**
 * Returns the balanced `{ ... }` block that starts at the first `{` after `fromIndex`.
 *
 * @param {string} text Text to scan.
 * @param {number} fromIndex Where the declaration opener matched.
 * @returns {string | null} Balanced brace block, or null when it never closes.
 */
function braceBlockAfter(text, fromIndex) {
    const openBrace = text.indexOf('{', fromIndex);

    if (openBrace < 0) {
        return null;
    }

    const body = text.slice(openBrace);
    let depth = 0;

    for (let i = 0; i < body.length; i++) {
        const char = body.charAt(i);

        if (char === '{') {
            depth++;
        } else if (char === '}') {
            depth--;

            if (depth === 0) {
                return body.slice(0, i + 1);
            }
        }
    }

    return null;
}

/**
 * Extracts the `{ ... }` body of the public `BT` declaration from rolled-up `.d.ts` text. When `BT` is typed as an
 * intersection of `typeof` parts (the facade assembled from `src/bt/`), returns each part's block joined by newlines.
 *
 * @param {string} dtsText Contents of `dist/blit386.d.ts`.
 * @returns {string | null} Balanced brace block(s) for `BT`, or null when not found.
 */
export function extractBtDeclarationBlock(dtsText) {
    const intersection = BT_INTERSECTION_DECLARATION.exec(dtsText);

    if (intersection) {
        const blocks = [...intersection[1].matchAll(/typeof\s+(\w+)/g)].map(([, part]) => {
            const opener = new RegExp(`declare\\s+const\\s+${part}\\s*:\\s*\\{`).exec(dtsText);

            return opener ? braceBlockAfter(dtsText, opener.index) : null;
        });

        return blocks.every((block) => block !== null) ? blocks.join('\n') : null;
    }

    for (const opener of BT_DECLARATION_OPENERS) {
        const match = opener.exec(dtsText);

        if (!match) {
            continue;
        }

        const block = braceBlockAfter(dtsText, match.index);

        if (block !== null) {
            return block;
        }
    }

    return null;
}

/**
 * Verifies rolled-up declarations export required `BT` facade members.
 *
 * @param {string} dtsText Contents of `dist/blit386.d.ts`.
 * @param {readonly string[]} [requiredMembers] Getter names that must be present.
 * @returns {string[]} Human-readable failure messages (empty when all members are found).
 */
export function findMissingBtDeclarationMembers(dtsText, requiredMembers = REQUIRED_BT_DECLARATION_MEMBERS) {
    const btBlock = extractBtDeclarationBlock(dtsText);

    if (!btBlock) {
        return requiredMembers.map(
            (member) => `dist/blit386.d.ts is missing BT declaration block (cannot verify getter: ${member})`,
        );
    }

    const failures = [];

    for (const member of requiredMembers) {
        const pattern = new RegExp(`\\breadonly\\s+${member}\\s*:`, 'm');

        if (!pattern.test(btBlock)) {
            failures.push(`dist/blit386.d.ts is missing BT getter: ${member}`);
        }
    }

    return failures;
}

/**
 * Inheritance-only base classes that stay out of the export block on purpose: callers reach their members through the
 * exported subclass (`Vector2i`, the noise classes), and nothing public takes or returns the base type itself.
 */
export const INTERNAL_BASE_CLASSES = ['SeededNoise', 'SeededNoise1D', 'Vector2iOps'];

/** A top-level type declaration in the rollup: `declare [abstract] type|interface|class|enum Name`. */
const TYPE_DECLARATION = /^(export\s+)?declare\s+(?:abstract\s+)?(?:type|interface|class|enum)\s+([A-Za-z_$][\w$]*)/gm;

/** An `export { a, b as c }` list in the rollup. */
const EXPORT_LIST = /^export\s*\{([^}]*)}/gm;

/**
 * Finds types the rolled-up declarations contain but do not export (forgotten exports).
 *
 * API Extractor copies into the rollup only what an exported signature reaches, so every type declared there without
 * `export` is a type a public signature uses that callers cannot import by name. Values (`declare const`,
 * `declare function`) are not checked: they appear for `typeof` references and are not importable types.
 *
 * @param {string} dtsText Contents of `dist/blit386.d.ts`.
 * @param {readonly string[]} [allowed] Names that may stay unexported.
 * @returns {string[]} Human-readable failure messages (empty when every type is exported).
 */
export function findUnexportedDeclarations(dtsText, allowed = INTERNAL_BASE_CLASSES) {
    const exported = new Set();

    for (const [, list] of dtsText.matchAll(EXPORT_LIST)) {
        for (const entry of list.split(',')) {
            const name = entry.trim().split(/\s+as\s+/)[0];

            if (name) {
                exported.add(name);
            }
        }
    }

    const failures = [];

    for (const [, exportKeyword, name] of dtsText.matchAll(TYPE_DECLARATION)) {
        if (!exportKeyword && !exported.has(name) && !allowed.includes(name)) {
            failures.push(`dist/blit386.d.ts declares ${name}, which a public signature uses, but does not export it`);
        }
    }

    return failures;
}

/**
 * Verifies `dist/vite.d.ts` is not a collapsed near-empty stub (the plugin's silent
 * `rollupTypes` failure mode observed at 12 bytes, versus a real output around 3.3KB).
 *
 * @param {number} fileSizeBytes Size in bytes of `dist/vite.d.ts`.
 * @returns {string[]} Human-readable failure messages (empty when the size is acceptable).
 */
export function findViteDeclarationSizeFailure(fileSizeBytes) {
    if (fileSizeBytes < VITE_DECLARATION_MIN_BYTES) {
        return [
            `dist/vite.d.ts is only ${fileSizeBytes} bytes, below the ${VITE_DECLARATION_MIN_BYTES}-byte ` +
                'minimum (looks like a collapsed export {} stub, not the real declaration output)',
        ];
    }

    return [];
}

/**
 * Verifies rolled-up `dist/vite.d.ts` exports required top-level members. Unlike the `BT`
 * facade, `dist/vite.d.ts` has no wrapping namespace/object block - it is flat top-level
 * `export declare` statements - so this checks for a matching function declaration directly.
 *
 * @param {string} dtsText Contents of `dist/vite.d.ts`.
 * @param {readonly string[]} [requiredMembers] Export names that must be present.
 * @returns {string[]} Human-readable failure messages (empty when all members are found).
 */
export function findMissingViteDeclarationMembers(dtsText, requiredMembers = REQUIRED_VITE_DECLARATION_MEMBERS) {
    const failures = [];

    for (const member of requiredMembers) {
        const pattern = new RegExp(`\\bdeclare\\s+function\\s+${member}\\s*\\(`, 'm');

        if (!pattern.test(dtsText)) {
            failures.push(`dist/vite.d.ts is missing export: ${member}`);
        }
    }

    return failures;
}

/** Type entry TypeScript below 6.0 resolves to, ahead of `dist/blit386.d.ts`. Manual-sync hazard: `vite.config.ts` writes it. */
const TS5_TYPES_EXPORT = './dist/blit386-ts5.d.ts';

const TS5_TYPES_OUTPUT = path.join(REPO_ROOT, TS5_TYPES_EXPORT);

const WEBGPU_TYPES_REFERENCE = '/// <reference types="@webgpu/types" />';

/**
 * Verifies the WebGPU types reach every consumer without conflicting with TypeScript 6 (BT-867). The public types name
 * WebGPU globals (`GPUDevice`, ...). TS 5 has no WebGPU in `lib.dom`, so a `types@<6.0` export condition, listed
 * first, points it at a wrapper whose first line references `@webgpu/types` (a runtime dependency). TS 6 declares
 * WebGPU itself and loading `@webgpu/types` on top fails with TS6200/TS2717, so the plain rollup must not reference it.
 *
 * @param {string} dtsText Contents of `dist/blit386.d.ts`.
 * @param {string | null} ts5EntryText Contents of `dist/blit386-ts5.d.ts`, or null when it was not emitted.
 * @param {{ dependencies?: Record<string, string>, exports?: Record<string, Record<string, string>> }} packageJson
 *     Parsed engine package.json.
 * @returns {string[]} Human-readable failure messages (empty when wired correctly).
 */
export function findWebgpuTypesFailures(dtsText, ts5EntryText, packageJson) {
    const failures = [];

    if (!Object.hasOwn(packageJson.dependencies ?? {}, '@webgpu/types')) {
        failures.push('package.json must list @webgpu/types in dependencies, not devDependencies');
    }

    const [firstCondition, firstTarget] = Object.entries(packageJson.exports?.['.'] ?? {})[0] ?? [];

    if (firstCondition !== 'types@<6.0' || firstTarget !== TS5_TYPES_EXPORT) {
        failures.push(`package.json exports["."] must start with "types@<6.0": "${TS5_TYPES_EXPORT}"`);
    }

    if (ts5EntryText === null) {
        failures.push(`Missing TypeScript 5 type entry: ${TS5_TYPES_EXPORT}`);
    } else if (!ts5EntryText.startsWith(`${WEBGPU_TYPES_REFERENCE}\n`)) {
        // A triple-slash directive only counts before the first statement.
        failures.push(`${TS5_TYPES_EXPORT} must start with ${WEBGPU_TYPES_REFERENCE}`);
    }

    if (dtsText.includes(WEBGPU_TYPES_REFERENCE)) {
        failures.push('dist/blit386.d.ts must not reference @webgpu/types: it conflicts with TypeScript 6 lib.dom');
    }

    return failures;
}

/**
 * Validates declaration build output and log alignment.
 *
 * @param {string} logText Full stdout/stderr from `pnpm build`.
 * @param {{ requireOutputFile?: boolean }} [options]
 * @returns {string[]} All failure messages (empty when checks pass).
 */
export function validateDeclarationTooling(logText, options = {}) {
    const { requireOutputFile = true } = options;
    const expectedVersion = readPinnedTypeScriptVersion();
    const failures = [...findDriftWarnings(logText), ...findAlignmentFailures(logText, expectedVersion)];

    if (requireOutputFile && !fs.existsSync(DECLARATION_OUTPUT)) {
        failures.push(`Missing rolled-up declaration output: ${path.relative(REPO_ROOT, DECLARATION_OUTPUT)}`);
    } else if (requireOutputFile) {
        const dtsText = fs.readFileSync(DECLARATION_OUTPUT, 'utf8');

        failures.push(...findMissingBtDeclarationMembers(dtsText));
        failures.push(...findUnexportedDeclarations(dtsText));

        const ts5EntryText = fs.existsSync(TS5_TYPES_OUTPUT) ? fs.readFileSync(TS5_TYPES_OUTPUT, 'utf8') : null;
        const packageJson = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8'));

        failures.push(...findWebgpuTypesFailures(dtsText, ts5EntryText, packageJson));
    }

    if (requireOutputFile && !fs.existsSync(VITE_DECLARATION_OUTPUT)) {
        failures.push(`Missing rolled-up declaration output: ${path.relative(REPO_ROOT, VITE_DECLARATION_OUTPUT)}`);
    } else if (requireOutputFile) {
        const viteFileSizeBytes = fs.statSync(VITE_DECLARATION_OUTPUT).size;

        failures.push(...findViteDeclarationSizeFailure(viteFileSizeBytes));

        const viteDtsText = fs.readFileSync(VITE_DECLARATION_OUTPUT, 'utf8');

        failures.push(...findMissingViteDeclarationMembers(viteDtsText));
    }

    return failures;
}

/**
 * @param {string[]} failures
 * @returns {never}
 */
function exitWithFailures(failures) {
    console.error('Declaration tooling check failed:');

    for (const failure of failures) {
        console.error(`  - ${failure}`);
    }

    process.exit(1);
}

function main() {
    const logPath = process.argv[2];
    let logText;

    if (logPath) {
        logText = fs.readFileSync(path.resolve(logPath), 'utf8');
    } else if (!process.stdin.isTTY) {
        logText = fs.readFileSync(0, 'utf8');
    } else {
        console.error('Usage: node scripts/check-declaration-tooling.mjs <build.log>');

        process.exit(2);
    }

    const failures = validateDeclarationTooling(logText);

    if (failures.length > 0) {
        exitWithFailures(failures);
    }

    const version = readPinnedTypeScriptVersion();

    console.log(
        `Declaration tooling OK (TypeScript ${version}, ${path.relative(REPO_ROOT, DECLARATION_OUTPUT)} and ` +
            `${path.relative(REPO_ROOT, VITE_DECLARATION_OUTPUT)} present)`,
    );
}

if (isMainModule(import.meta.url)) {
    main();
}
