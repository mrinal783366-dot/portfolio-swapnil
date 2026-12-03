import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Download, Star } from 'lucide-react';
import { SafeImage } from './safe-image';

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
    <article className="group flex flex-col rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white/95 dark:bg-[#22252B]/95 backdrop-blur-sm overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#38BDF8]">
      <Link
        href={`/apps/${app.slug}`}
        className="block aspect-[16/10] overflow-hidden bg-[#E0EEFC] dark:bg-[#2B2F37]"
      >
        <SafeImage
          src={app.coverImageUrl || app.logoUrl}
          alt={`${app.name} preview`}
          fallbackLabel={app.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#9CA3AF] mb-2">
          <span className="truncate">
            {app.categoryName} · v{app.version}
          </span>
          <span className="shrink-0 font-semibold text-[#0284C7] dark:text-[#7DD3FC]">
            {app.status}
          </span>
        </div>

        <Link
          href={`/apps/${app.slug}`}
          className="text-lg font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#0284C7] dark:group-hover:text-[#7DD3FC] transition-colors"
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
