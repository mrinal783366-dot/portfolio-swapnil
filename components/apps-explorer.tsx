'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Search } from 'lucide-react';
import { filterAndSortApps } from '@/lib/portfolio-logic';
import { AppCard, AppCardItem } from './app-card';

interface CategoryItem {
  id: number;
  name: string;
  slug: string;
}

interface AppsExplorerProps {
  apps: Array<
    AppCardItem & {
      categorySlug: string | null;
      sortOrder: number;
      createdAt: string;
    }
  >;
  categories: CategoryItem[];
  heading: string;
  subheading: string;
}

const STATUS_TABS = [
  { value: 'all', label: 'All Apps' },
  { value: 'Released', label: 'Released' },
  { value: 'In Development', label: 'Under Development' },
  { value: 'Coming Soon', label: 'Upcoming' },
  { value: 'Beta', label: 'Beta' },
];

export function AppsExplorer({
  apps,
  categories,
  heading,
  subheading,
}: AppsExplorerProps) {
  const [query, setQuery] = useState('');
  const [categorySlug, setCategorySlug] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [platform, setPlatform] = useState('all');
  const [sort, setSort] = useState<'featured' | 'latest' | 'popular'>('featured');

  const allPlatforms = useMemo(() => {
    const set = new Set<string>();
    for (const app of apps) {
      for (const p of app.platforms) set.add(p);
    }
    return Array.from(set).sort();
  }, [apps]);

  const filtered = useMemo(() => {
    const base = filterAndSortApps(apps, {
      query,
      categorySlug,
      platform,
      sort,
    });
    if (statusFilter === 'all') return base;
    return base.filter((a) => a.status === statusFilter);
  }, [apps, query, categorySlug, statusFilter, platform, sort]);

  const resetFilters = () => {
    setQuery('');
    setCategorySlug('all');
    setStatusFilter('all');
    setPlatform('all');
    setSort('featured');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16">
      <div className="max-w-2xl mb-10">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          {heading}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#475569] dark:text-[#9CA3AF]">
          {subheading}
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="space-y-4 mb-10">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#0284C7] dark:text-[#7DD3FC]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search applications by name or description..."
              aria-label="Search applications"
              className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] pl-10 pr-4 py-2.5 text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#475569] dark:placeholder:text-[#9CA3AF] focus:border-[#38BDF8] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-3">
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              aria-label="Filter by platform"
              className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#38BDF8] focus:outline-none"
            >
              <option value="all">All Platforms</option>
              {allPlatforms.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              value={sort}
              onChange={(e) =>
                setSort(e.target.value as 'featured' | 'latest' | 'popular')
              }
              aria-label="Sort applications"
              className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#38BDF8] focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="latest">Sort: Latest</option>
              <option value="popular">Sort: Popular</option>
            </select>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div
          role="group"
          aria-label="Filter by status"
          className="flex flex-wrap items-center gap-2"
        >
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                statusFilter === tab.value
                  ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#7DD3FC]'
                  : 'border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] text-[#475569] dark:text-[#9CA3AF] hover:border-[#38BDF8]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Category Segmented Toggle Buttons */}
        <div
          role="group"
          aria-label="Filter by category"
          className="flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            onClick={() => setCategorySlug('all')}
            className={`relative px-4 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              categorySlug === 'all'
                ? 'text-[#082F49] dark:text-[#F8FAFC]'
                : 'btn-3d-secondary'
            }`}
          >
            {categorySlug === 'all' ? (
              <motion.span
                layoutId="apps-cat-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="btn-3d-blue absolute inset-0 rounded-xl"
              />
            ) : null}
            <span className="relative z-10">All Categories</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategorySlug(cat.slug)}
              className={`relative px-4 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                categorySlug === cat.slug
                  ? 'text-[#082F49] dark:text-[#F8FAFC]'
                  : 'btn-3d-secondary'
              }`}
            >
              {categorySlug === cat.slug ? (
                <motion.span
                  layoutId="apps-cat-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="btn-3d-blue absolute inset-0 rounded-xl"
                />
              ) : null}
              <span className="relative z-10">{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-12 text-center space-y-4">
          <p className="text-base font-medium text-[#0F172A] dark:text-[#F1F5F9]">
            {apps.length === 0
              ? 'No applications have been added yet.'
              : 'No applications match your current filters.'}
          </p>
          <p className="text-sm text-[#475569] dark:text-[#9CA3AF]">
            {apps.length === 0
              ? 'Add and publish applications from the Admin Panel to display them here.'
              : 'Try clearing your search query or switching back to all categories.'}
          </p>
          {apps.length > 0 ? (
            <button
              type="button"
              onClick={resetFilters}
              className="btn-3d-blue inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-bold cursor-pointer"
            >
              Reset Filters
            </button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((app) => (
            <AppCard key={app.id} app={app} />
          ))}
        </div>
      )}
    </div>
  );
}
