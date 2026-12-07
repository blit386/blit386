import Link from 'fumadocs-core/link';
import styles from './not-found.module.css';

/** The 404 page body: fumadocs-ui's `DefaultNotFound` copy in the site's headline type and yellow `nav-button` pill. */
export function NotFound() {
    return (
        <div className={styles.page}>
            <h1 className={styles.code}>404</h1>
            <h2 className={styles.heading}>Page Not Found</h2>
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
