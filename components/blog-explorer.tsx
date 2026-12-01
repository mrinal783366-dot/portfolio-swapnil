'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { SafeImage } from './safe-image';

export interface BlogListItem {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  coverImageUrl: string | null;
  contentType: string;
  categoryName: string;
  categorySlug: string;
  tags: string[];
  publishedAt: string | Date | null;
}

export function BlogExplorer({
  posts,
  categories,
}: {
  posts: BlogListItem[];
  categories: Array<{ id: number; name: string; slug: string }>;
}) {
  const [selectedCat, setSelectedCat] = useState('all');

  const filtered = useMemo(() => {
    if (selectedCat === 'all') return posts;
    return posts.filter((p) => p.categorySlug === selectedCat);
  }, [posts, selectedCat]);

  return (
    <div className="space-y-8">
      <div
        role="group"
        aria-label="Filter articles by category"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          onClick={() => setSelectedCat('all')}
          className={`relative px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            selectedCat === 'all'
              ? 'text-[#082F49] dark:text-[#F8FAFC]'
              : 'btn-3d-secondary'
          }`}
        >
          {selectedCat === 'all' ? (
            <motion.span
              layoutId="blog-cat-pill"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="btn-3d-blue absolute inset-0 rounded-xl"
            />
          ) : null}
          <span className="relative z-10">All Updates</span>
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCat(cat.slug)}
            className={`relative px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              selectedCat === cat.slug
                ? 'text-[#082F49] dark:text-[#F8FAFC]'
                : 'btn-3d-secondary'
            }`}
          >
            {selectedCat === cat.slug ? (
              <motion.span
                layoutId="blog-cat-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="btn-3d-blue absolute inset-0 rounded-xl"
              />
            ) : null}
            <span className="relative z-10">{cat.name}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-12 text-center">
          <p className="text-sm text-[#475569] dark:text-[#9CA3AF]">
            No published articles in this category yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((post) => (
            <article
              key={post.id}
              className="group flex flex-col rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white/95 dark:bg-[#22252B]/95 overflow-hidden hover:border-[#38BDF8] transition-colors"
            >
              <Link
                href={`/blog/${post.slug}`}
                className="aspect-[16/10] bg-[#E0EEFC] dark:bg-[#2B2F37] overflow-hidden"
              >
                <SafeImage
                  src={post.coverImageUrl}
                  alt={post.title}
                  fallbackLabel={post.categoryName}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </Link>
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center gap-2 text-xs text-[#475569] dark:text-[#9CA3AF] mb-2">
                  <span>{post.contentType}</span>
                  <span aria-hidden="true">·</span>
                  <time>
                    {post.publishedAt
                      ? new Date(post.publishedAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })
                      : 'Draft'}
                  </time>
                </div>

                <Link
                  href={`/blog/${post.slug}`}
                  className="text-lg font-semibold leading-snug text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#0284C7] dark:group-hover:text-[#7DD3FC] transition-colors"
                >
                  {post.title}
                </Link>

                <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#9CA3AF] line-clamp-3 flex-1">
                  {post.excerpt}
                </p>

                <div className="mt-4 pt-4 border-t border-[#C7DCF2] dark:border-[#343944] flex items-center justify-between text-xs">
                  <span className="text-[#475569] dark:text-[#9CA3AF] truncate">
                    {post.tags.slice(0, 2).join(' · ')}
                  </span>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#0284C7] dark:text-[#7DD3FC] hover:underline shrink-0"
                  >
                    Read article
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
