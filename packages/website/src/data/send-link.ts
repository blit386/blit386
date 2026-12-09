/**
 * "Send this to my computer" on the homepage's phone layout (design doc 10.3, BT-936): the share sheet with the
 * homepage link, or the link copied where the browser has no share sheet. The event name is also the goal name to add
 * in Plausible's site settings, as for `PROMPT_COPY_EVENT`.
 */
export const SEND_LINK_EVENT = 'Send Link';

/** `method` property values: the share sheet took the link, or the link was copied. */
export const SEND_SHARED = 'share';
export const SEND_COPIED = 'copy';

/** The visitor closed the share sheet without sending: not an error, and not recorded. */
export const SEND_CANCELLED = 'cancelled';

export type SendResult = typeof SEND_SHARED | typeof SEND_COPIED | typeof SEND_CANCELLED;

/** The one line that goes with the link. Never the visitor's typed idea: only the page travels. */
export const SEND_TEXT = 'Make a game with your AI - open this on your computer';

function trackSend(method: typeof SEND_SHARED | typeof SEND_COPIED): void {
    // The send already worked: a broken analytics script must not turn it into a failure for the visitor.
    try {
        window.plausible?.(SEND_LINK_EVENT, { props: { method } });
    } catch (error) {
        console.warn('[send-link] Plausible event failed', error);
    }
}

/**
 * Opens the share sheet with `url`, or copies `url` where there is no share sheet or it fails, then records how it went
 * in Plausible.
 *
 * @throws When the link had to be copied and the clipboard write failed; nothing is recorded then.
 */
export async function sendLink(url: string): Promise<SendResult> {
    if (typeof navigator.share === 'function') {
        try {
            await navigator.share({ text: SEND_TEXT, url });
            trackSend(SEND_SHARED);
            return SEND_SHARED;
        } catch (error) {
            if (error instanceof DOMException && error.name === 'AbortError') {
                return SEND_CANCELLED;
            }

            // Any other refusal (no user gesture, a blocked share target): copying still gets the link out.
            console.warn('[send-link] share failed, copying the link instead', error);
        }
    }

    await navigator.clipboard.writeText(url);
    trackSend(SEND_COPIED);
    return SEND_COPIED;
}
