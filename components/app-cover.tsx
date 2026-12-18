'use client';

import React, { useEffect, useState } from 'react';

interface AppCoverProps {
  src?: string | null;
  name: string;
  className?: string;
}

/**
 * 16:9 cover banner. Uses only the app's `coverImageUrl`; when no cover is
 * uploaded it renders a branded gradient placeholder rather than stretching
 * the square app icon into a wide slot.
 */
export function AppCover({ src, name, className = '' }: AppCoverProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={`${name} cover`}
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  const initial = (name.trim().charAt(0) || 'A').toUpperCase();
  return (
    <div
      role="img"
      aria-label={`${name} cover placeholder`}
      className="relative h-full w-full overflow-hidden bg-[#0B1220]"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 120% at 12% 10%, rgba(56,189,248,0.42) 0%, rgba(56,189,248,0) 55%), radial-gradient(110% 120% at 88% 92%, rgba(99,102,241,0.48) 0%, rgba(99,102,241,0) 58%), linear-gradient(135deg, #0B1220 0%, #0F172A 55%, #111827 100%)',
        }}
      />
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(rgba(125,211,252,0.65) 1px, transparent 1px)',
          backgroundSize: '16px 16px',
        }}
      />
      <span
        aria-hidden="true"
        className="absolute -bottom-5 right-4 select-none text-[7.5rem] font-black leading-none tracking-tighter text-white/10"
      >
        {initial}
      </span>
      <div className="absolute left-4 top-4 inline-flex max-w-[75%] items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/80 backdrop-blur-sm">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#38BDF8]" />
        <span className="truncate">{name}</span>
      </div>
    </div>
  );
}
