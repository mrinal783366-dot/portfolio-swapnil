'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Upload } from 'lucide-react';
import { useAuth, useToast } from './providers';
import { AdminImageField } from './admin-image-field';
import { slugify } from '@/lib/validation';
import { uploadFileToStorage } from '@/lib/upload-client';

export interface AppFormInitial {
  id?: number;
  name: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  categoryId: number | null;
  logoUrl: string;
  coverImageUrl: string;
  version: string;
  releaseDate: string;
  updatedReleaseDate: string;
  status: string;
  featured: boolean;
  isPublished: boolean;
  isProjectOnly: boolean;
  platforms: string[];
  purposeUseCases: string;
  technicalSpecs: string;
  minimumRequirements: string;
  upcomingFeatures: string;
  privacyPolicyUrl: string;
  termsUrl: string;
  sortOrder: number;
  features: Array<{ title: string; description: string; icon?: string }>;
  downloads: Array<{
    platform: string;
    label: string;
    downloadUrl: string;
    fileId?: string;
    fileName?: string;
    fileSize?: number;
    version: string;
    isActive: boolean;
  }>;
  media: Array<{ mediaType: 'screenshot' | 'video'; mediaUrl: string; altText: string }>;
  changelogs: Array<{
    version: string;
    title: string;
    description: string;
    releaseDate: string;
  }>;
}

const emptyInitial: AppFormInitial = {
  name: '',
  slug: '',
  shortDescription: '',
  fullDescription: '',
  categoryId: null,
  logoUrl: '',
  coverImageUrl: '',
  version: '1.0.0',
  releaseDate: new Date().toISOString().slice(0, 10),
  updatedReleaseDate: '',
  status: 'Released',
  featured: false,
  isPublished: true,
  isProjectOnly: false,
  platforms: ['Web App'],
  purposeUseCases: '',
  technicalSpecs: '',
  minimumRequirements: '',
  upcomingFeatures: '',
  privacyPolicyUrl: '/privacy',
  termsUrl: '/terms',
  sortOrder: 0,
  features: [],
  downloads: [],
  media: [],
  changelogs: [],
};

