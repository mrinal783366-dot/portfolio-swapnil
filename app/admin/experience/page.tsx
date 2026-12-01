'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin-shell';
import { useAuth, useToast } from '@/components/providers';

interface ExperienceRow {
  id: number;
  title: string;
  organization: string;
  description: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  sortOrder: number;
}

export default function AdminExperiencePage() {
  const { idToken, sessionUser } = useAuth();
  const { toast } = useToast();
  const [experiences, setExperiences] = useState<ExperienceRow[]>([]);
  const [title, setTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isCurrent, setIsCurrent] = useState(false);
  const [sortOrder, setSortOrder] = useState(0);

  const loadExperiences = useCallback(async () => {
    if (!idToken) return;
    const res = await fetch('/api/admin/profile', {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      setExperiences(data.experiences ?? []);
    }
  }, [idToken]);

  useEffect(() => {
    if (!idToken || sessionUser?.role !== 'admin') return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadExperiences();
    });
    return () => {
      active = false;
    };
  }, [idToken, sessionUser?.role, loadExperiences]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) return;
    const res = await fetch('/api/admin/profile', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        section: 'experience',
        data: {
          title,
          organization,
          description,
          startDate,
          endDate: isCurrent ? '' : endDate,
          isCurrent,
          sortOrder,
        },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || 'Failed to add milestone.', 'error');
    } else {
      toast('Career milestone added.');
      setTitle('');
      setOrganization('');
      setDescription('');
      setStartDate('');
      setEndDate('');
      setIsCurrent(false);
      loadExperiences();
    }
  };

  const handleDelete = async (row: ExperienceRow) => {
    if (!idToken) return;
    if (!window.confirm(`Remove "${row.title}" at ${row.organization}?`)) return;
    const res = await fetch(`/api/admin/profile?section=experience&id=${row.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      setExperiences((prev) => prev.filter((item) => item.id !== row.id));
      toast('Milestone removed.');
    }
  };

  return (
    <AdminShell title="Career Timeline">
      <div className="space-y-6 max-w-4xl">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Experience &amp; Milestones
          </h2>
          <p className="text-xs text-[#475569] dark:text-[#9CA3AF] mt-0.5">
            Displayed as the career timeline on the About page.
          </p>
        </div>

        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4"
        >
          <h3 className="text-sm font-semibold">Add Milestone</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Role / Milestone Title"
              className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
            />
            <input
              required
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="Organization / Studio"
              className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <input
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              placeholder="Start (e.g. 2023)"
              className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
            />
            <input
              disabled={isCurrent}
              value={isCurrent ? 'Present' : endDate}
              onChange={(e) => setEndDate(e.target.value)}
              placeholder="End (e.g. 2025)"
              className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm disabled:opacity-50"
            />
            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={isCurrent}
                  onChange={(e) => setIsCurrent(e.target.checked)}
                />
                Current Role
              </label>
              <input
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                placeholder="Order"
                className="w-20 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Key achievements and engineering scope..."
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
          />

          <button
            type="submit"
            className="btn-3d-blue inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Milestone
          </button>
        </form>

        <div className="space-y-3">
          {experiences.map((exp) => (
            <div
              key={exp.id}
              className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-5 flex items-start justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#0284C7] dark:text-[#7DD3FC] font-mono">
                  <span>
                    {exp.startDate} — {exp.isCurrent ? 'Present' : exp.endDate}
                  </span>
                  <span className="text-[#475569] dark:text-[#9CA3AF]">
                    · {exp.organization}
                  </span>
                </div>
                <h3 className="mt-1 text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {exp.title}
                </h3>
                <p className="mt-1.5 text-xs text-[#475569] dark:text-[#9CA3AF] leading-relaxed">
                  {exp.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(exp)}
                aria-label={`Delete ${exp.title}`}
                className="p-1.5 text-[#475569] hover:text-rose-500 cursor-pointer shrink-0"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
