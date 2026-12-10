import { DEMOS_ORIGIN } from '../csp';
import { flagshipDemos } from '../data/demos';
import styles from './demo-showcase.module.css';

export function DemoShowcase() {
    return (
        <div className={`not-prose ${styles.showcase}`}>
            <h2 className={styles.heading}>Featured demos</h2>

            <div className={styles.grid}>
                {flagshipDemos.map((demo) => (
                    <a
                        key={demo.href}
                        href={demo.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`group ${styles.card}`}
                    >
                        <div className={styles.thumbnail}>
                            {/* loading="lazy" keeps React 19 from hoisting a head preload per thumbnail (BT-915). */}
                            <img
                                src={demo.thumbnail}
                                alt={demo.title}
                                width={320}
                                height={240}
                                loading="lazy"
                                className={styles.thumbnailImage}
                            />
                        </div>

                        <div className={styles.info}>
                            <span className={styles.cardTitle}>{demo.title}</span>
                            <span className={styles.cardDescription}>{demo.description}</span>
                        </div>
                    </a>
                ))}
            </div>

            <div className={styles.footer}>
                <a href={DEMOS_ORIGIN} target="_blank" rel="noopener noreferrer" className={styles.viewAllButton}>
                    View all demos ({new URL(DEMOS_ORIGIN).host})
                </a>
            </div>
        </div>
    );
}
