'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { ArrowUpRight, Search } from 'lucide-react';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';

interface SearchResults {
  apps: Array<{ id: number; name: string; slug: string; shortDescription: string; status: string; version: string }>;
  posts: Array<{ id: number; title: string; slug: string; excerpt: string; contentType: string }>;
  socials: Array<{ id: number; platform: string; title: string; username: string; profileUrl: string }>;
  categories: Array<{ id: number; name: string; slug: string }>;
}

function SearchContent() {
  const params = useSearchParams();
  const router = useRouter();
  const initialQ = params.get('q') ?? '';
  const [query, setQuery] = useState(initialQ);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);

  useEffect(() => {
    const q = initialQ.trim();
    if (!q) return;
    let active = true;
    Promise.resolve()
      .then(() => {
        if (!active) return null;
        setLoading(true);
        return fetch(`/api/search?q=${encodeURIComponent(q)}`).then((r) => r.json());
      })
      .then((data) => {
        if (active && data) setResults(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialQ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  const hasAny =
    results &&
    (results.apps.length > 0 ||
      results.posts.length > 0 ||
      results.socials.length > 0 ||
      results.categories.length > 0);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16 space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          Search
        </h1>
        <p className="mt-2 text-sm text-[#475569] dark:text-[#9CA3AF]">
          Find applications, projects, blog articles, categories, and social channels.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#475569]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search anything..."
            aria-label="Global search"
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] pl-10 pr-4 py-3 text-sm"
          />
        </div>
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              router.push('/search');
            }}
            className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] px-4 py-3 text-sm font-medium cursor-pointer"
          >
            Clear
          </button>
        ) : null}
        <button
          type="submit"
          className="btn-3d-blue rounded-xl px-5 py-3 text-sm font-semibold cursor-pointer"
        >
          Search
        </button>
      </form>

      {loading ? (
        <div className="space-y-3">
          <div className="h-16 rounded-xl bg-[#E0EEFC] dark:bg-[#22252B] animate-pulse" />
          <div className="h-16 rounded-xl bg-[#E0EEFC] dark:bg-[#22252B] animate-pulse" />
        </div>
      ) : !initialQ.trim() ? (
        <p className="text-sm text-[#475569] dark:text-[#9CA3AF]">
          Enter a keyword above to search across the entire portfolio.
        </p>
      ) : !hasAny ? (
        <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-10 text-center">
          <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
            No results found for &ldquo;{initialQ}&rdquo;.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {results!.apps.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-[#475569] dark:text-[#9CA3AF]">
                Applications &amp; Projects
              </h2>
              <div className="divide-y divide-[#C7DCF2] dark:divide-[#343944] rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B]">
                {results!.apps.map((app) => (
                  <Link
                    key={app.id}
                    href={`/apps/${app.slug}`}
                    className="flex items-center justify-between gap-4 p-4 hover:bg-[#EEF6FF] dark:hover:bg-[#2B2F37]"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {app.name}
                      </p>
                      <p className="text-xs text-[#475569] dark:text-[#9CA3AF] mt-0.5">
                        {app.shortDescription}
                      </p>
                    </div>
                    <span className="text-xs text-[#0284C7] dark:text-[#7DD3FC] shrink-0">
                      v{app.version}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {results!.posts.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-[#475569] dark:text-[#9CA3AF]">
                Blog &amp; Announcements
              </h2>
              <div className="divide-y divide-[#C7DCF2] dark:divide-[#343944] rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B]">
                {results!.posts.map((post) => (
                  <Link
                    key={post.id}
                    href={`/blog/${post.slug}`}
                    className="block p-4 hover:bg-[#EEF6FF] dark:hover:bg-[#2B2F37]"
                  >
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {post.title}
                    </p>
                    <p className="text-xs text-[#475569] dark:text-[#9CA3AF] mt-0.5">
                      {post.excerpt}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {results!.socials.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-[#475569] dark:text-[#9CA3AF]">
                Social Channels
              </h2>
              <div className="divide-y divide-[#C7DCF2] dark:divide-[#343944] rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B]">
                {results!.socials.map((soc) => (
                  <a
                    key={soc.id}
                    href={soc.profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-4 hover:bg-[#EEF6FF] dark:hover:bg-[#2B2F37]"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {soc.title}
                      </p>
                      <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                        {soc.platform} · {soc.username}
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-[#475569]" />
                  </a>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#EEF6FF] dark:bg-[#181A1F]">
      <SiteHeader siteName="Swapnil Biswas" />
      <main className="flex-1">
        <Suspense fallback={<div className="p-12 text-center text-sm">Loading search...</div>}>
          <SearchContent />
        </Suspense>
      </main>
      <SiteFooter
        siteName="Swapnil Biswas"
        tagline="Independent software studio crafting fast, minimalist applications."
        contactEmail="hello@swapnilbiswas.dev"
      />
    </div>
  );
}
