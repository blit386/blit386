import { describe, expect, it } from 'vitest';
import { blogTagDescription, DESCRIPTION_MAX_LENGTH } from './components/blog-page-meta';

const MIN = 70;
const MAX = DESCRIPTION_MAX_LENGTH;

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

    it('keeps the full wording at exactly 160 characters and drops it one character later', () => {
        const atLimit = blogTagDescription('BLIT386', 'a'.repeat(50));
        const pastLimit = blogTagDescription('BLIT386', 'a'.repeat(51));

        expect(atLimit).toHaveLength(MAX);
        expect(atLimit).toContain('release notes');
        expect(pastLimit).not.toContain('release notes');
        expect(pastLimit.length).toBeLessThanOrEqual(MAX);
    });
});
