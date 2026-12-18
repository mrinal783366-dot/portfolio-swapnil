import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Download, Star } from 'lucide-react';
import { AppIcon } from './app-icon';
import { AppCover } from './app-cover';

export interface AppCardItem {
  id: number;
  name: string;
  slug: string;
  shortDescription: string;
  categoryName: string;
  logoUrl: string | null;
  coverImageUrl: string | null;
  version: string;
  status: string;
  featured: boolean;
  platforms: string[];
  averageRating: number;
  reviewCount: number;
  downloads?: Array<{
    id: number;
    label: string;
    downloadUrl: string;
    platform?: string;
    fileId?: string;
    fileName?: string;
  }>;
}

export function AppCard({ app }: { app: AppCardItem }) {
  const primaryDownload = app.downloads?.[0];
  const isWebDestination =
    primaryDownload &&
    !primaryDownload.fileId &&
    !primaryDownload.downloadUrl.startsWith('/uploads/') &&
    (primaryDownload.platform?.toLowerCase() === 'web app' ||
      primaryDownload.downloadUrl.toLowerCase().includes('play.google.com') ||
      primaryDownload.downloadUrl.toLowerCase().includes('apps.apple.com'));

  return (
    <article className="group relative flex flex-col rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white/95 dark:bg-[#22252B]/95 backdrop-blur-sm overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[#38BDF8] hover:shadow-[0_18px_40px_-24px_rgba(2,132,199,0.55)]">
      {/* Cover banner (16:9) — uses only the cover image, never the icon */}
      <Link
        href={`/apps/${app.slug}`}
        aria-label={`${app.name} — view details`}
        className="relative block aspect-video overflow-hidden bg-[#E0EEFC] dark:bg-[#181A1F]"
      >
        <AppCover
          src={app.coverImageUrl}
          name={app.name}
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="relative flex flex-1 flex-col px-5 sm:px-6 pb-5 sm:pb-6">
        {/* App icon (1:1 / 4:4) — uses only the icon image */}
        <div className="-mt-9 mb-3 flex items-end justify-between gap-3">
          <Link
            href={`/apps/${app.slug}`}
            aria-label={`${app.name} icon`}
            className="shrink-0"
          >
            <AppIcon
              src={app.logoUrl}
              name={app.name}
              className="h-[72px] w-[72px] rounded-2xl border border-black/5 dark:border-white/10 shadow-lg ring-4 ring-white dark:ring-[#22252B]"
              textClassName="text-2xl"
            />
          </Link>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#9CA3AF]">
          <span className="truncate">
            {app.categoryName} · v{app.version}
          </span>
          <span className="shrink-0 rounded-full bg-[#38BDF8]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#0284C7] dark:text-[#7DD3FC]">
            {app.status}
          </span>
        </div>

        <Link
          href={`/apps/${app.slug}`}
          className="mt-1.5 text-lg font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#0284C7] dark:group-hover:text-[#7DD3FC] transition-colors"
        >
          {app.name}
        </Link>

        <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#9CA3AF] line-clamp-2 flex-1">
          {app.shortDescription}
        </p>

        <div className="mt-4 pt-4 border-t border-[#C7DCF2] dark:border-[#343944] space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#9CA3AF] tabular-nums">
            {app.reviewCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-[#0F172A] dark:text-[#F1F5F9] font-medium">
                <Star className="h-3.5 w-3.5 fill-[#38BDF8] text-[#38BDF8]" />
                {app.averageRating.toFixed(1)} ({app.reviewCount})
              </span>
            ) : (
              <span>{app.platforms.slice(0, 2).join(' · ') || 'Cross-platform'}</span>
            )}
            <Link
              href={`/apps/${app.slug}`}
              className="inline-flex items-center gap-1 font-semibold text-[#0284C7] dark:text-[#7DD3FC] hover:underline whitespace-nowrap shrink-0"
            >
              Details
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            {primaryDownload ? (
              <a
                href={`/api/downloads/${primaryDownload.id}`}
                {...(isWebDestination
                  ? { target: '_blank', rel: 'noopener noreferrer' }
                  : { download: primaryDownload.fileName || '' })}
                className="btn-3d-download flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap"
              >
                <Download className="h-4 w-4 shrink-0" />
                Download v{app.version}
              </a>
            ) : (
              <Link
                href={`/apps/${app.slug}`}
                className="btn-3d-blue flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap"
              >
                Explore Release
                <ArrowUpRight className="h-4 w-4 shrink-0" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
