'use client';

import React, { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { AdminBlogForm } from '@/components/admin-blog-form';
import { useAuth } from '@/components/providers';

export default function AdminNewBlogPage() {
  const { idToken, sessionUser } = useAuth();
  const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([]);

  useEffect(() => {
    if (!idToken || sessionUser?.role !== 'admin') return;
    fetch('/api/admin/blog', {
      headers: { Authorization: `Bearer ${idToken}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.categories) setCategories(d.categories);
      });
  }, [idToken, sessionUser?.role]);

  return (
    <AdminShell title="New Blog Post">
      <AdminBlogForm categories={categories} />
    </AdminShell>
  );
}
