'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import {
  SocialPlatformIcon,
  getSocialBrandBadgeClass,
} from './social-icon';
import { trackActionEvent } from './analytics-tracker';

export interface SocialAccountItem {
  id: number;
  platform: string;
  title: string;
  username: string;
  profileUrl: string;
  imageUrl: string | null;
  description: string | null;
  followerCount: string | null;
  featured: boolean;
}

export function SocialsHub({ accounts }: { accounts: SocialAccountItem[] }) {
  const [selectedPlatform, setSelectedPlatform] = useState('All');

  const platforms = useMemo(() => {
    const set = new Set<string>();
    for (const acc of accounts) set.add(acc.platform);
    return ['All', ...Array.from(set)];
  }, [accounts]);

  const filtered = useMemo(() => {
    if (selectedPlatform === 'All') return accounts;
    return accounts.filter((a) => a.platform === selectedPlatform);
  }, [accounts, selectedPlatform]);

  return (
    <div className="space-y-8">
      <div
        role="group"
        aria-label="Filter social channels by platform"
        className="flex flex-wrap items-center gap-2"
      >
        {platforms.map((plat) => (
          <button
            key={plat}
            type="button"
            onClick={() => setSelectedPlatform(plat)}
            className={`relative px-4 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              selectedPlatform === plat
                ? 'text-[#082F49] dark:text-[#F8FAFC]'
                : 'btn-3d-secondary'
            }`}
          >
            {selectedPlatform === plat ? (
              <motion.span
                layoutId="socials-plat-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="btn-3d-blue absolute inset-0 rounded-xl"
              />
            ) : null}
            <span className="relative z-10">{plat}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-12 text-center">
          <p className="text-sm text-[#475569] dark:text-[#9CA3AF]">
            No active social accounts found for this platform.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((acc) => (
            <a
              key={acc.id}
              href={acc.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackActionEvent({
                  eventName: 'social_click',
                  pagePath: '/socials',
                  socialId: acc.id,
                })
              }
              className="group flex flex-col justify-between rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white/95 dark:bg-[#22252B]/95 p-6 transition-all hover:border-[#38BDF8] hover:-translate-y-0.5"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${getSocialBrandBadgeClass(
                        acc.platform
                      )}`}
                    >
                      <SocialPlatformIcon platform={acc.platform} className="h-6 w-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#475569] dark:text-[#9CA3AF] flex items-center gap-1.5">
                        <span>{acc.platform}</span>
                        {acc.featured ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#0284C7] dark:text-[#7DD3FC] font-semibold">Featured</span>
                          </>
                        ) : null}
                      </p>
                      <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate mt-0.5">
                        {acc.title}
                      </h2>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[#475569] dark:text-[#9CA3AF] group-hover:text-[#0284C7] dark:group-hover:text-[#7DD3FC] shrink-0" />
                </div>

                {acc.description ? (
                  <p className="mt-4 text-sm leading-relaxed text-[#475569] dark:text-[#9CA3AF]">
                    {acc.description}
                  </p>
                ) : null}
              </div>

              <div className="mt-5 pt-4 border-t border-[#C7DCF2] dark:border-[#343944] flex items-center justify-between text-xs text-[#475569] dark:text-[#9CA3AF] tabular-nums">
                <span className="font-mono">{acc.username}</span>
                {acc.followerCount ? <span>{acc.followerCount}</span> : null}
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
