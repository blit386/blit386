import { communityDestinations } from '../data/community';
import styles from './community-connect.module.css';

interface CommunityConnectProps {
    title?: string;
    className?: string;
}

export function CommunityConnect({ title = 'Connect', className }: CommunityConnectProps) {
    return (
        <section className={className}>
            <h2 className={styles.heading}>{title}</h2>

            <ul>
                {communityDestinations.map((dest) => (
                    <li key={`${dest.platform}:${dest.label}`}>
                        <a href={dest.url} target="_blank" rel="noopener noreferrer">
                            {dest.label}
                        </a>
                    </li>
                ))}
            </ul>
        </section>
    );
}
