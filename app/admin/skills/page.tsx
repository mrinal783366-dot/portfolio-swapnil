'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin-shell';
import { useAuth, useToast } from '@/components/providers';

interface SkillRow {
  id: number;
  name: string;
  category: string;
  proficiency: string;
  sortOrder: number;
}

export default function AdminSkillsPage() {
  const { idToken, sessionUser } = useAuth();
  const { toast } = useToast();
  const [skills, setSkills] = useState<SkillRow[]>([]);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Frontend & UI');
  const [proficiency, setProficiency] = useState('Production');
  const [sortOrder, setSortOrder] = useState(0);

  const loadSkills = useCallback(async () => {
    if (!idToken) return;
    const res = await fetch('/api/admin/profile', {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      setSkills(data.skills ?? []);
    }
  }, [idToken]);

  useEffect(() => {
    if (!idToken || sessionUser?.role !== 'admin') return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadSkills();
    });
    return () => {
      active = false;
    };
  }, [idToken, sessionUser?.role, loadSkills]);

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
        section: 'skill',
        data: { name, category, proficiency, sortOrder },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || 'Failed to add skill.', 'error');
    } else {
      toast('Skill added.');
      setName('');
      loadSkills();
    }
  };

  const handleDelete = async (row: SkillRow) => {
    if (!idToken) return;
    if (!window.confirm(`Remove skill "${row.name}"?`)) return;
    const res = await fetch(`/api/admin/profile?section=skill&id=${row.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      setSkills((prev) => prev.filter((s) => s.id !== row.id));
      toast('Skill removed.');
    }
  };

  return (
    <AdminShell title="Technical Skills">
      <div className="space-y-6 max-w-4xl">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Skills &amp; Tech Stack
          </h2>
          <p className="text-xs text-[#475569] dark:text-[#9CA3AF] mt-0.5">
            Displayed on the About page grouped by discipline.
          </p>
        </div>

        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4"
        >
          <h3 className="text-sm font-semibold">Add Skill</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Skill name (e.g. Rust)"
              className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-sm"
            />
            <input
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-sm"
            />
            <input
              value={proficiency}
              onChange={(e) => setProficiency(e.target.value)}
              placeholder="Proficiency (optional)"
              className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                placeholder="Order"
                className="w-20 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3 py-2 text-sm tabular-nums"
              />
              <button
                type="submit"
                className="btn-3d-blue flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </div>
        </form>

        <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#C7DCF2] dark:border-[#343944] text-xs text-[#475569]">
                <tr>
                  <th className="px-4 py-3 font-medium">Skill</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Proficiency</th>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C7DCF2] dark:divide-[#343944]">
                {skills.map((skill) => (
                  <tr key={skill.id}>
                    <td className="px-4 py-3 font-medium">{skill.name}</td>
                    <td className="px-4 py-3 text-xs text-[#475569] dark:text-[#9CA3AF]">
                      {skill.category}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#0284C7] dark:text-[#7DD3FC]">
                      {skill.proficiency || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums text-[#475569]">
                      {skill.sortOrder}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(skill)}
                        aria-label={`Delete ${skill.name}`}
                        className="p-1.5 text-[#475569] hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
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
