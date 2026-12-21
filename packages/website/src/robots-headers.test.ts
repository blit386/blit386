/**
 * Guards the `X-Robots-Tag` rules in `public/_headers` (BT-939): the markdown copies stay out of
 * search results, and no rule that matches HTML ever carries `noindex` by accident.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const HEADERS_FILE = new URL('../public/_headers', import.meta.url);
const ROBOTS_HEADER = 'x-robots-tag';

/** Each rule in `_headers`: a path pattern at column 0, then its indented `Name: value` lines. */
function parseRules(): Map<string, Map<string, string>> {
    const rules = new Map<string, Map<string, string>>();
    let current: Map<string, string> | undefined;

    for (const line of readFileSync(HEADERS_FILE, 'utf8').split('\n')) {
        if (line.trim() === '' || line.trimStart().startsWith('#')) {
            continue;
        }

        if (!line.startsWith(' ') && !line.startsWith('\t')) {
            current = new Map<string, string>();
            rules.set(line.trim(), current);
            continue;
        }

        const colon = line.indexOf(':');
        if (current !== undefined && colon > 0) {
            current.set(line.slice(0, colon).trim().toLowerCase(), line.slice(colon + 1).trim());
        }
    }

    return rules;
}

describe('public/_headers robots rules', () => {
    it('marks every .md file noindex', () => {
        expect(parseRules().get('/*.md')?.get(ROBOTS_HEADER)).toBe('noindex');
    });

    it('sets X-Robots-Tag on nothing but .md files', () => {
        const withRobots = [...parseRules()].filter(([, headers]) => headers.has(ROBOTS_HEADER)).map(([path]) => path);

        expect(withRobots).toEqual(['/*.md']);
    });
});
