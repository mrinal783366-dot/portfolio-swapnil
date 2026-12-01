'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { SafeImage } from './safe-image';

interface MediaItem {
  id: number;
  mediaType: string;
  mediaUrl: string;
  altText: string | null;
}

export function MediaGallery({
  media,
  appName,
}: {
  media: MediaItem[];
  appName: string;
}) {
  const [selected, setSelected] = useState<MediaItem | null>(null);

  if (media.length === 0) return null;

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {media.map((item) =>
          item.mediaType === 'video' ? (
            <div
              key={item.id}
              className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] overflow-hidden bg-black aspect-video"
            >
              <video
                src={item.mediaUrl}
                controls
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelected(item)}
              aria-label={`View screenshot: ${item.altText || appName}`}
              className="group rounded-2xl border border-[#C7DCF2] dark:border-[#343944] overflow-hidden bg-[#E0EEFC] dark:bg-[#22252B] aspect-video text-left cursor-pointer"
            >
              <SafeImage
                src={item.mediaUrl}
                alt={item.altText || `${appName} screenshot`}
                fallbackLabel={appName}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </button>
          )
        )}
      </div>

      {selected ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Screenshot lightbox"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setSelected(null)}
        >
          <button
            type="button"
            onClick={() => setSelected(null)}
            aria-label="Close lightbox"
            className="absolute top-5 right-5 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <div
            className="max-w-5xl w-full space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={selected.mediaUrl}
              alt={selected.altText || `${appName} preview`}
              referrerPolicy="no-referrer"
              className="w-full max-h-[80vh] object-contain rounded-xl"
            />
            {selected.altText ? (
              <p className="text-center text-xs text-neutral-300">
                {selected.altText}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
