import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Calendar, CheckCircle2, Download, Layers, Shield, Star } from 'lucide-react';
import { PublicShell } from '@/components/public-shell';
import { SafeImage } from '@/components/safe-image';
import { DownloadButtons } from '@/components/download-buttons';
import { MediaGallery } from '@/components/media-gallery';
import { AppReviews } from '@/components/app-reviews';
import { AppCard } from '@/components/app-card';
import { AppIcon } from '@/components/app-icon';
import { getAppBySlug, getSiteIdentity } from '@/src/db/queries.ts';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getAppBySlug(slug);
  if (!detail) {
    return { title: 'Application Not Found' };
  }
  return {
    title: detail.app.name,
    description: detail.app.shortDescription,
    openGraph: {
      title: `${detail.app.name} — v${detail.app.version}`,
      description: detail.app.shortDescription,
      type: 'website',
    },
  };
}

export default async function AppDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [detail, identity] = await Promise.all([
    getAppBySlug(slug),
    getSiteIdentity(),
  ]);

  if (!detail) {
    notFound();
  }

  const {
    app,
    features,
    media,
    downloads,
    changelogs,
    reviews,
    ratingSummary,
    relatedApps,
  } = detail;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: app.name,
    applicationCategory: app.categoryName,
    operatingSystem: app.platforms.join(', ') || 'Cross-platform',
    softwareVersion: app.version,
    description: app.shortDescription,
    ...(ratingSummary.totalReviews > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: ratingSummary.averageRating,
            reviewCount: ratingSummary.totalReviews,
          },
        }
      : {}),
  };

  return (
    <PublicShell trackAppId={app.id}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 sm:py-14 space-y-12">
        {/* Back Breadcrumb */}
        <div>
          <Link
            href="/apps"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] dark:text-[#9CA3AF] hover:text-[#0284C7] dark:hover:text-[#7DD3FC]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Applications
          </Link>
        </div>

        {/* Application Identity Header */}
        <header className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-start gap-6">
            {/* App icon: square 1:1 (4:4), uses only logoUrl */}
            <AppIcon
              src={app.logoUrl}
              name={app.name}
              className="h-24 w-24 rounded-3xl border border-[#C7DCF2] dark:border-[#343944] shadow-sm"
              textClassName="text-3xl"
            />

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569] dark:text-[#9CA3AF]">
                <span>{app.categoryName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">v{app.version}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#0284C7] dark:text-[#7DD3FC]">{app.status}</span>
                {ratingSummary.totalReviews > 0 ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-[#38BDF8] text-[#38BDF8]" />
                      {ratingSummary.averageRating.toFixed(1)} ({ratingSummary.totalReviews})
                    </span>
                  </>
                ) : null}
              </div>

              <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                {app.name}
              </h1>
              <p className="mt-3 text-base sm:text-lg leading-relaxed text-[#475569] dark:text-[#9CA3AF] max-w-3xl">
                {app.shortDescription}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[#475569] dark:text-[#9CA3AF] tabular-nums">
                {app.releaseDate ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    Released {app.releaseDate}
                  </span>
                ) : null}
                {app.updatedReleaseDate ? (
                  <span>Updated {app.updatedReleaseDate}</span>
                ) : null}
                {app.platforms.length > 0 ? (
                  <span>Platforms: {app.platforms.join(', ')}</span>
                ) : null}
              </div>

              {downloads.length > 0 ? (
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href={`/api/downloads/${downloads[0].id}`}
                    download={downloads[0].fileName || ''}
                    className="btn-3d-download inline-flex items-center gap-2.5 rounded-2xl px-7 py-3.5 text-base font-bold whitespace-nowrap"
                  >
                    <Download className="h-5 w-5" />
                    Download {app.name} (v{app.version})
                  </a>
                </div>
              ) : null}
            </div>
          </div>

          {/* Cover banner: 16:9, uses only coverImageUrl */}
          {app.coverImageUrl ? (
            <div className="aspect-video rounded-2xl border border-[#C7DCF2] dark:border-[#343944] overflow-hidden bg-[#E0EEFC] dark:bg-[#22252B]">
              <SafeImage
                src={app.coverImageUrl}
                alt={`${app.name} cover`}
                fallbackLabel={app.name}
                className="w-full h-full object-cover"
              />
            </div>
          ) : null}
        </header>

        {/* Download Section */}
        <section
          id="downloads"
          className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 sm:p-8 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Download {app.name}
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#9CA3AF] mt-1">
                Verified release destinations managed by {identity.profile.fullName}.
              </p>
            </div>
            <span className="text-xs font-mono text-[#475569] dark:text-[#9CA3AF] tabular-nums">
              Current version: v{app.version}
            </span>
          </div>

          <DownloadButtons appId={app.id} appSlug={app.slug} downloads={downloads} />
        </section>

        {/* Overview & Purpose */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                Overview
              </h2>
              <div className="mt-4 space-y-4 text-base leading-relaxed text-[#475569] dark:text-[#9CA3AF] whitespace-pre-line">
                {app.fullDescription}
              </div>
            </div>

            {app.purposeUseCases ? (
              <div className="pt-4 border-t border-[#C7DCF2] dark:border-[#343944]">
                <h3 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  Purpose &amp; Use Cases
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#9CA3AF]">
                  {app.purposeUseCases}
                </p>
              </div>
            ) : null}
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-5 space-y-4">
              <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Technical Details
              </h3>

              {app.technicalSpecs ? (
                <div>
                  <p className="text-xs font-medium text-[#475569] dark:text-[#9CA3AF]">
                    Architecture &amp; Specs
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#0F172A] dark:text-[#F1F5F9]">
                    {app.technicalSpecs}
                  </p>
                </div>
              ) : null}

              {app.minimumRequirements ? (
                <div className="pt-3 border-t border-[#C7DCF2] dark:border-[#343944]">
                  <p className="text-xs font-medium text-[#475569] dark:text-[#9CA3AF]">
                    Minimum Requirements
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#0F172A] dark:text-[#F1F5F9]">
                    {app.minimumRequirements}
                  </p>
                </div>
              ) : null}

              <div className="pt-3 border-t border-[#C7DCF2] dark:border-[#343944] flex items-center justify-between text-xs">
                <span className="text-[#475569] dark:text-[#9CA3AF]">Developer</span>
                <Link href="/about" className="font-medium text-[#0284C7] dark:text-[#7DD3FC] hover:underline">
                  {identity.profile.fullName}
                </Link>
              </div>

              <div className="pt-3 border-t border-[#C7DCF2] dark:border-[#343944] flex items-center gap-4 text-xs text-[#475569] dark:text-[#9CA3AF]">
                <Link
                  href={app.privacyPolicyUrl || '/privacy'}
                  className="inline-flex items-center gap-1 hover:text-[#0F172A] dark:hover:text-white"
                >
                  <Shield className="h-3.5 w-3.5" />
                  Privacy Policy
                </Link>
                <Link
                  href={app.termsUrl || '/terms'}
                  className="hover:text-[#0F172A] dark:hover:text-white"
                >
                  Terms
                </Link>
              </div>
            </div>
          </aside>
        </section>

        {/* Main Features */}
        {features.length > 0 ? (
          <section className="space-y-6 pt-8 border-t border-[#C7DCF2] dark:border-[#343944]">
            <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
              Key Capabilities
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {features.map((feat) => (
                <div
                  key={feat.id}
                  className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-5 space-y-2"
                >
                  <Layers className="h-5 w-5 text-[#0284C7] dark:text-[#7DD3FC]" />
                  <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {feat.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#475569] dark:text-[#9CA3AF]">
                    {feat.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Screenshots & Videos */}
        {media.length > 0 ? (
          <section className="space-y-6 pt-8 border-t border-[#C7DCF2] dark:border-[#343944]">
            <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
              Screenshots &amp; Media
            </h2>
            <MediaGallery media={media} appName={app.name} />
          </section>
        ) : null}

        {/* Changelogs & Upcoming Features */}
        {(changelogs.length > 0 || app.upcomingFeatures) ? (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 border-t border-[#C7DCF2] dark:border-[#343944]">
            {changelogs.length > 0 ? (
              <div className="lg:col-span-7 space-y-4">
                <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                  Changelog
                </h2>
                <div className="space-y-4">
                  {changelogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#9CA3AF] tabular-nums">
                        <span className="font-mono font-semibold text-[#0284C7] dark:text-[#7DD3FC]">
                          v{log.version}
                        </span>
                        <span>{log.releaseDate}</span>
                      </div>
                      <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {log.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[#475569] dark:text-[#9CA3AF]">
                        {log.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {app.upcomingFeatures ? (
              <div className="lg:col-span-5 space-y-4">
                <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                  Upcoming Roadmap
                </h2>
                <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-5 flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-[#0284C7] dark:text-[#7DD3FC] shrink-0 mt-0.5" />
                  <p className="text-sm leading-relaxed text-[#475569] dark:text-[#9CA3AF]">
                    {app.upcomingFeatures}
                  </p>
                </div>
              </div>
            ) : null}
          </section>
        ) : null}

        {/* User Reviews */}
        <AppReviews
          appId={app.id}
          appName={app.name}
          initialReviews={reviews}
          initialSummary={ratingSummary}
        />

        {/* Related Applications */}
        {relatedApps.length > 0 ? (
          <section className="space-y-6 pt-10 border-t border-[#C7DCF2] dark:border-[#343944]">
            <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
              More Applications
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedApps.map((rel) => (
                <AppCard
                  key={rel.id}
                  app={{
                    id: rel.id,
                    name: rel.name,
                    slug: rel.slug,
                    shortDescription: rel.shortDescription,
                    categoryName: 'Application',
                    logoUrl: rel.logoUrl,
                    coverImageUrl: rel.coverImageUrl,
                    version: rel.version,
                    status: rel.status,
                    featured: rel.featured,
                    platforms: rel.platforms,
                    averageRating: 0,
                    reviewCount: 0,
                  }}
                />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </PublicShell>
  );
}
