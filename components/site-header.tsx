'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import {
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useAuth, useTheme } from './providers';

interface SiteHeaderProps {
  siteName: string;
  announcementBanner?: string;
}

const navLinks = [
  { href: '/apps', label: 'Apps' },
  { href: '/projects', label: 'Projects' },
  { href: '/socials', label: 'Socials' },
  { href: '/about', label: 'About' },
  { href: '/blog', label: 'Blog' },
];

export function SiteHeader({ siteName, announcementBanner }: SiteHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const { sessionUser } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{
    apps: Array<{ id: number; name: string; slug: string; shortDescription: string; status: string }>;
    posts: Array<{ id: number; title: string; slug: string; contentType: string }>;
    socials: Array<{ id: number; platform: string; title: string; username: string; profileUrl: string }>;
  } | null>(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!searchOpen) return;
    const timer = setTimeout(async () => {
      const q = searchQuery.trim();
      if (!q) {
        setSearchResults(null);
        return;
      }
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data);
        }
      } finally {
        setSearching(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery, searchOpen]);

  const ThemeIcon = resolvedTheme === 'dark' ? Sun : Moon;
  const themeLabel =
    resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <>
      {announcementBanner && announcementBanner.trim() ? (
        <div className="border-b border-[#C7DCF2] dark:border-[#343944] bg-[#E0EEFC] dark:bg-[#22252B] px-4 py-1.5 text-center text-xs text-[#475569] dark:text-[#9CA3AF]">
          {announcementBanner}
        </div>
      ) : null}

      <header className="sticky top-0 z-40 border-b border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF]/90 dark:bg-[#181A1F]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <Link
            href="/"
            className="inline-flex items-baseline gap-1.5 whitespace-nowrap shrink-0 group"
          >
            <span className="text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#0284C7] dark:group-hover:text-[#7DD3FC] transition-colors">
              {siteName}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#0284C7] dark:text-[#38BDF8]">
              Portfolio
            </span>
          </Link>

          {/* Zone 2: 5 Clean Single-Line Nav Links */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#475569] dark:text-[#9CA3AF]"
          >
            {navLinks.map((link) => {
              const active =
                pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#0F172A] dark:hover:text-[#F1F5F9] ${
                    active ? 'text-[#0F172A] dark:text-[#F1F5F9] font-semibold' : ''
                  }`}
                >
                  {link.label}
                  {active ? (
                    <motion.span
                      layoutId="header-nav-indicator"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-x-0 -bottom-[21px] h-[2.5px] bg-gradient-to-r from-[#7DD3FC] via-[#38BDF8] to-[#2563EB]"
                    />
                  ) : null}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action + 3D Light Blue Utility Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open global search"
              className="btn-3d-secondary inline-flex h-9 w-9 items-center justify-center rounded-xl cursor-pointer focus-visible:outline-2 focus-visible:outline-[#38BDF8]"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              aria-label={themeLabel}
              title={themeLabel}
              className="relative inline-flex h-8 w-14 items-center rounded-full border border-[#38BDF8] dark:border-[#4B5262] bg-gradient-to-b from-[#BAE6FD] to-[#7DD3FC] dark:from-[#32363F] dark:to-[#21242B] p-1 shadow-[inset_0_2px_4px_rgba(2,132,199,0.2),0_3px_0_#0284C7] dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.5),0_3px_0_#101216] transition-all hover:brightness-105 focus-visible:outline-2 focus-visible:outline-[#38BDF8] cursor-pointer"
            >
              <motion.span
                initial={false}
                animate={{ x: resolvedTheme === 'dark' ? 24 : 0 }}
                transition={{ type: 'spring', stiffness: 460, damping: 30 }}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-b from-white to-[#E0F2FE] dark:from-[#4B5262] dark:to-[#32363F] text-[#0369A1] dark:text-[#F8FAFC] shadow-[0_2px_5px_rgba(2,132,199,0.4)] dark:shadow-[0_2px_5px_rgba(0,0,0,0.5)]"
              >
                <ThemeIcon className="h-3.5 w-3.5" />
              </motion.span>
            </button>

            <Link
              href={sessionUser?.role === 'admin' ? '/admin' : '/contact'}
              className="btn-3d-blue hidden sm:inline-flex items-center justify-center rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]"
            >
              {sessionUser?.role === 'admin' ? 'Admin' : 'Contact'}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="btn-3d-secondary inline-flex md:hidden h-9 w-9 items-center justify-center rounded-xl cursor-pointer"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen ? (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-4 py-4 flex flex-col gap-1.5"
          >
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#E0EEFC] dark:hover:bg-[#2B2F37]"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#E0EEFC] dark:hover:bg-[#2B2F37]"
            >
              Contact
            </Link>
            <Link
              href={sessionUser?.role === 'admin' ? '/admin' : '/login'}
              onClick={() => setMobileOpen(false)}
              className="btn-3d-blue mt-2 rounded-xl px-3 py-2.5 text-center text-sm font-bold"
            >
              {sessionUser?.role === 'admin'
                ? 'Admin Dashboard'
                : sessionUser
                ? 'Account'
                : 'Sign In'}
            </Link>
          </nav>
        ) : null}
      </header>

      {/* Instant Search Modal */}
      {searchOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search portfolio"
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/55 backdrop-blur-xs pt-20 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-3 border-b border-[#C7DCF2] dark:border-[#343944] px-4 py-3"
            >
              <Search className="h-4 w-4 text-[#0284C7] dark:text-[#7DD3FC]" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search applications, blog articles, or social channels..."
                aria-label="Search query"
                className="flex-1 bg-transparent text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#475569] dark:placeholder:text-[#9CA3AF] focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="btn-3d-secondary rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer"
                >
                  Clear
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="btn-3d-secondary rounded-lg p-1.5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </form>

            <div className="max-h-96 overflow-y-auto p-4 space-y-4">
              {searching ? (
                <p className="text-sm text-[#475569] dark:text-[#9CA3AF]">Searching...</p>
              ) : !searchQuery.trim() ? (
                <p className="text-sm text-[#475569] dark:text-[#9CA3AF]">
                  Type to search applications, technical essays, or social channels, or press Enter for full results.
                </p>
              ) : searchResults &&
                searchResults.apps.length === 0 &&
                searchResults.posts.length === 0 &&
                searchResults.socials.length === 0 ? (
                <p className="text-sm text-[#475569] dark:text-[#9CA3AF]">
                  No matching results for &ldquo;{searchQuery}&rdquo;.
                </p>
              ) : searchResults ? (
                <>
                  {searchResults.apps.length > 0 ? (
                    <div>
                      <p className="text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-2">
                        Applications
                      </p>
                      <div className="space-y-1">
                        {searchResults.apps.map((app) => (
                          <Link
                            key={app.id}
                            href={`/apps/${app.slug}`}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-[#E0EEFC] dark:hover:bg-[#2B2F37]"
                          >
                            <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                              {app.name}
                            </span>
                            <span className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                              {app.status}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {searchResults.posts.length > 0 ? (
                    <div>
                      <p className="text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-2">
                        Blog &amp; Updates
                      </p>
                      <div className="space-y-1">
                        {searchResults.posts.map((post) => (
                          <Link
                            key={post.id}
                            href={`/blog/${post.slug}`}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-[#E0EEFC] dark:hover:bg-[#2B2F37]"
                          >
                            <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                              {post.title}
                            </span>
                            <span className="text-xs text-[#475569] dark:text-[#9CA3AF] shrink-0 ml-2">
                              {post.contentType}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {searchResults.socials.length > 0 ? (
                    <div>
                      <p className="text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-2">
                        Social Channels
                      </p>
                      <div className="space-y-1">
                        {searchResults.socials.map((soc) => (
                          <a
                            key={soc.id}
                            href={soc.profileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-[#E0EEFC] dark:hover:bg-[#2B2F37]"
                          >
                            <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                              {soc.title}
                            </span>
                            <span className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                              {soc.platform} · {soc.username}
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
