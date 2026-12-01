'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { AdminShell } from '@/components/admin-shell';
import { AdminBlogForm, BlogFormInitial } from '@/components/admin-blog-form';
import { useAuth } from '@/components/providers';

export default function AdminEditBlogPage() {
  const params = useParams<{ id: string }>();
  const { idToken, sessionUser } = useAuth();
  const [initial, setInitial] = useState<BlogFormInitial | null>(null);
  const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([]);

  useEffect(() => {
    if (!idToken || sessionUser?.role !== 'admin' || !params.id) return;
    Promise.all([
      fetch(`/api/admin/blog/${params.id}`, {
        headers: { Authorization: `Bearer ${idToken}` },
      }).then((r) => (r.ok ? r.json() : null)),
      fetch('/api/admin/blog', {
        headers: { Authorization: `Bearer ${idToken}` },
      }).then((r) => (r.ok ? r.json() : null)),
    ]).then(([detail, list]) => {
      if (list?.categories) setCategories(list.categories);
      if (detail?.post) setInitial(detail.post);
    });
  }, [idToken, sessionUser?.role, params.id]);

  return (
    <AdminShell title={initial ? `Edit: ${initial.title}` : 'Edit Post'}>
      {!initial ? (
        <div className="p-8 text-sm text-[#475569]">Loading post...</div>
      ) : (
        <AdminBlogForm initial={initial} categories={categories} />
      )}
    </AdminShell>
  );
}
