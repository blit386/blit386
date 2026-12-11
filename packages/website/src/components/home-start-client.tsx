'use client';

import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import type { HomeExample } from '../data/home-examples';
import styles from './home-start.module.css';

// The demos site isn't running in production during `waku dev`; same switch as `DemoEmbed`. Cloudflare Pages serves
// `<slug>.html` at the extensionless path and redirects the `.html` one, so a deployed build asks for that path directly.
// `?nosplash` and `?nooverlay` are the engine's own URL flags: a game gets 20 s in the band, and its file stays unedited.
const exampleSrc = (origin: string, slug: string) =>
    `${import.meta.env.DEV ? `http://localhost:5173/examples/${slug}.html` : `${origin}/examples/${slug}`}?nosplash&nooverlay`;

/** The longest the game waits for an idle moment after `load`. */
const GAME_START_TIMEOUT_MS = 2000;

/** The longest the game waits for `load` itself, which a stalled image or script could otherwise hold back for good. */
const LOAD_WAIT_MS = 5000;

/**
 * Calls `start` once the page has loaded (or {@link LOAD_WAIT_MS} has passed) and the main thread is idle, so the
 * game's engine boot (a long task on a phone that runs the cross-origin iframe on this page's thread) misses parsing
 * and hydration. Returns the cleanup.
 */
function whenLoadedAndIdle(start: () => void): () => void {
    let deadline: number | undefined;
    let cancel = () => {};

    const onLoad = () => {
        window.removeEventListener('load', onLoad);
        window.clearTimeout(deadline);

        // Safari has no `requestIdleCallback`.
        if (typeof window.requestIdleCallback === 'function') {
            const id = window.requestIdleCallback(start, { timeout: GAME_START_TIMEOUT_MS });

            cancel = () => window.cancelIdleCallback(id);
        } else {
            const id = window.setTimeout(start, 0);

            cancel = () => window.clearTimeout(id);
        }
    };

    if (document.readyState === 'complete') {
        onLoad();
    } else {
        window.addEventListener('load', onLoad);
        deadline = window.setTimeout(onLoad, LOAD_WAIT_MS);
    }

    return () => {
        window.removeEventListener('load', onLoad);
        window.clearTimeout(deadline);
        cancel();
    };
}

/** The exact prompt text a run used, at the commit its metadata records. */
const promptAtCommitUrl = (commit: string) =>
    `https://github.com/blit386/blit386/blob/${commit}/packages/website/public/prompt.txt`;

interface HomeStartState {
    /** The example on show, or `undefined` when there are none yet. */
    example: HomeExample | undefined;

    /** What the visitor typed into the idea field. */
    idea: string;

    /** Whether the visitor has typed at all: from then on the prompt box is theirs and nothing rolls. */
    touched: boolean;

    ideaFocused: boolean;

    setIdea: (idea: string) => void;

    setIdeaFocused: (focused: boolean) => void;
}

const HomeStartContext = createContext<HomeStartState | undefined>(undefined);

/** The shared state of the band and the prompt box. */
export function useHomeStart(): HomeStartState {
    const state = useContext(HomeStartContext);

    if (state === undefined) {
        throw new Error('[home-start] PromptBox must sit inside HomeStart');
    }

    return state;
}

/** The countdown ring: a circle that empties over one example's turn, then advances (`onAnimationEnd`). */
function Ring({ onDone }: { onDone: () => void }) {
    return (
        <svg className={styles.ring} viewBox="0 0 20 20" aria-hidden="true">
            <circle className={styles.ringTrack} cx="10" cy="10" r="8" pathLength="1" />
            <circle className={styles.ringProgress} cx="10" cy="10" r="8" pathLength="1" onAnimationEnd={onDone} />
        </svg>
    );
}

interface HomeStartClientProps {
    examples: HomeExample[];

    /** The demos site the games load from in a deployed build, from `examplesOrigin`. */
    origin: string;

    children: ReactNode;
}

/**
 * The homepage first screen: the game band and strip (design doc 4.2), then the MDX children - headline, sub-line,
 * `PromptBox` and developer line - laid out by CSS grid areas.
 *
 * Rolling needs no timer: the ring's CSS animation is the clock, and pausing it (hover, keyboard focus, focus in the
 * game or the idea field) or `prefers-reduced-motion` (no animation at all) stops the advance with it.
 *
 * The game starts only after `load` and an idle moment. Until then the ring is shown but paused (so the strip does not
 * shift when it starts), and the band holds an empty box the game's size on its fill color, not an iframe without
 * `src`, which would take focus and be announced as an empty game.
 *
 * shortcut: the next game is not preloaded before its turn; add a hidden second iframe if the swap feels slow.
 */
