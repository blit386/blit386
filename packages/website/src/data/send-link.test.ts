/**
 * Covers `src/data/send-link.ts`: the share sheet gets only the link and one line, a cancelled share is not an error
 * and records nothing, a missing or failing share copies the link, and the Plausible event names how it went.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { SEND_CANCELLED, SEND_COPIED, SEND_LINK_EVENT, SEND_SHARED, SEND_TEXT, sendLink } from './send-link';

const URL = 'https://blit386.dev/';

function stub(share: unknown, writeText = vi.fn().mockResolvedValue(undefined)) {
    const plausible = vi.fn();
    vi.stubGlobal('navigator', { share, clipboard: { writeText } });
    vi.stubGlobal('window', { plausible });
    return { writeText, plausible };
}

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('sendLink', () => {
    it('shares the link and one line, then sends method=share', async () => {
        const share = vi.fn().mockResolvedValue(undefined);
        const { writeText, plausible } = stub(share);

        await expect(sendLink(URL)).resolves.toBe(SEND_SHARED);
        expect(share).toHaveBeenCalledExactlyOnceWith({ text: SEND_TEXT, url: URL });
        expect(writeText).not.toHaveBeenCalled();
        expect(plausible).toHaveBeenCalledExactlyOnceWith(SEND_LINK_EVENT, { props: { method: SEND_SHARED } });
    });

    it('treats a closed share sheet as no error and records nothing', async () => {
        const share = vi.fn().mockRejectedValue(new DOMException('closed', 'AbortError'));
        const { writeText, plausible } = stub(share);

        await expect(sendLink(URL)).resolves.toBe(SEND_CANCELLED);
        expect(writeText).not.toHaveBeenCalled();
        expect(plausible).not.toHaveBeenCalled();
    });

    it('copies the link where there is no share sheet, then sends method=copy', async () => {
        const { writeText, plausible } = stub(undefined);

        await expect(sendLink(URL)).resolves.toBe(SEND_COPIED);
        expect(writeText).toHaveBeenCalledExactlyOnceWith(URL);
        expect(plausible).toHaveBeenCalledExactlyOnceWith(SEND_LINK_EVENT, { props: { method: SEND_COPIED } });
    });

    it('copies the link when the share is refused', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const share = vi.fn().mockRejectedValue(new DOMException('no gesture', 'NotAllowedError'));
        const { writeText } = stub(share);

        await expect(sendLink(URL)).resolves.toBe(SEND_COPIED);
        expect(writeText).toHaveBeenCalledExactlyOnceWith(URL);
    });

    it('throws and records nothing when the copy fails too', async () => {
        const { plausible } = stub(undefined, vi.fn().mockRejectedValue(new Error('denied')));

        await expect(sendLink(URL)).rejects.toThrow('denied');
        expect(plausible).not.toHaveBeenCalled();
    });

    it('still resolves when Plausible throws', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        stub(vi.fn().mockResolvedValue(undefined));
        vi.stubGlobal('window', {
            plausible: () => {
                throw new Error('broken');
            },
        });

        await expect(sendLink(URL)).resolves.toBe(SEND_SHARED);
    });
});
