'use client';

import React, { useEffect, useState } from 'react';

interface AppIconProps {
  src?: string | null;
  name: string;
  /**
   * Size, rounding, border and shadow classes. `aspect-square` and
   * `overflow-hidden` are always applied so the icon renders at a strict 1:1
   * (4:4) ratio regardless of the source image dimensions.
   */
  className?: string;
  /** Typography class for the fallback initial. */
  textClassName?: string;
}

/**
 * Square (1:1) app icon tile. Uses only the app's `logoUrl`; when no icon is
 * set it shows a branded initial tile instead of borrowing the cover image.
 */
export function AppIcon({
  src,
  name,
  className = '',
  textClassName = 'text-lg',
}: AppIconProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const initial = (name.trim().charAt(0) || 'A').toUpperCase();
  const base = `relative flex aspect-square shrink-0 items-center justify-center overflow-hidden ${className}`;

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={`${name} icon`}
        className={`${base} bg-gradient-to-br from-[#38BDF8] via-[#0EA5E9] to-[#6366F1] text-white`}
      >
        <span aria-hidden="true" className={`font-bold leading-none ${textClassName}`}>
          {initial}
        </span>
      </div>
    );
  }

  return (
    <div className={`${base} bg-white dark:bg-[#181A1F]`}>
      <img
        src={src}
        alt={`${name} icon`}
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="h-full w-full object-contain"
      />
    </div>
  );
}
