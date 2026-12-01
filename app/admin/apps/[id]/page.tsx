'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { AdminShell } from '@/components/admin-shell';
import { AdminAppForm, AppFormInitial } from '@/components/admin-app-form';
import { useAuth } from '@/components/providers';

export default function AdminEditAppPage() {
  const params = useParams<{ id: string }>();
  const { idToken, sessionUser } = useAuth();
  const [initial, setInitial] = useState<AppFormInitial | null>(null);
  const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([]);

  useEffect(() => {
    if (!idToken || sessionUser?.role !== 'admin' || !params.id) return;

    Promise.all([
      fetch(`/api/admin/apps/${params.id}`, {
        headers: { Authorization: `Bearer ${idToken}` },
      }).then((r) => (r.ok ? r.json() : null)),
      fetch('/api/admin/apps', {
        headers: { Authorization: `Bearer ${idToken}` },
      }).then((r) => (r.ok ? r.json() : null)),
    ]).then(([detail, list]) => {
      if (list?.categories) setCategories(list.categories);
      if (detail?.app) {
        setInitial({
          ...detail.app,
          features: detail.features ?? [],
          downloads: detail.downloads ?? [],
          media: detail.media ?? [],
          changelogs: detail.changelogs ?? [],
        });
      }
    });
  }, [idToken, sessionUser?.role, params.id]);

  return (
    <AdminShell title={initial ? `Edit ${initial.name}` : 'Edit Application'}>
      {!initial ? (
        <div className="p-8 text-sm text-[#475569]">Loading application...</div>
      ) : (
        <AdminAppForm initial={initial} categories={categories} />
      )}
    </AdminShell>
  );
}
