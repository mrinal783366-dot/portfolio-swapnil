import type { Metadata } from 'next';
import { PublicShell } from '@/components/public-shell';
import { SocialsHub } from '@/components/socials-hub';
import { getActiveSocialAccounts } from '@/src/db/queries.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Social Media Hub',
  description:
    'Follow all official YouTube channels, TikTok accounts, GitHub repositories, X updates, and social profiles in one centralized hub.',
};

export default async function SocialsPage() {
  const accounts = await getActiveSocialAccounts(false);

  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16 space-y-10">
        <div className="max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            Social Media Hub
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#475569] dark:text-[#9CA3AF]">
            Every official channel, devlog feed, code repository, and creative account organized in one place. Multiple accounts per platform are grouped cleanly below.
          </p>
        </div>

        <SocialsHub accounts={accounts} />
      </div>
    </PublicShell>
  );
}
