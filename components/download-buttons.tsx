'use client';

import React from 'react';
import { Download, ExternalLink, Sparkles } from 'lucide-react';

interface DownloadDestination {
  id: number;
  platform: string;
  label: string;
  downloadUrl: string;
  fileId?: string | null;
  fileName?: string | null;
  version: string | null;
}

function isWebOrStoreDestination(dl: DownloadDestination): boolean {
  if (dl.fileId || dl.downloadUrl.startsWith('/uploads/')) return false;
  const url = dl.downloadUrl.toLowerCase();
  if (
    url.includes('play.google.com') ||
    url.includes('apps.apple.com') ||
    dl.platform.toLowerCase() === 'web app'
  ) {
    return true;
  }
  return false;
}

export function DownloadButtons({
  downloads,
}: {
  appId?: number;
  appSlug?: string;
  downloads: DownloadDestination[];
}) {
  if (downloads.length === 0) {
    return (
      <p className="text-sm text-[#475569] dark:text-[#9CA3AF]">
        No public download binaries are currently published for this release.
      </p>
    );
  }

  return (
    <div className="space-y-3.5">
      {downloads.map((dl, idx) => {
        const externalWeb = isWebOrStoreDestination(dl);
        const linkProps = externalWeb
          ? { target: '_blank' as const, rel: 'noopener noreferrer' }
          : { download: dl.fileName || '' };

        return idx === 0 ? (
          <a
            key={dl.id}
            href={`/api/downloads/${dl.id}`}
            {...linkProps}
            className="btn-3d-download flex w-full items-center justify-between gap-4 rounded-2xl px-6 py-4.5 text-base font-bold"
          >
            <span className="flex items-center gap-3.5 min-w-0">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/65 text-[#082F49] shadow-xs shrink-0">
                <Download className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-base sm:text-lg leading-tight">
                  {dl.label}
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-[#0C4A6E] opacity-90">
                  <Sparkles className="h-3.5 w-3.5" />
                  Primary Release · {dl.platform}
                </span>
              </span>
            </span>
            <span className="flex items-center gap-2 rounded-xl bg-white/55 px-3.5 py-2 text-xs font-bold text-[#082F49] shrink-0 tabular-nums">
              {dl.version ? `v${dl.version}` : dl.platform}
              {externalWeb ? (
                <ExternalLink className="h-4 w-4" />
              ) : (
                <Download className="h-4 w-4" />
              )}
            </span>
          </a>
        ) : null;
      })}

      {downloads.length > 1 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {downloads.slice(1).map((dl) => {
            const externalWeb = isWebOrStoreDestination(dl);
            const linkProps = externalWeb
              ? { target: '_blank' as const, rel: 'noopener noreferrer' }
              : { download: dl.fileName || '' };

            return (
              <a
                key={dl.id}
                href={`/api/downloads/${dl.id}`}
                {...linkProps}
                className="btn-3d-blue flex items-center justify-between gap-3 rounded-xl px-5 py-3.5 text-sm font-bold"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Download className="h-4 w-4 shrink-0" />
                  <span className="truncate">{dl.label}</span>
                </span>
                <span className="flex items-center gap-1.5 text-xs font-semibold opacity-90 shrink-0 tabular-nums">
                  {dl.version ? `v${dl.version}` : dl.platform}
                  {externalWeb ? (
                    <ExternalLink className="h-3.5 w-3.5" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                </span>
              </a>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
