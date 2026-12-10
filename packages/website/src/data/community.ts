export type CommunityPlatform = 'github' | 'discord' | 'bluesky' | 'mastodon';

export type CommunityDestination = {
    label: string;
    platform: CommunityPlatform;
    url: string;
};

export const communityDestinations: CommunityDestination[] = [
    {
        label: 'Discord',
        platform: 'discord',
        url: 'https://discord.gg/tC2wGt88Uj',
    },
    {
        label: 'Mastodon',
        platform: 'mastodon',
        url: 'https://mastodon.gamedev.place/@blit386',
    },
    {
        label: 'Bluesky',
        platform: 'bluesky',
        url: 'https://bsky.app/profile/blit386.bsky.social',
    },
    {
        label: 'GitHub Releases',
        platform: 'github',
        url: 'https://github.com/blit386/blit386/releases',
    },
    {
        label: 'GitHub Discussions',
        platform: 'github',
        url: 'https://github.com/blit386/blit386/discussions',
    },
    {
        label: 'GitHub Issues',
        platform: 'github',
        url: 'https://github.com/blit386/blit386/issues',
    },
];
