'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin-shell';
import { AppIcon } from '@/components/app-icon';
import { useAuth, useToast } from '@/components/providers';

interface AdminAppRow {
  id: number;
  name: string;
  slug: string;
  logoUrl?: string | null;
  coverImageUrl?: string | null;
  version: string;
  status: string;
  featured: boolean;
  isPublished: boolean;
  sortOrder: number;
  downloads: Array<{ id: number }>;
}

export default function AdminAppsPage() {
  const { idToken, sessionUser } = useAuth();
  const { toast } = useToast();
  const [apps, setApps] = useState<AdminAppRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!idToken || sessionUser?.role !== 'admin') return;
    let active = true;
    fetch('/api/admin/apps', {
      headers: { Authorization: `Bearer ${idToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setApps(data.apps ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [idToken, sessionUser?.role]);

  const toggleFlag = async (
    app: AdminAppRow,
    field: 'featured' | 'isPublished'
  ) => {
    if (!idToken) return;
    const res = await fetch(`/api/admin/apps/${app.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ _quickPatch: true, [field]: !app[field] }),
    });
    if (res.ok) {
      setApps((prev) =>
        prev.map((a) => (a.id === app.id ? { ...a, [field]: !a[field] } : a))
      );
      toast('Updated.');
    }
  };

  const deleteApp = async (app: AdminAppRow) => {
    if (!idToken) return;
    if (!window.confirm(`Delete "${app.name}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/apps/${app.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      setApps((prev) => prev.filter((a) => a.id !== app.id));
      toast(`Deleted ${app.name}.`);
    } else {
      toast('Failed to delete application.', 'error');
    }
  };

  return (
    <AdminShell title="Applications">
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Applications &amp; Projects</h2>
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
              Manage app details, release versions, download destinations, and featured visibility.
            </p>
          </div>
          <Link
            href="/admin/apps/new"
            className="btn-3d-blue inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Add Application
          </Link>
        </div>

        <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] overflow-hidden">
          {loading ? (
            <div className="p-8 text-sm text-[#475569]">Loading applications...</div>
          ) : apps.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm font-medium">No applications yet.</p>
              <Link
                href="/admin/apps/new"
                className="btn-3d-blue inline-flex rounded-lg px-4 py-2 text-xs font-semibold"
              >
                Create First Application
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#C7DCF2] dark:border-[#343944] text-xs text-[#475569] dark:text-[#9CA3AF]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Application</th>
                    <th className="px-4 py-3 font-medium">Version</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Featured</th>
                    <th className="px-4 py-3 font-medium">Published</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C7DCF2] dark:divide-[#343944]">
                  {apps.map((app) => (
                    <tr key={app.id} className="hover:bg-[#EEF6FF] dark:hover:bg-[#2B2F37]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <AppIcon
                            src={app.logoUrl}
                            name={app.name}
                            className="h-10 w-10 rounded-xl border border-[#C7DCF2] dark:border-[#343944]"
                            textClassName="text-sm"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                              {app.name}
                            </p>
                            <p className="text-xs font-mono text-[#475569] dark:text-[#9CA3AF]">
                              /apps/{app.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        v{app.version}
                      </td>
                      <td className="px-4 py-3 text-xs">{app.status}</td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleFlag(app, 'featured')}
                          className={`rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer ${
                            app.featured
                              ? 'bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#7DD3FC]'
                              : 'bg-[#E0EEFC] dark:bg-[#343944] text-[#475569]'
                          }`}
                        >
                          {app.featured ? 'Featured' : 'Standard'}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleFlag(app, 'isPublished')}
                          className={`rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer ${
                            app.isPublished
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                              : 'bg-[#E0EEFC] dark:bg-[#343944] text-[#475569]'
                          }`}
                        >
                          {app.isPublished ? 'Published' : 'Hidden'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/apps/${app.slug}`}
                            aria-label={`View ${app.name}`}
                            className="p-1.5 text-[#475569] hover:text-[#0F172A] dark:hover:text-white"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                          <Link
                            href={`/admin/apps/${app.id}`}
                            aria-label={`Edit ${app.name}`}
                            className="p-1.5 text-[#475569] hover:text-[#0284C7] dark:hover:text-[#7DD3FC]"
                          >
                            <Pencil className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => deleteApp(app)}
                            aria-label={`Delete ${app.name}`}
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
          )}
        </div>
      </div>
    </AdminShell>
  );
}
