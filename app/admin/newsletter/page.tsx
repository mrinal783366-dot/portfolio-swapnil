'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, Send } from 'lucide-react';
import { AdminShell } from '@/components/admin-shell';
import { useAuth, useToast } from '@/components/providers';

interface SubscriberRow {
  id: number;
  email: string;
  name: string;
  status: string;
  subscribedAt: string;
}

export default function AdminNewsletterPage() {
  const { idToken, sessionUser } = useAuth();
  const { toast } = useToast();
  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([]);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [campaignSubject, setCampaignSubject] = useState('');
  const [campaignMessage, setCampaignMessage] = useState('');
  const [sending, setSending] = useState(false);

  const loadSubscribers = useCallback(async () => {
    if (!idToken) return;
    const res = await fetch('/api/admin/newsletter', {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      setSubscribers(data.subscribers ?? []);
      setEmailConfigured(Boolean(data.emailProviderConfigured));
    }
  }, [idToken]);

  useEffect(() => {
    if (!idToken || sessionUser?.role !== 'admin') return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadSubscribers();
    });
    return () => {
      active = false;
    };
  }, [idToken, sessionUser?.role, loadSubscribers]);

  const toggleStatus = async (sub: SubscriberRow) => {
    if (!idToken) return;
    const next = sub.status === 'active' ? 'unsubscribed' : 'active';
    const res = await fetch('/api/admin/newsletter', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ id: sub.id, status: next }),
    });
    if (res.ok) {
      setSubscribers((prev) =>
        prev.map((s) => (s.id === sub.id ? { ...s, status: next } : s))
      );
      toast(`Subscriber set to ${next}.`);
    }
  };

  const handleExportCsv = async () => {
    if (!idToken) return;
    const res = await fetch('/api/admin/newsletter?format=csv', {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      const csv = await res.text();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'newsletter-subscribers.csv';
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleSendCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) return;
    setSending(true);
    try {
      const res = await fetch('/api/admin/newsletter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          subject: campaignSubject,
          message: campaignMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Campaign failed.', 'error');
      } else {
        toast(`Sent campaign to ${data.sentCount} subscribers.`);
        setCampaignSubject('');
        setCampaignMessage('');
      }
    } finally {
      setSending(false);
    }
  };

  const filtered = subscribers.filter((s) => {
    if (statusFilter !== 'all' && s.status !== statusFilter) return false;
    if (
      search.trim() &&
      !s.email.toLowerCase().includes(search.toLowerCase()) &&
      !(s.name ?? '').toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <AdminShell title="Newsletter">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Subscribers</h2>
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
              Manage active and unsubscribed readers, export CSV, or dispatch release updates.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-4 py-2 text-xs font-semibold hover:border-[#38BDF8] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subscribers by email or name..."
            className="flex-1 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-3.5 py-2 text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-3 py-2 text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="unsubscribed">Unsubscribed</option>
          </select>
        </div>

        <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] overflow-hidden">
          {filtered.length === 0 ? (
            <p className="p-8 text-sm text-center text-[#475569]">
              No subscribers found.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#C7DCF2] dark:border-[#343944] text-xs text-[#475569]">
                <tr>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Subscribed</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C7DCF2] dark:divide-[#343944]">
                {filtered.map((sub) => (
                  <tr key={sub.id}>
                    <td className="px-4 py-3 font-mono text-xs">{sub.email}</td>
                    <td className="px-4 py-3 text-xs">{sub.name || '—'}</td>
                    <td className="px-4 py-3 text-xs capitalize">{sub.status}</td>
                    <td className="px-4 py-3 text-xs tabular-nums">
                      {new Date(sub.subscribedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleStatus(sub)}
                        className="text-xs font-medium text-[#0284C7] dark:text-[#7DD3FC] hover:underline cursor-pointer"
                      >
                        {sub.status === 'active' ? 'Unsubscribe' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Email Campaign Dispatcher */}
        <form
          onSubmit={handleSendCampaign}
          className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">Send Release Campaign</h3>
            <span className="text-xs text-[#475569]">
              {emailConfigured
                ? 'Resend email delivery configured'
                : 'Requires RESEND_API_KEY & RESEND_FROM_EMAIL'}
            </span>
          </div>
          <input
            required
            value={campaignSubject}
            onChange={(e) => setCampaignSubject(e.target.value)}
            placeholder="Campaign subject line..."
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
          />
          <textarea
            required
            rows={4}
            value={campaignMessage}
            onChange={(e) => setCampaignMessage(e.target.value)}
            placeholder="Write release announcement for active subscribers..."
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={sending || !emailConfigured}
            className="btn-3d-blue inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            {sending ? 'Sending...' : 'Send Campaign'}
          </button>
        </form>
      </div>
    </AdminShell>
  );
}
