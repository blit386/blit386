import { DEMOS_ORIGIN } from '../csp';
import styles from './demo-embed.module.css';

interface DemoEmbedProps {
    demo: string;
    title: string;
    fill?: boolean;
    className?: string | undefined;
}

// The demos site isn't running in production during `waku dev`, so local development
// targets the demos package's own dev server (`pnpm --filter blit386-demos run dev`) instead.
const DEMO_SRC = import.meta.env.DEV
    ? (demo: string) => `http://localhost:5173/demos/${demo}.html?embed`
    : (demo: string) => `${DEMOS_ORIGIN}/${demo}?embed`;

export function DemoEmbed({ demo, title, fill = false, className }: DemoEmbedProps) {
    return (
        <div
            className={`not-prose ${fill ? styles.embedFill : styles.embed} ${className ?? ''}`}
            aria-hidden={fill || undefined}
        >
            <iframe
                src={DEMO_SRC(demo)}
                title={title}
                loading="lazy"
                tabIndex={fill ? -1 : undefined}
                className={styles.frame}
                sandbox="allow-scripts allow-same-origin"
            />
        </div>
    );
}
