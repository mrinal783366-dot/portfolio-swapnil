import type { Metadata } from 'next';
import { PublicShell } from '@/components/public-shell';
import { AppsExplorer } from '@/components/apps-explorer';
import { getPublishedAppsWithStats } from '@/src/db/queries.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Projects',
  description:
    'Complete index of shipped applications, beta releases, and active software engineering projects.',
};

export default async function ProjectsPage() {
  const { apps, categories } = await getPublishedAppsWithStats({
    filter: 'projects',
  });

  const serialized = apps.map((a) => ({
    ...a,
    createdAt: a.createdAt.toISOString(),
  }));

  return (
    <PublicShell>
      <AppsExplorer
        apps={serialized}
        categories={categories}
        heading="Projects"
        subheading="Dedicated creative and engineering initiatives including Maya Studio and Neel Studio."
      />
    </PublicShell>
  );
}
