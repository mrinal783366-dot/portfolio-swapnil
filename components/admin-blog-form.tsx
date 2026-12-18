'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useToast } from './providers';
import { AdminImageField } from './admin-image-field';
import { slugify } from '@/lib/validation';

export interface BlogFormInitial {
  id?: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  authorName: string;
  categoryId: number | null;
  contentType: string;
  tags: string[];
  status: 'draft' | 'published';
  seoTitle: string;
  seoDescription: string;
}

const emptyPost: BlogFormInitial = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  coverImageUrl: '',
  authorName: 'Swapnil Biswas',
  categoryId: null,
  contentType: 'Development Updates',
  tags: [],
  status: 'draft',
  seoTitle: '',
  seoDescription: '',
};

export function AdminBlogForm({
  initial,
  categories,
}: {
  initial?: BlogFormInitial;
  categories: Array<{ id: number; name: string }>;
}) {
  const router = useRouter();
  const { idToken } = useAuth();
  const { toast } = useToast();

  const [form, setForm] = useState<BlogFormInitial>(initial ?? emptyPost);
  const [tagsInput, setTagsInput] = useState((initial?.tags ?? []).join(', '));
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(initial?.id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) return;
    setSaving(true);

    const payload = {
      ...form,
      slug: form.slug.trim() || slugify(form.title),
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    };

    try {
      const res = await fetch(
        isEdit ? `/api/admin/blog/${initial!.id}` : '/api/admin/blog',
        {
          method: isEdit ? 'PATCH' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Failed to save blog post.', 'error');
      } else {
        toast(isEdit ? 'Post updated.' : 'Post created.');
        router.push('/admin/blog');
      }
    } catch {
      toast('Network error saving post.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-5"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="post-title" className="block text-xs font-medium text-[#475569] mb-1">
            Article Title
          </label>
          <input
            id="post-title"
            required
            value={form.title}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                title: e.target.value,
                slug: isEdit ? prev.slug : slugify(e.target.value),
              }))
            }
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="post-slug" className="block text-xs font-medium text-[#475569] mb-1">
            Slug
          </label>
          <input
            id="post-slug"
            required
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm font-mono"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="post-type" className="block text-xs font-medium text-[#475569] mb-1">
            Content Type
          </label>
          <select
            id="post-type"
            value={form.contentType}
            onChange={(e) => setForm({ ...form, contentType: e.target.value })}
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
          >
            <option value="Development Updates">Development Updates</option>
            <option value="App Releases">App Releases</option>
            <option value="New Features">New Features</option>
            <option value="Tutorials">Tutorials</option>
            <option value="Announcements">Announcements</option>
            <option value="Technical Articles">Technical Articles</option>
          </select>
        </div>
        <div>
          <label htmlFor="post-cat" className="block text-xs font-medium text-[#475569] mb-1">
            Category
          </label>
          <select
            id="post-cat"
            value={form.categoryId ?? ''}
            onChange={(e) =>
              setForm({
                ...form,
                categoryId: e.target.value ? Number(e.target.value) : null,
              })
            }
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
          >
            <option value="">General</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="post-status" className="block text-xs font-medium text-[#475569] mb-1">
            Publish Status
          </label>
          <select
            id="post-status"
            value={form.status}
            onChange={(e) =>
              setForm({
                ...form,
                status: e.target.value as 'draft' | 'published',
              })
            }
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="post-excerpt" className="block text-xs font-medium text-[#475569] mb-1">
          Excerpt
        </label>
        <textarea
          id="post-excerpt"
          required
          rows={2}
          value={form.excerpt}
          onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
          className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
        />
      </div>

      <div>
        <label htmlFor="post-content" className="block text-xs font-medium text-[#475569] mb-1">
          Markdown Content
        </label>
        <textarea
          id="post-content"
          required
          rows={12}
          value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })}
          className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm font-mono"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <AdminImageField
          id="post-cover"
          label="Cover Image URL"
          variant="cover"
          value={form.coverImageUrl}
          onChange={(url) => setForm({ ...form, coverImageUrl: url })}
          hint="Wide 16:9 article banner. Auto-cropped to 1600×900 WebP."
        />
        <div>
          <label htmlFor="post-tags" className="block text-xs font-medium text-[#475569] mb-1">
            Tags (comma-separated)
          </label>
          <input
            id="post-tags"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="Release, Engineering, TypeScript"
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#C7DCF2] dark:border-[#343944]">
        <div>
          <label htmlFor="post-seo-title" className="block text-xs font-medium text-[#475569] mb-1">
            SEO Title (optional)
          </label>
          <input
            id="post-seo-title"
            value={form.seoTitle}
            onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="post-seo-desc" className="block text-xs font-medium text-[#475569] mb-1">
            SEO Description (optional)
          </label>
          <input
            id="post-seo-desc"
            value={form.seoDescription}
            onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
          />
        </div>
      </div>

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={saving}
          className="btn-3d-blue rounded-xl px-6 py-2.5 text-sm font-semibold cursor-pointer"
        >
          {saving ? 'Saving...' : isEdit ? 'Update Post' : 'Create Post'}
        </button>
        <button
          type="button"
          onClick={() => router.push('/admin/blog')}
          className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] px-5 py-2.5 text-sm font-medium cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
