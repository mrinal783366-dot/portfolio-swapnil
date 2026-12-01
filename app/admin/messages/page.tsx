'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Mail, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin-shell';
import { useAuth, useToast } from '@/components/providers';

interface MessageRow {
  id: number;
  name: string;
  email: string;
  subject: string;
  category: string;
  message: string;
  status: string;
  isRead: boolean;
  createdAt: string;
}

export default function AdminMessagesPage() {
  const { idToken, sessionUser } = useAuth();
  const { toast } = useToast();
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [selected, setSelected] = useState<MessageRow | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');

  const loadMessages = useCallback(async () => {
    if (!idToken) return;
    const res = await fetch('/api/admin/messages', {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages ?? []);
    }
  }, [idToken]);

  useEffect(() => {
    if (!idToken || sessionUser?.role !== 'admin') return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadMessages();
    });
    return () => {
      active = false;
    };
  }, [idToken, sessionUser?.role, loadMessages]);

  const patchMessage = async (
    id: number,
    updates: Partial<{ isRead: boolean; status: string }>
  ) => {
    if (!idToken) return;
    const res = await fetch('/api/admin/messages', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ id, ...updates }),
    });
    if (res.ok) {
      const data = await res.json();
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? data.message : m))
      );
      if (selected?.id === id) setSelected(data.message);
    }
  };

  const deleteMessage = async (id: number) => {
    if (!idToken) return;
    if (!window.confirm('Delete this message?')) return;
    const res = await fetch(`/api/admin/messages?id=${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
      if (selected?.id === id) setSelected(null);
      toast('Message deleted.');
    }
  };

  const filtered = messages.filter((m) =>
    statusFilter === 'all' ? true : m.status === statusFilter
  );

  return (
    <AdminShell title="Messages Inbox">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Contact Inbox</h2>
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
              Inquiries submitted through your public contact form.
            </p>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter messages by status"
            className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-3 py-2 text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="new">New</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] divide-y divide-[#C7DCF2] dark:divide-[#343944] overflow-hidden">
            {filtered.length === 0 ? (
              <p className="p-8 text-sm text-center text-[#475569]">
                No messages in this inbox view.
              </p>
            ) : (
              filtered.map((msg) => (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => {
                    setSelected(msg);
                    if (!msg.isRead) patchMessage(msg.id, { isRead: true });
                  }}
                  className={`w-full text-left p-4 hover:bg-[#EEF6FF] dark:hover:bg-[#2B2F37] cursor-pointer ${
                    selected?.id === msg.id ? 'bg-[#E0EEFC] dark:bg-[#2B2F37]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#9CA3AF]">
                    <span className={!msg.isRead ? 'font-bold text-[#0284C7] dark:text-[#7DD3FC]' : ''}>
                      {msg.category}
                    </span>
                    <span className="tabular-nums">
                      {new Date(msg.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                    {msg.subject}
                  </p>
                  <p className="text-xs text-[#475569] dark:text-[#9CA3AF] truncate">
                    {msg.name} · {msg.email}
                  </p>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6">
            {!selected ? (
              <p className="text-sm text-[#475569] dark:text-[#9CA3AF]">
                Select a message from the left to inspect its full details and reply.
              </p>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#C7DCF2] dark:border-[#343944]">
                  <div>
                    <p className="text-xs text-[#0284C7] dark:text-[#7DD3FC] font-medium">
                      {selected.category}
                    </p>
                    <h3 className="mt-1 text-lg font-bold">{selected.subject}</h3>
                    <p className="text-xs text-[#475569] dark:text-[#9CA3AF] mt-1">
                      From {selected.name} ({selected.email}) ·{' '}
                      {new Date(selected.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={selected.status}
                      onChange={(e) =>
                        patchMessage(selected.id, { status: e.target.value })
                      }
                      aria-label="Message status"
                      className="rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-2.5 py-1.5 text-xs"
                    >
                      <option value="new">New</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="archived">Archived</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        patchMessage(selected.id, { isRead: !selected.isRead })
                      }
                      className="rounded-lg border border-[#C7DCF2] dark:border-[#343944] px-2.5 py-1.5 text-xs cursor-pointer"
                    >
                      {selected.isRead ? 'Mark Unread' : 'Mark Read'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMessage(selected.id)}
                      aria-label="Delete message"
                      className="p-1.5 text-[#475569] hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm leading-relaxed whitespace-pre-line text-[#0F172A] dark:text-[#F1F5F9]">
                  {selected.message}
                </p>

                <div className="pt-4 border-t border-[#C7DCF2] dark:border-[#343944]">
                  <a
                    href={`mailto:${selected.email}?subject=${encodeURIComponent(
                      `Re: ${selected.subject}`
                    )}`}
                    className="btn-3d-blue inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Reply via Email Client
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
