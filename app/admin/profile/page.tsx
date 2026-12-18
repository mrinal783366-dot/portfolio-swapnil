'use client';

import React, { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { AdminImageField } from '@/components/admin-image-field';
import { useAuth, useToast } from '@/components/providers';

interface ProfileFormState {
  fullName: string;
  displayName: string;
  avatarUrl: string;
  professionalTitle: string;
  location: string;
  contactEmail: string;
  whatsappUrl: string;
  shortIntro: string;
  bio: string;
  interestsText: string;
  futureGoals: string;
}

const emptyProfile: ProfileFormState = {
  fullName: '',
  displayName: '',
  avatarUrl: '',
  professionalTitle: '',
  location: '',
  contactEmail: '',
  whatsappUrl: '',
  shortIntro: '',
  bio: '',
  interestsText: '',
  futureGoals: '',
};

export default function AdminProfilePage() {
  const { idToken, sessionUser } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState<ProfileFormState>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!idToken || sessionUser?.role !== 'admin') return;
    let active = true;
    fetch('/api/admin/profile', {
      headers: { Authorization: `Bearer ${idToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.profile) return;
        const p = data.profile;
        setForm({
          fullName: p.fullName ?? '',
          displayName: p.displayName ?? '',
          avatarUrl: p.avatarUrl ?? '',
          professionalTitle: p.professionalTitle ?? '',
          location: p.location ?? '',
          contactEmail: p.contactEmail ?? '',
          whatsappUrl: p.whatsappUrl ?? '',
          shortIntro: p.shortIntro ?? '',
          bio: p.bio ?? '',
          interestsText: Array.isArray(p.interests) ? p.interests.join(', ') : '',
          futureGoals: p.futureGoals ?? '',
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [idToken, sessionUser?.role]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) return;
    setSaving(true);
    try {
      const interests = form.interestsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch('/api/admin/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          section: 'profile',
          data: {
            fullName: form.fullName,
            displayName: form.displayName,
            avatarUrl: form.avatarUrl,
            professionalTitle: form.professionalTitle,
            location: form.location,
            contactEmail: form.contactEmail,
            whatsappUrl: form.whatsappUrl,
            shortIntro: form.shortIntro,
            bio: form.bio,
            interests,
            futureGoals: form.futureGoals,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || 'Failed to save profile.', 'error');
      } else {
        toast('Developer profile updated.');
      }
    } catch {
      toast('Network error saving profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell title="Developer Profile">
      {loading ? (
        <div className="h-64 rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] animate-pulse" />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
          <div>
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Developer Bio &amp; Contact Identity
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF] mt-0.5">
              Updates your Homepage hero intro, About page story, and Contact page direct links.
            </p>
          </div>

          <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                  Full Name
                </label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                  Display Name / Brand Mark
                </label>
                <input
                  required
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                  Professional Title
                </label>
                <input
                  required
                  value={form.professionalTitle}
                  onChange={(e) =>
                    setForm({ ...form, professionalTitle: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                  Location
                </label>
                <input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="City, Country"
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <AdminImageField
              id="profile-avatar"
              label="Portrait / Avatar Image URL"
              variant="avatar"
              value={form.avatarUrl}
              onChange={(url) => setForm({ ...form, avatarUrl: url })}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                  Public Contact Email
                </label>
                <input
                  type="email"
                  required
                  value={form.contactEmail}
                  onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                  WhatsApp / Direct Chat URL (optional)
                </label>
                <input
                  value={form.whatsappUrl}
                  onChange={(e) => setForm({ ...form, whatsappUrl: e.target.value })}
                  placeholder="https://wa.me/..."
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                Short Intro
              </label>
              <textarea
                rows={2}
                required
                value={form.shortIntro}
                onChange={(e) => setForm({ ...form, shortIntro: e.target.value })}
                className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                Full Developer Bio
              </label>
              <textarea
                rows={6}
                required
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                Interests (comma-separated)
              </label>
              <input
                value={form.interestsText}
                onChange={(e) => setForm({ ...form, interestsText: e.target.value })}
                placeholder="Developer Tooling, Audio DSP, Minimalist UI"
                className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                Vision &amp; Future Goals
              </label>
              <textarea
                rows={3}
                value={form.futureGoals}
                onChange={(e) => setForm({ ...form, futureGoals: e.target.value })}
                className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-3d-blue rounded-xl px-6 py-2.5 text-sm font-semibold disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Developer Profile'}
          </button>
        </form>
      )}
    </AdminShell>
  );
}
