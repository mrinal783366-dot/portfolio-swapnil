'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin-shell';
import { useAuth, useToast } from '@/components/providers';

interface BlogRow {
  id: number;
  title: string;
  slug: string;
  contentType: string;
  status: 'draft' | 'published';
  publishedAt: string | null;
}

export default function AdminBlogPage() {
  const { idToken, sessionUser } = useAuth();
  const { toast } = useToast();
  const [posts, setPosts] = useState<BlogRow[]>([]);

  useEffect(() => {
    if (!idToken || sessionUser?.role !== 'admin') return;
    let active = true;
    fetch('/api/admin/blog', {
      headers: { Authorization: `Bearer ${idToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setPosts(data.posts ?? []);
      });
    return () => {
      active = false;
    };
  }, [idToken, sessionUser?.role]);

  const toggleStatus = async (post: BlogRow) => {
    if (!idToken) return;
    const nextStatus = post.status === 'published' ? 'draft' : 'published';
    const res = await fetch(`/api/admin/blog/${post.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ _quickStatus: true, status: nextStatus }),
    });
    if (res.ok) {
      setPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, status: nextStatus } : p))
      );
      toast(`Post marked ${nextStatus}.`);
    }
  };

  const deletePost = async (post: BlogRow) => {
    if (!idToken) return;
    if (!window.confirm(`Delete "${post.title}"?`)) return;
    const res = await fetch(`/api/admin/blog/${post.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== post.id));
      toast('Post deleted.');
    }
  };

  return (
    <AdminShell title="Blog & Updates">
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Blog &amp; Announcements</h2>
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
              Create, publish, unpublish, and edit Markdown articles.
            </p>
          </div>
          <Link
            href="/admin/blog/new"
            className="btn-3d-blue inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            <Plus className="h-4 w-4" />
            New Post
          </Link>
        </div>

        <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#C7DCF2] dark:border-[#343944] text-xs text-[#475569]">
                <tr>
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C7DCF2] dark:divide-[#343944]">
                {posts.map((post) => (
                  <tr key={post.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{post.title}</p>
                      <p className="text-xs font-mono text-[#475569]">
                        /blog/{post.slug}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">{post.contentType}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleStatus(post)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer ${
                          post.status === 'published'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                            : 'bg-[#E0EEFC] dark:bg-[#343944] text-[#475569]'
                        }`}
                      >
                        {post.status === 'published' ? 'Published' : 'Draft'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {post.status === 'published' ? (
                          <Link
                            href={`/blog/${post.slug}`}
                            aria-label={`Read ${post.title}`}
                            className="p-1.5 text-[#475569] hover:text-[#0F172A] dark:hover:text-white"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                        ) : null}
                        <Link
                          href={`/admin/blog/${post.id}`}
                          aria-label={`Edit ${post.title}`}
                          className="p-1.5 text-[#475569] hover:text-[#0284C7] dark:hover:text-[#7DD3FC]"
                        >
                          <Pencil className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => deletePost(post)}
                          aria-label={`Delete ${post.title}`}
                          className="p-1.5 text-[#475569] hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
