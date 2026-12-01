import React from 'react';
import Link from 'next/link';
import { NewsletterForm } from './newsletter-form';

interface SiteFooterProps {
  siteName: string;
  tagline: string;
  contactEmail: string;
}

export function SiteFooter({ siteName, tagline, contactEmail }: SiteFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] mt-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-3">
            <Link
              href="/"
              className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]"
            >
              {siteName}
            </Link>
            <p className="text-sm leading-relaxed text-[#475569] dark:text-[#9CA3AF] max-w-sm">
              {tagline}
            </p>
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
              Direct contact:{' '}
              <a
                href={`mailto:${contactEmail}`}
                className="underline underline-offset-4 hover:text-[#0284C7] dark:hover:text-[#7DD3FC]"
              >
                {contactEmail}
              </a>
            </p>
          </div>

          <div className="md:col-span-3 grid grid-cols-2 gap-6 text-sm">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Platform
              </p>
              <ul className="space-y-2 text-[#475569] dark:text-[#9CA3AF]">
                <li>
                  <Link href="/apps" className="hover:text-[#0F172A] dark:hover:text-white">
                    Applications
                  </Link>
                </li>
                <li>
                  <Link href="/projects" className="hover:text-[#0F172A] dark:hover:text-white">
                    Projects
                  </Link>
                </li>
                <li>
                  <Link href="/socials" className="hover:text-[#0F172A] dark:hover:text-white">
                    Social Hub
                  </Link>
                </li>
                <li>
                  <Link href="/blog" className="hover:text-[#0F172A] dark:hover:text-white">
                    Blog &amp; Updates
                  </Link>
                </li>
              </ul>
            </div>
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Studio
              </p>
              <ul className="space-y-2 text-[#475569] dark:text-[#9CA3AF]">
                <li>
                  <Link href="/about" className="hover:text-[#0F172A] dark:hover:text-white">
                    About Me
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-[#0F172A] dark:hover:text-white">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-[#0F172A] dark:hover:text-white">
                    Account &amp; Admin
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="md:col-span-4 space-y-3">
            <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Stay updated on releases
            </p>
            <NewsletterForm compact />
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#C7DCF2] dark:border-[#343944] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#475569] dark:text-[#9CA3AF]">
          <p>&copy; {year} {siteName}. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="hover:text-[#0F172A] dark:hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-[#0F172A] dark:hover:text-white">
              Terms &amp; Conditions
            </Link>
            <Link href="/search" className="hover:text-[#0F172A] dark:hover:text-white">
              Search
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
