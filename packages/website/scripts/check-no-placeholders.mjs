/**
 * Fails a production build while the homepage's placeholder example games exist
 * (`packages/demos/docs/placeholder-examples.md`). They test the band on next.blit386.dev only, so the next channel
 * (`BLIT386_CHANNEL=next`) is exempt.
 *
 * It runs before the build, not inside `src/data/home-examples.ts`: that module's top level re-runs in the deployed
 * Worker on every cold start, where the channel is not in `process.env`, so a check there would break the next site.
 */

import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { NEXT_CHANNEL } from '../src/channel-vars.mjs';

const EXAMPLES_DIR = fileURLToPath(new URL('../../demos/public/examples/', import.meta.url));

/** The file-name prefix of the stand-in games, and the name of the vendored engine build they load. */
const PLACEHOLDER_PREFIX = 'placeholder-';
const VENDORED_ENGINE = 'blit386.js';

/**
 * @param {string | URL} dir The examples directory.
 * @returns {string[]} The file names in it; none when it is gone, as git leaves it once its last file is deleted.
 */
export function listExamples(dir = EXAMPLES_DIR) {
    return existsSync(dir) ? readdirSync(dir) : [];
}

/**
 * @param {string[]} fileNames The file names in the examples directory.
 * @returns {string[]} The placeholder files and the vendored engine build among them.
 */
export function findPlaceholders(fileNames) {
    return fileNames.filter((name) => name.startsWith(PLACEHOLDER_PREFIX) || name === VENDORED_ENGINE);
}

/**
 * @param {string[]} fileNames The file names in the examples directory.
 * @param {string | undefined} channel `BLIT386_CHANNEL` for this build.
 * @returns {string[]} One message per problem; empty when the build may go ahead.
 */
export function checkNoPlaceholders(fileNames, channel) {
    const found = channel === NEXT_CHANNEL ? [] : findPlaceholders(fileNames);

    return found.map(
        (name) =>
            `${name} is a placeholder and cannot ship to production: delete it (packages/demos/docs/placeholder-examples.md)`,
    );
}

function main() {
    const failures = checkNoPlaceholders(listExamples(), process.env.BLIT386_CHANNEL);

    if (failures.length > 0) {
        console.error('Placeholder example check failed:');

        for (const failure of failures) {
            console.error(`  - ${failure}`);
        }

        process.exit(1);
    }

    console.log('No placeholder examples in a production build.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
    main();
}
