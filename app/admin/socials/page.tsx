'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin-shell';
import { AdminImageField } from '@/components/admin-image-field';
import { useAuth, useToast } from '@/components/providers';

interface SocialRow {
  id: number;
  platform: string;
  title: string;
  username: string;
  profileUrl: string;
  imageUrl: string;
  description: string;
  followerCount: string;
  featured: boolean;
  isActive: boolean;
  sortOrder: number;
}

const emptySocial = {
  platform: 'YouTube',
  title: '',
  username: '',
  profileUrl: 'https://',
  imageUrl: '',
  description: '',
  followerCount: '',
  featured: false,
  isActive: true,
  sortOrder: 0,
};

export default function AdminSocialsPage() {
  const { idToken, sessionUser } = useAuth();
  const { toast } = useToast();
  const [socials, setSocials] = useState<SocialRow[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptySocial);
  const [showForm, setShowForm] = useState(false);

  const loadSocials = useCallback(async () => {
    if (!idToken) return;
    const res = await fetch('/api/admin/socials', {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      setSocials(data.socials ?? []);
    }
  }, [idToken]);

  useEffect(() => {
    if (!idToken || sessionUser?.role !== 'admin') return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadSocials();
    });
    return () => {
      active = false;
    };
  }, [idToken, sessionUser?.role, loadSocials]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) return;
    const url = editingId
      ? `/api/admin/socials/${editingId}`
      : '/api/admin/socials';
    const res = await fetch(url, {
      method: editingId ? 'PATCH' : 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || 'Failed to save social account.', 'error');
    } else {
      toast(editingId ? 'Account updated.' : 'Account added.');
      setShowForm(false);
      setEditingId(null);
      setForm(emptySocial);
      loadSocials();
    }
  };

  const handleDelete = async (row: SocialRow) => {
    if (!idToken) return;
    if (!window.confirm(`Remove "${row.title}"?`)) return;
    const res = await fetch(`/api/admin/socials/${row.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      setSocials((prev) => prev.filter((s) => s.id !== row.id));
      toast('Removed.');
    }
  };

  return (
    <AdminShell title="Social Media Hub">
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Social Accounts</h2>
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
              Add multiple channels per platform (YouTube, TikTok, Instagram, GitHub, X, Discord, etc.).
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm(emptySocial);
              setShowForm(true);
            }}
            className="btn-3d-blue inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Social Account
          </button>
        </div>

        {showForm ? (
          <form
            onSubmit={handleSave}
            className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4"
          >
            <h3 className="text-base font-semibold">
              {editingId ? 'Edit Social Account' : 'Add Social Account'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Platform
                </label>
                <input
                  required
                  value={form.platform}
                  onChange={(e) => setForm({ ...form, platform: e.target.value })}
                  placeholder="YouTube, TikTok, GitHub..."
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Account Title
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Channel or profile title"
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Username / Handle
                </label>
                <input
                  required
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  placeholder="@handle"
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Profile URL
                </label>
                <input
                  required
                  value={form.profileUrl}
                  onChange={(e) => setForm({ ...form, profileUrl: e.target.value })}
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-sm"
                />
              </div>
              <AdminImageField
                id="soc-img"
                label="Profile Picture URL"
                variant="avatar"
                value={form.imageUrl}
                onChange={(url) => setForm({ ...form, imageUrl: url })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Description
                </label>
                <input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Follower Count (optional)
                </label>
                <input
                  value={form.followerCount}
                  onChange={(e) =>
                    setForm({ ...form, followerCount: e.target.value })
                  }
                  placeholder="e.g. 24K subscribers"
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                />
                Featured on Homepage
              </label>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                Active publicly
              </label>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                className="btn-3d-blue rounded-xl px-5 py-2 text-xs font-semibold cursor-pointer"
              >
                Save Account
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] px-4 py-2 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#C7DCF2] dark:border-[#343944] text-xs text-[#475569]">
                <tr>
                  <th className="px-4 py-3 font-medium">Platform</th>
                  <th className="px-4 py-3 font-medium">Account</th>
                  <th className="px-4 py-3 font-medium">Handle</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C7DCF2] dark:divide-[#343944]">
                {socials.map((soc) => (
                  <tr key={soc.id}>
                    <td className="px-4 py-3 text-xs font-medium text-[#0284C7] dark:text-[#7DD3FC]">
                      {soc.platform}
                    </td>
                    <td className="px-4 py-3 font-medium">{soc.title}</td>
                    <td className="px-4 py-3 text-xs font-mono text-[#475569]">
                      {soc.username}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {soc.isActive ? 'Active' : 'Inactive'} ·{' '}
                      {soc.featured ? 'Featured' : 'Standard'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(soc.id);
                            setForm({
                              platform: soc.platform,
                              title: soc.title,
                              username: soc.username,
                              profileUrl: soc.profileUrl,
                              imageUrl: soc.imageUrl ?? '',
                              description: soc.description ?? '',
                              followerCount: soc.followerCount ?? '',
                              featured: soc.featured,
                              isActive: soc.isActive,
                              sortOrder: soc.sortOrder,
                            });
                            setShowForm(true);
                          }}
                          aria-label={`Edit ${soc.title}`}
                          className="p-1.5 text-[#475569] hover:text-[#0284C7] dark:hover:text-[#7DD3FC] cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(soc)}
                          aria-label={`Delete ${soc.title}`}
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