export function AdminAppForm({
  initial,
  categories,
}: {
  initial?: AppFormInitial;
  categories: Array<{ id: number; name: string }>;
}) {
  const router = useRouter();
  const { idToken } = useAuth();
  const { toast } = useToast();

  const [form, setForm] = useState<AppFormInitial>(initial ?? emptyInitial);
  const [platformsInput, setPlatformsInput] = useState(
    (initial?.platforms ?? ['Web App']).join(', ')
  );
  const [saving, setSaving] = useState(false);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);

  const isEdit = Boolean(initial?.id);

  const handleDownloadUpload = async (idx: number, file: File) => {
    setUploadingIndex(idx);
    try {
      const uploaded = await uploadFileToStorage(file, { idToken });
      setForm((prev) => {
        const next = [...prev.downloads];
        const current = next[idx];
        if (!current) return prev;
        const ext = (uploaded.fileName.split('.').pop() || 'file').toUpperCase();
        next[idx] = {
          ...current,
          fileId: uploaded.fileId,
          fileName: uploaded.fileName,
          fileSize: uploaded.fileSize,
          downloadUrl: uploaded.downloadUrl,
          label:
            current.label && current.label !== 'Launch Web App'
              ? current.label
              : `Download ${ext}`,
          platform:
            current.platform && current.platform !== 'Web App'
              ? current.platform
              : ext,
          version: current.version || prev.version,
        };
        return { ...prev, downloads: next };
      });
      toast('File uploaded to storage.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploadingIndex(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) return;
    setSaving(true);

    const payload = {
      ...form,
      slug: form.slug.trim() || slugify(form.name),
      platforms: platformsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };

    try {
      const url = isEdit ? `/api/admin/apps/${initial!.id}` : '/api/admin/apps';
      const res = await fetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Failed to save application.', 'error');
      } else {
        toast(isEdit ? 'Application updated.' : 'Application created.');
        router.push('/admin/apps');
      }
    } catch {
      toast('Network error saving application.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-5">
        <h2 className="text-base font-semibold">Core Identity</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="app-name" className="block text-xs font-medium text-[#475569] mb-1">
              Application Name
            </label>
            <input
              id="app-name"
              required
              value={form.name}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  name: e.target.value,
                  slug: isEdit ? prev.slug : slugify(e.target.value),
                }))
              }
              className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="app-slug" className="block text-xs font-medium text-[#475569] mb-1">
              URL Slug
            </label>
            <input
              id="app-slug"
              required
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="app-cat" className="block text-xs font-medium text-[#475569] mb-1">
              Category
            </label>
            <select
              id="app-cat"
              value={form.categoryId ?? ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  categoryId: e.target.value ? Number(e.target.value) : null,
                })
              }
              className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
            >
              <option value="">Uncategorized</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="app-status" className="block text-xs font-medium text-[#475569] mb-1">
              Status
            </label>
            <select
              id="app-status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
            >
              <option value="Released">Released</option>
              <option value="Beta">Beta</option>
              <option value="In Development">In Development</option>
              <option value="Coming Soon">Coming Soon</option>
              <option value="Discontinued">Discontinued</option>
            </select>
          </div>
          <div>
            <label htmlFor="app-version" className="block text-xs font-medium text-[#475569] mb-1">
              Current Version
            </label>
            <input
              id="app-version"
              required
              value={form.version}
              onChange={(e) => setForm({ ...form, version: e.target.value })}
              className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm font-mono"
            />
          </div>
        </div>

        <div>
          <label htmlFor="app-short" className="block text-xs font-medium text-[#475569] mb-1">
            Short Description
          </label>
          <input
            id="app-short"
            required
            value={form.shortDescription}
            onChange={(e) =>
              setForm({ ...form, shortDescription: e.target.value })
            }
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="app-full" className="block text-xs font-medium text-[#475569] mb-1">
            Full Description
          </label>
          <textarea
            id="app-full"
            required
            rows={5}
            value={form.fullDescription}
            onChange={(e) => setForm({ ...form, fullDescription: e.target.value })}
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <AdminImageField
            id="app-logo"
            label="Logo Image URL"
            value={form.logoUrl}
            onChange={(url) => setForm({ ...form, logoUrl: url })}
          />
          <AdminImageField
            id="app-cover"
            label="Cover Image URL"
            value={form.coverImageUrl}
            onChange={(url) => setForm({ ...form, coverImageUrl: url })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="app-platforms" className="block text-xs font-medium text-[#475569] mb-1">
              Platforms (comma-separated)
            </label>
            <input
              id="app-platforms"
              value={platformsInput}
              onChange={(e) => setPlatformsInput(e.target.value)}
              placeholder="macOS, Windows, Android, Web App"
              className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="app-release" className="block text-xs font-medium text-[#475569] mb-1">
              Release Date
            </label>
            <input
              id="app-release"
              value={form.releaseDate}
              onChange={(e) => setForm({ ...form, releaseDate: e.target.value })}
              placeholder="YYYY-MM-DD"
              className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="app-order" className="block text-xs font-medium text-[#475569] mb-1">
              Sort Order
            </label>
            <input
              id="app-order"
              type="number"
              value={form.sortOrder}
              onChange={(e) =>
                setForm({ ...form, sortOrder: Number(e.target.value) || 0 })
              }
              className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="app-specs" className="block text-xs font-medium text-[#475569] mb-1">
              Technical Specifications
            </label>
            <textarea
              id="app-specs"
              rows={2}
              value={form.technicalSpecs}
              onChange={(e) => setForm({ ...form, technicalSpecs: e.target.value })}
              className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="app-reqs" className="block text-xs font-medium text-[#475569] mb-1">
              Minimum Requirements
            </label>
            <textarea
              id="app-reqs"
              rows={2}
              value={form.minimumRequirements}
              onChange={(e) =>
                setForm({ ...form, minimumRequirements: e.target.value })
              }
              className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2">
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
              checked={form.isPublished}
              onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
            />
            Published publicly
          </label>
          <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.isProjectOnly}
              onChange={(e) =>
                setForm({ ...form, isProjectOnly: e.target.checked })
              }
            />
            Project / Experiment only (hide from /apps)
          </label>
        </div>
      </div>

      {/* Download Destinations */}
      <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Download Destinations</h2>
          <button
            type="button"
            onClick={() =>
              setForm((prev) => ({
                ...prev,
                downloads: [
                  ...prev.downloads,
                  {
                    platform: 'Web App',
                    label: 'Launch Web App',
                    downloadUrl: 'https://',
                    fileId: '',
                    fileName: '',
                    fileSize: 0,
                    version: prev.version,
                    isActive: true,
                  },
                ],
              }))
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C7DCF2] dark:border-[#343944] px-3 py-1.5 text-xs font-medium hover:border-[#38BDF8] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Download Link
          </button>
        </div>

        {form.downloads.map((dl, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center border-t border-[#C7DCF2] dark:border-[#343944] pt-3"
          >
            <input
              value={dl.platform}
              onChange={(e) => {
                const next = [...form.downloads];
                next[idx] = { ...next[idx], platform: e.target.value };
                setForm({ ...form, downloads: next });
              }}
              placeholder="Platform (Android APK, Windows...)"
              className="sm:col-span-3 rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-xs"
            />
            <input
              value={dl.label}
              onChange={(e) => {
                const next = [...form.downloads];
                next[idx] = { ...next[idx], label: e.target.value };
                setForm({ ...form, downloads: next });
              }}
              placeholder="Button label"
              className="sm:col-span-3 rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-xs"
            />
            <input
              value={dl.downloadUrl}
              onChange={(e) => {
                const next = [...form.downloads];
                next[idx] = { ...next[idx], downloadUrl: e.target.value };
                setForm({ ...form, downloads: next });
              }}
              placeholder="https://... or upload a file"
              className="sm:col-span-5 rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  downloads: prev.downloads.filter((_, i) => i !== idx),
                }))
              }
              aria-label="Remove download link"
              className="sm:col-span-1 p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>

            <div className="sm:col-span-12 flex flex-wrap items-center gap-2 pl-0 sm:pl-1">
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-3 py-1.5 text-xs font-medium hover:border-[#38BDF8] cursor-pointer whitespace-nowrap">
                <Upload className="h-3.5 w-3.5" />
                <span>
                  {uploadingIndex === idx ? 'Uploading...' : 'Upload app file'}
                </span>
                <input
                  type="file"
                  disabled={uploadingIndex !== null}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleDownloadUpload(idx, file);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>

              {dl.fileId ? (
                <span className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                  {dl.fileName || 'Stored file'}
                  {dl.fileSize
                    ? ` · ${(dl.fileSize / 1_000_000).toFixed(1)} MB`
                    : ''}
                  {' · '}
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...form.downloads];
                      next[idx] = {
                        ...next[idx],
                        fileId: '',
                        fileName: '',
                        fileSize: 0,
                        downloadUrl: '',
                      };
                      setForm({ ...form, downloads: next });
                    }}
                    className="text-rose-500 underline cursor-pointer"
                  >
                    remove
                  </button>
                </span>
              ) : (
                <span className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                  Up to 50 MB. Upload an app package (.apk, .zip, .exe, etc.) or paste a download URL above.
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Features */}
      <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Application Features</h2>
          <button
            type="button"
            onClick={() =>
              setForm((prev) => ({
                ...prev,
                features: [
                  ...prev.features,
                  { title: '', description: '', icon: 'Layers' },
                ],
              }))
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C7DCF2] dark:border-[#343944] px-3 py-1.5 text-xs font-medium hover:border-[#38BDF8] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Feature
          </button>
        </div>

        {form.features.map((feat, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center border-t border-[#C7DCF2] dark:border-[#343944] pt-3"
          >
            <input
              value={feat.title}
              onChange={(e) => {
                const next = [...form.features];
                next[idx] = { ...next[idx], title: e.target.value };
                setForm({ ...form, features: next });
              }}
              placeholder="Feature title"
              className="sm:col-span-4 rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-xs"
            />
            <input
              value={feat.description}
              onChange={(e) => {
                const next = [...form.features];
                next[idx] = { ...next[idx], description: e.target.value };
                setForm({ ...form, features: next });
              }}
              placeholder="Feature description"
              className="sm:col-span-7 rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  features: prev.features.filter((_, i) => i !== idx),
                }))
              }
              aria-label="Remove feature"
              className="sm:col-span-1 p-2 text-rose-500 rounded-lg cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Changelogs */}
      <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Changelogs</h2>
          <button
            type="button"
            onClick={() =>
              setForm((prev) => ({
                ...prev,
                changelogs: [
                  ...prev.changelogs,
                  {
                    version: prev.version,
                    title: '',
                    description: '',
                    releaseDate: new Date().toISOString().slice(0, 10),
                  },
                ],
              }))
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C7DCF2] dark:border-[#343944] px-3 py-1.5 text-xs font-medium hover:border-[#38BDF8] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Release Note
          </button>
        </div>

        {form.changelogs.map((log, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start border-t border-[#C7DCF2] dark:border-[#343944] pt-3"
          >
            <input
              value={log.version}
              onChange={(e) => {
                const next = [...form.changelogs];
                next[idx] = { ...next[idx], version: e.target.value };
                setForm({ ...form, changelogs: next });
              }}
              placeholder="Version"
              className="sm:col-span-2 rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-xs font-mono"
            />
            <input
              value={log.releaseDate}
              onChange={(e) => {
                const next = [...form.changelogs];
                next[idx] = { ...next[idx], releaseDate: e.target.value };
                setForm({ ...form, changelogs: next });
              }}
              placeholder="YYYY-MM-DD"
              className="sm:col-span-2 rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-xs"
            />
            <input
              value={log.title}
              onChange={(e) => {
                const next = [...form.changelogs];
                next[idx] = { ...next[idx], title: e.target.value };
                setForm({ ...form, changelogs: next });
              }}
              placeholder="Release title"
              className="sm:col-span-3 rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-xs"
            />
            <input
              value={log.description}
              onChange={(e) => {
                const next = [...form.changelogs];
                next[idx] = { ...next[idx], description: e.target.value };
                setForm({ ...form, changelogs: next });
              }}
              placeholder="Changes summary"
              className="sm:col-span-4 rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  changelogs: prev.changelogs.filter((_, i) => i !== idx),
                }))
              }
              aria-label="Remove changelog"
              className="sm:col-span-1 p-2 text-rose-500 rounded-lg cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="btn-3d-blue rounded-xl px-6 py-3 text-sm font-semibold disabled:opacity-60 cursor-pointer"
        >
          {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Application'}
        </button>
        <button
          type="button"
          onClick={() => router.push('/admin/apps')}
          className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] px-5 py-3 text-sm font-medium cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
