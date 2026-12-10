/**
 * Covers `src/data/home-examples.ts`: the metadata next to each example game is validated at build time, and the
 * strip caption is generated from it, never typed by hand.
 */

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gitEnv } from '../../../../scripts/lib/git-env.mjs';
import { examplesOrigin, gitBlobSha, HOME_EXAMPLES, parseExamples } from './home-examples';

const BLOB = '1'.repeat(40);
const OTHER_BLOB = '2'.repeat(40);

const ROCKS = {
    name: 'Rocks',
    idea: 'asteroids, but the rocks split',
    app: 'ChatGPT',
    plan: 'free plan',
    model: 'GPT-5',
    date: '2026-11-27',
    promptBlob: BLOB,
    promptCommit: '35a94d86c0ffee0000000000000000000000000a',
    fill: '#000000',
};

const PATH = '../../../demos/public/examples/rocks.json';

describe('parseExamples', () => {
    it('takes the slug from the file name and orders by it', () => {
        const examples = parseExamples({ '../examples/zap.json': ROCKS, [PATH]: ROCKS }, BLOB);

        expect(examples.map((example) => example.slug)).toEqual(['rocks', 'zap']);
        expect(examples[0]?.earlierPrompt).toBe(false);
    });

    it('marks a run made with an older prompt', () => {
        expect(parseExamples({ [PATH]: ROCKS }, OTHER_BLOB)[0]?.earlierPrompt).toBe(true);
    });

    it('rejects a file name that is not a kebab-case slug', () => {
        expect(() => parseExamples({ '../examples/Rocks Game.json': ROCKS }, BLOB)).toThrow(/kebab-case/u);
    });

    it('rejects metadata with a bad fill, a missing field, or an extra one', () => {
        expect(() => parseExamples({ [PATH]: { ...ROCKS, fill: 'red;x' } }, BLOB)).toThrow(/fill/u);
        expect(() => parseExamples({ [PATH]: { ...ROCKS, model: undefined } }, BLOB)).toThrow(/model/u);
        expect(() => parseExamples({ [PATH]: { ...ROCKS, edited: true } }, BLOB)).toThrow(/edited/u);
        expect(() => parseExamples({ [PATH]: { ...ROCKS, promptCommit: 'main' } }, BLOB)).toThrow(/promptCommit/u);
    });

    it('takes an optional boolean touch flag', () => {
        expect(parseExamples({ [PATH]: ROCKS }, BLOB)[0]?.touch).toBeUndefined();
        expect(parseExamples({ [PATH]: { ...ROCKS, touch: true } }, BLOB)[0]?.touch).toBe(true);
        expect(() => parseExamples({ [PATH]: { ...ROCKS, touch: 'yes' } }, BLOB)).toThrow(/touch/u);
    });
});

describe('promptBlob', () => {
    it('rejects a value that is not a full blob SHA', () => {
        expect(() => parseExamples({ [PATH]: { ...ROCKS, promptBlob: '1.9.2' } }, BLOB)).toThrow(/promptBlob/u);
    });

    it('is the blob of prompt.txt at promptCommit for every committed example', () => {
        const dir = new URL('../../../demos/public/examples/', import.meta.url);

        for (const file of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
            const { promptBlob, promptCommit } = JSON.parse(readFileSync(new URL(file, dir), 'utf8'));
            const atCommit = execFileSync('git', ['rev-parse', `${promptCommit}:packages/website/public/prompt.txt`], {
                encoding: 'utf8',
                env: gitEnv(),
            }).trim();

            expect(promptBlob, file).toBe(atCommit);
        }
    });
});

describe('gitBlobSha', () => {
    it('matches git hash-object', () => {
        expect(gitBlobSha('')).toBe('e69de29bb2d1d6434b8b29ae775ad8c2e48c5391');
        expect(gitBlobSha('hello\n')).toBe('ce013625030ba8dba906f756967f9e9ca394464a');
    });
});

describe('caption', () => {
    it('names the app, plan and model', () => {
        const [example] = parseExamples({ [PATH]: ROCKS }, BLOB);

        expect(example?.caption).toBe('made in ChatGPT (free plan, GPT-5) from the prompt below, first try, unedited');
    });

    it('says so when the prompt has changed since the run', () => {
        const [example] = parseExamples({ [PATH]: ROCKS }, OTHER_BLOB);

        expect(example?.caption).toContain('from an earlier version of the prompt below');
    });
});

describe('HOME_EXAMPLES', () => {
    it('loads the committed examples without throwing', () => {
        expect(Array.isArray(HOME_EXAMPLES)).toBe(true);
    });
});

describe('examplesOrigin', () => {
    it('loads games from the next demos site on the next channel, and from production otherwise', () => {
        expect(examplesOrigin('next')).toBe('https://next.demos.blit386.dev');
        expect(examplesOrigin(undefined)).toBe('https://demos.blit386.dev');
    });
});
