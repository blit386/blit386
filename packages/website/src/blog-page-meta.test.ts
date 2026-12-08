import { describe, expect, it } from 'vitest';
import { blogTagDescription } from './components/blog-page-meta';

const MIN = 70;
const MAX = 160;

describe('blogTagDescription', () => {
    it('keeps the full wording for a short tag', () => {
        const description = blogTagDescription('BLIT386', 'release');

        expect(description).toContain('release notes, feature write-ups');
        expect(description.length).toBeGreaterThanOrEqual(MIN);
        expect(description.length).toBeLessThanOrEqual(MAX);
    });

    it('drops the generic tail for a 60-character tag and stays within 70-160', () => {
        const tag = 'a'.repeat(60);
        const description = blogTagDescription('BLIT386', tag);

        expect(description).toContain(tag);
        expect(description.length).toBeGreaterThanOrEqual(MIN);
        expect(description.length).toBeLessThanOrEqual(MAX);
    });
});
