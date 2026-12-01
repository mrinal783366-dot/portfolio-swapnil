import type { Metadata } from 'next';
import { PublicShell } from '@/components/public-shell';
import { AppsExplorer } from '@/components/apps-explorer';
import { getPublishedAppsWithStats } from '@/src/db/queries.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Applications',
  description:
    'Explore all software applications, desktop utilities, mobile apps, and web products with verified downloads and user reviews.',
};

export default async function AppsPage() {
  const { apps, categories } = await getPublishedAppsWithStats({
    filter: 'apps',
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
        heading="All Applications"
        subheading="Every downloadable application, desktop utility, and web tool crafted by Swapnil Biswas."
      />
    </PublicShell>
  );
}
