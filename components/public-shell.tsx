import React from 'react';
import { getSiteIdentity } from '@/src/db/queries.ts';
import { SiteHeader } from './site-header';
import { SiteFooter } from './site-footer';
import { AnalyticsTracker } from './analytics-tracker';
import { InteractiveBackdrop } from './interactive-backdrop';
import { ScrollProgressBar } from './motion-section';

export async function PublicShell({
  children,
  trackAppId,
}: {
  children: React.ReactNode;
  trackAppId?: number;
}) {
  const { profile, settings } = await getSiteIdentity();
  const siteName = settings.site_name || profile.displayName;
  const announcementBanner = settings.announcement_banner || '';
  const tagline =
    settings.footer_tagline ||
    'Independent software studio crafting fast, minimalist applications.';

  return (
    <div className="relative min-h-screen flex flex-col overflow-x-clip bg-[#EEF6FF] dark:bg-[#181A1F]">
      <ScrollProgressBar />
      <InteractiveBackdrop />
      <div className="relative z-10 flex min-h-screen flex-col">
        <SiteHeader siteName={siteName} announcementBanner={announcementBanner} />
        <AnalyticsTracker appId={trackAppId} />
        <main className="flex-1">{children}</main>
        <SiteFooter
          siteName={siteName}
          tagline={tagline}
          contactEmail={profile.contactEmail}
        />
      </div>
    </div>
  );
}
