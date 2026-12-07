import Link from 'fumadocs-core/link';
import styles from './not-found.module.css';

/**
 * The 404 page body: fumadocs-ui's `DefaultNotFound` text, its heading in the tab title's sentence case, set in the
 * site's headline type with the yellow `nav-button` pill.
 */
export function NotFound() {
    return (
        <div className={styles.page}>
            <h1 className={styles.code}>404</h1>
            <h2 className={styles.heading}>Page not found</h2>
            <p className={styles.text}>
                The page you are looking for might have been removed, had its name changed, or is temporarily
                unavailable.
            </p>
            <Link href="/" className={styles.home}>
                Back to Home
            </Link>
        </div>
    );
}
