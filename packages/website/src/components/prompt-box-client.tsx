'use client';

import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useId, useRef, useState } from 'react';
import { CHAT_PROMPT, withIdea } from '../data/chat-prompt';
import { copyPrompt, IDEA_EDITED, ideaSource, trackPromptCopy } from '../data/prompt-copy';
import { SEND_COPIED, sendLink } from '../data/send-link';
import { useHomeStart } from './home-start-client';
import styles from './home-start.module.css';

const COPIED_LABEL_MS = 4000;

type CopyState = 'idle' | 'copied' | 'manual';

const COPY_LABEL: Record<CopyState, ReactNode> = {
    idle: 'Copy the prompt',
    // A phone visitor pastes into an AI app (design doc 10.3); the CSS shows the last word only on the phone layout.
    copied: (
        <>
            Copied - now paste it into your AI<span className={styles.phoneOnly}> app</span>
        </>
    ),
    manual: 'Press Ctrl+C / Cmd+C to copy',
};

type SendState = 'idle' | 'copied' | 'failed';

const SEND_LABEL: Record<SendState, string> = {
    idle: 'Send this to my computer',
    copied: 'Link copied - send it to yourself',
    failed: 'Send yourself blit386.dev',
};

/**
 * "Send this to my computer" (design doc 10.3): shown by the CSS only on a narrow touch screen. It sends the homepage
 * link, never the typed idea. A closed share sheet changes nothing.
 */
function SendButton() {
    const [state, setState] = useState<SendState>('idle');

    useEffect(() => {
        if (state !== 'copied') {
            return undefined;
        }

        const timer = setTimeout(() => setState('idle'), COPIED_LABEL_MS);
        return () => clearTimeout(timer);
    }, [state]);

    const send = async () => {
        try {
            if ((await sendLink(new URL('/', window.location.href).href)) === SEND_COPIED) {
                setState('copied');
            }
        } catch {
            // No share sheet and no clipboard: say where to go instead of failing silently.
            setState('failed');
        }
    };

    return (
        <button type="button" className={styles.send} onClick={send} aria-live="polite">
            {SEND_LABEL[state]}
        </button>
    );
}

/** The prompt box and its "Copy the prompt" button (design doc 4.3), from `public/prompt.txt`. */
export function PromptBoxClient() {
    const { example, idea, touched, ideaFocused, setIdea, setIdeaFocused } = useHomeStart();
    const [expanded, setExpanded] = useState(false);
    // Folded only on the narrow layout, where the CSS hides the box and shows the toggle (design doc 10.3).
    const [folded, setFolded] = useState(true);
    const boxId = useId();
    const [copyState, setCopyState] = useState<CopyState>('idle');
    const manualRef = useRef<HTMLTextAreaElement>(null);

    // Copying without typing keeps the example's idea, so the paste still makes a game.
    const source = ideaSource(idea, example?.idea);
    const text = withIdea(CHAT_PROMPT, source === IDEA_EDITED ? idea : (example?.idea ?? ''));
    const fieldValue = ideaFocused || touched ? idea : (example?.idea ?? '');

    useEffect(() => {
        if (copyState === 'copied') {
            const timer = setTimeout(() => setCopyState('idle'), COPIED_LABEL_MS);
            return () => clearTimeout(timer);
        }

        if (copyState === 'manual') {
            manualRef.current?.select();
        }

        return undefined;
    }, [copyState]);

    const copy = async () => {
        try {
            await copyPrompt(text, source);
            setCopyState('copied');
        } catch {
            // No Clipboard API, or the browser refused: hand the visitor selected text instead of failing silently.
            setCopyState('manual');
            // The fallback text sits in the box, so a folded box opens to show it.
            setFolded(false);

            // Already shown after an earlier refusal: the state does not change, so the effect will not select it.
            manualRef.current?.select();
        }
    };

    return (
        <div className={styles.prompt}>
            <div id={boxId} className={styles.box} data-folded={folded || undefined}>
                {/* The field fills the rest of its line: the prefix's width in `ch` (the box is monospace) comes off 100%. */}
                <div
                    className={styles.promptText}
                    style={{ '--prefix-ch': CHAT_PROMPT.ideaPrefix.length } as CSSProperties}
                >
                    {CHAT_PROMPT.head}
                    {CHAT_PROMPT.ideaPrefix}
                    <input
                        type="text"
                        className={styles.idea}
                        value={fieldValue}
                        placeholder={example?.idea ?? CHAT_PROMPT.ideaPlaceholder}
                        aria-label="Your game idea"
                        onChange={(event) => setIdea(event.target.value)}
                        onFocus={() => setIdeaFocused(true)}
                        onBlur={() => setIdeaFocused(false)}
                    />
                    {expanded && CHAT_PROMPT.tail}
                </div>

                <button
                    type="button"
                    className={styles.more}
                    onClick={() => setExpanded(!expanded)}
                    aria-expanded={expanded}
                >
                    {expanded ? 'Show less' : `+${CHAT_PROMPT.tailLineCount} more lines`}
                </button>

                <p className={styles.hint}>Click the idea to write your own.</p>

                {copyState === 'manual' && (
                    <textarea
                        ref={manualRef}
                        className={styles.manual}
                        value={text}
                        readOnly
                        aria-label="The prompt"
                        onCopy={() => trackPromptCopy(source)}
                    />
                )}
            </div>

            {/* After the box in the DOM, so tab and reading order are type, then copy; the grid places it visually. */}
            <button type="button" className={styles.copy} onClick={copy} aria-live="polite">
                {COPY_LABEL[copyState]}
            </button>

            <SendButton />

            <button
                type="button"
                className={styles.fold}
                onClick={() => setFolded(!folded)}
                aria-expanded={!folded}
                aria-controls={boxId}
            >
                {folded ? 'Show the prompt' : 'Hide the prompt'}
            </button>
        </div>
    );
}