export function HomeStartClient({ examples, origin, children }: HomeStartClientProps) {
    const [index, setIndex] = useState(0);
    const [idea, setIdeaState] = useState('');
    const [touched, setTouched] = useState(false);
    const [ideaFocused, setIdeaFocused] = useState(false);
    const [gameFocused, setGameFocused] = useState(false);
    const gameRef = useRef<HTMLIFrameElement>(null);
    const pointerOnGame = useRef(false);
    const [started, setStarted] = useState(false);

    useEffect(() => whenLoadedAndIdle(() => setStarted(true)), []);

    // A visitor playing the game must not have it swapped away. Focus inside a cross-origin iframe does not match
    // `:focus` or `:focus-within` in this page, so CSS cannot see it; the window losing focus to the iframe can.
    // Firefox still reports `<body>` as the active element during that blur (Mozilla bug 1545573), so a click into the
    // game also counts when the pointer was over it.
    useEffect(() => {
        const onBlur = () =>
            setGameFocused(
                pointerOnGame.current || (gameRef.current !== null && document.activeElement === gameRef.current),
            );
        const onFocus = () => setGameFocused(false);

        window.addEventListener('blur', onBlur);
        window.addEventListener('focus', onFocus);

        return () => {
            window.removeEventListener('blur', onBlur);
            window.removeEventListener('focus', onFocus);
        };
    }, []);

    const example = examples[index];
    const several = examples.length > 1;
    const go = (step: number) => setIndex((current) => (current + step + examples.length) % examples.length);

    const setIdea = (value: string) => {
        setIdeaState(value);
        setTouched(true);
    };

    return (
        <HomeStartContext.Provider value={{ example, idea, touched, ideaFocused, setIdea, setIdeaFocused }}>
            <div className={styles.start} data-full-bleed="">
                {example && (
                    <div className={styles.showcase} data-paused={!started || ideaFocused || gameFocused || undefined}>
                        {/* On the band, not the iframe: the iframe can appear (start, swap) under a pointer that
                            never crosses its edge. */}
                        <div
                            className={styles.band}
                            style={{ backgroundColor: example.fill }}
                            onPointerEnter={() => {
                                pointerOnGame.current = true;
                            }}
                            onPointerLeave={() => {
                                pointerOnGame.current = false;
                            }}
                        >
                            {started ? (
                                <iframe
                                    key={example.slug}
                                    ref={gameRef}
                                    src={exampleSrc(origin, example.slug)}
                                    title={`${example.name}, an example game`}
                                    className={styles.game}
                                    // Same sandbox as `DemoEmbed`. The game stays in its own demos.blit386.dev origin,
                                    // so it cannot reach this page; with an opaque origin (no `allow-same-origin`) the
                                    // game never rendered in testing.
                                    sandbox="allow-scripts allow-same-origin"
                                />
                            ) : (
                                <div className={styles.game} />
                            )}
                        </div>

                        <div className={styles.strip}>
                            {several && !touched && <Ring key={index} onDone={() => go(1)} />}

                            {/* On the narrow layout the name sits on line 1 and the caption on line 2 (design doc 10.3). */}
                            <p className={styles.caption} data-touch={example.touch || undefined}>
                                <strong className={styles.name}>{example.name}</strong>
                                <span className={styles.dash}> - </span>
                                <span className={styles.captionText}>
                                    {example.caption}
                                    {example.earlierPrompt && (
                                        <>
                                            {' '}
                                            (<a href={promptAtCommitUrl(example.promptCommit)}>that prompt</a>)
                                        </>
                                    )}
                                </span>
                                {/* Shown by the CSS on a touch screen when the game was not made to play by touch. */}
                                <span className={styles.keyboardNote}>Best with a keyboard</span>
                            </p>

                            {several && (
                                <nav className={styles.pager} aria-label="Example games">
                                    <button type="button" onClick={() => go(-1)} aria-label="Previous example">
                                        &larr;
                                    </button>

                                    {examples.map((entry, entryIndex) => (
                                        <button
                                            key={entry.slug}
                                            type="button"
                                            className={styles.dot}
                                            onClick={() => setIndex(entryIndex)}
                                            aria-label={`Example ${entryIndex + 1} of ${examples.length}: ${entry.name}`}
                                            aria-current={entryIndex === index || undefined}
                                        />
                                    ))}

                                    {/* In place of the dots on the narrow layout: eight 44px targets do not fit. */}
                                    <span className={styles.counter}>
                                        {index + 1} / {examples.length}
                                    </span>

                                    <button type="button" onClick={() => go(1)} aria-label="Next example">
                                        &rarr;
                                    </button>
                                </nav>
                            )}
                        </div>
                    </div>
                )}

                <div className={styles.intro}>{children}</div>
            </div>
        </HomeStartContext.Provider>
    );
}
