'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin-shell';
import { useAuth, useToast } from '@/components/providers';

interface CategoryRow {
  id: number;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
}

export default function AdminSettingsPage() {
  const { idToken, sessionUser } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [siteName, setSiteName] = useState('');
  const [heroTitle, setHeroTitle] = useState('');
  const [heroSubtitle, setHeroSubtitle] = useState('');
  const [announcementBanner, setAnnouncementBanner] = useState('');
  const [footerTagline, setFooterTagline] = useState('');
  const [seoDefaultTitle, setSeoDefaultTitle] = useState('');
  const [seoDefaultDescription, setSeoDefaultDescription] = useState('');

  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const loadSettings = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/profile', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        const s = data.settings ?? {};
        setSiteName(s.site_name ?? '');
        setHeroTitle(s.hero_title ?? '');
        setHeroSubtitle(s.hero_subtitle ?? '');
        setAnnouncementBanner(s.announcement_banner ?? '');
        setFooterTagline(s.footer_tagline ?? '');
        setSeoDefaultTitle(s.seo_default_title ?? '');
        setSeoDefaultDescription(s.seo_default_description ?? '');
        setCategories(data.categories ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [idToken]);

  useEffect(() => {
    if (!idToken || sessionUser?.role !== 'admin') return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadSettings();
    });
    return () => {
      active = false;
    };
  }, [idToken, sessionUser?.role, loadSettings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          section: 'settings',
          data: {
            site_name: siteName,
            hero_title: heroTitle,
            hero_subtitle: heroSubtitle,
            announcement_banner: announcementBanner,
            footer_tagline: footerTagline,
            seo_default_title: seoDefaultTitle,
            seo_default_description: seoDefaultDescription,
          },
        }),
      });
      if (!res.ok) {
        toast('Failed to save site settings.', 'error');
      } else {
        toast('Website settings saved.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken || !catName.trim()) return;
    const res = await fetch('/api/admin/profile', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        section: 'category',
        data: {
          name: catName,
          description: catDesc,
          sortOrder: categories.length,
        },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || 'Failed to add category.', 'error');
    } else {
      toast('Category created.');
      setCatName('');
      setCatDesc('');
      loadSettings();
    }
  };

  const handleDeleteCategory = async (cat: CategoryRow) => {
    if (!idToken) return;
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    const res = await fetch(`/api/admin/profile?section=category&id=${cat.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      toast('Category deleted.');
    }
  };

  return (
    <AdminShell title="Site Settings">
      {loading ? (
        <div className="h-64 rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] animate-pulse" />
      ) : (
        <div className="space-y-8 max-w-4xl">
          <form onSubmit={handleSaveSettings} className="space-y-5">
            <div>
              <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Website Copy &amp; Global SEO
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#9CA3AF] mt-0.5">
                Customize homepage hero messaging, announcement bar, footer tagline, and metadata defaults.
              </p>
            </div>

            <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                    Site Name
                  </label>
                  <input
                    value={siteName}
                    onChange={(e) => setSiteName(e.target.value)}
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                    Announcement Banner (leave blank to hide)
                  </label>
                  <input
                    value={announcementBanner}
                    onChange={(e) => setAnnouncementBanner(e.target.value)}
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                  Homepage Hero Title
                </label>
                <input
                  value={heroTitle}
                  onChange={(e) => setHeroTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                  Homepage Hero Subtitle
                </label>
                <textarea
                  rows={2}
                  value={heroSubtitle}
                  onChange={(e) => setHeroSubtitle(e.target.value)}
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                  Footer Tagline
                </label>
                <input
                  value={footerTagline}
                  onChange={(e) => setFooterTagline(e.target.value)}
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#C7DCF2] dark:border-[#343944]">
                <div>
                  <label className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                    Default SEO Title
                  </label>
                  <input
                    value={seoDefaultTitle}
                    onChange={(e) => setSeoDefaultTitle(e.target.value)}
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                    Default SEO Description
                  </label>
                  <input
                    value={seoDefaultDescription}
                    onChange={(e) => setSeoDefaultDescription(e.target.value)}
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="btn-3d-blue rounded-xl px-6 py-2.5 text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Website Settings'}
            </button>
          </form>

          {/* App Categories Manager */}
          <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-5">
            <div>
              <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Application Categories
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                Used to organize and filter applications on /apps and /projects.
              </p>
            </div>

            <form onSubmit={handleAddCategory} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Category name"
                className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
              />
              <input
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Short description"
                className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] dark:bg-[#F1F5F9] text-white dark:text-[#181A1F] px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Category
              </button>
            </form>

            <div className="divide-y divide-[#C7DCF2] dark:divide-[#343944] text-sm">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="py-2.5 flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                      {cat.name}
                    </span>
                    <span className="ml-2 text-xs font-mono text-[#475569] dark:text-[#9CA3AF]">
                      /{cat.slug}
                    </span>
                    {cat.description ? (
                      <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                        {cat.description}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat)}
                    aria-label={`Delete category ${cat.name}`}
                    className="p-1.5 text-[#475569] hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
