import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Clock,
  Mail,
  MapPin,
  Sparkles,
  Star,
  Wrench,
} from 'lucide-react';
import { PublicShell } from '@/components/public-shell';
import { SafeImage } from '@/components/safe-image';
import { AppCard } from '@/components/app-card';
import { AppCover } from '@/components/app-cover';
import { AppIcon } from '@/components/app-icon';
import { NewsletterForm } from '@/components/newsletter-form';
import {
  SocialPlatformIcon,
  getSocialBrandBadgeClass,
} from '@/components/social-icon';
import { MotionReveal } from '@/components/motion-section';
import { HeroRotatingHeadline } from '@/components/hero-rotating-text';
import {
  getAboutData,
  getActiveSocialAccounts,
  getPublishedAppsWithStats,
  getPublishedBlogPosts,
  getRecentApprovedReviews,
  getSiteNotices,
} from '@/src/db/queries.ts';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [
    aboutData,
    { apps: allPublishedApps },
    allSocials,
    { posts },
    recentReviews,
    activeNotices,
  ] = await Promise.all([
    getAboutData(),
    getPublishedAppsWithStats({ filter: 'all' }),
    getActiveSocialAccounts(false),
    getPublishedBlogPosts(3),
    getRecentApprovedReviews(3),
    getSiteNotices(true),
  ]);

  const { profile, settings, skills } = aboutData;
  const heroTitle = settings.hero_title || 'Building Ideas Into Reality.';

  const onlyApps = allPublishedApps.filter((a) => !a.isProjectOnly);
  const liveApps = onlyApps
    .filter((a) => a.status !== 'Coming Soon' && a.status !== 'In Development')
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, 6);
  const upcomingAndDevApps = allPublishedApps.filter(
    (a) => a.status === 'Coming Soon' || a.status === 'In Development'
  );
  const studioProjects = allPublishedApps.filter(
    (a) =>
      a.isProjectOnly &&
      a.status !== 'Coming Soon' &&
      a.status !== 'In Development'
  );

  const bioSummary =
    profile.bio.split('\n\n')[0] ||
    'I design and engineer focused software products across desktop, web, and mobile platforms.';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.fullName,
    jobTitle: profile.professionalTitle,
    description: bioSummary,
    url: process.env.APP_URL || 'http://localhost:3000',
    sameAs: allSocials.map((s) => s.profileUrl),
  };

  return (
    <PublicShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Centered Big Glowing Hero Arena */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6 pt-20 sm:pt-28 pb-16 text-center overflow-x-clip select-none">
        <MotionReveal className="flex flex-col items-center">
          <p className="text-sm sm:text-base font-bold tracking-[0.22em] uppercase text-[#0284C7] dark:text-[#CBD5E1]">
            Welcome to my arena
          </p>

          <HeroRotatingHeadline primaryHeadline={heroTitle} />

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/apps"
              className="btn-3d-blue inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-sm font-bold whitespace-nowrap shrink-0"
            >
              Explore My Apps
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/socials"
              className="btn-3d-secondary inline-flex items-center justify-center rounded-xl px-7 py-3.5 text-sm font-bold whitespace-nowrap shrink-0"
            >
              Social Hub
            </Link>
            <Link
              href="/contact"
              className="btn-3d-secondary inline-flex items-center justify-center rounded-xl px-6 py-3.5 text-sm font-bold whitespace-nowrap shrink-0"
            >
              Contact Me
            </Link>
          </div>
        </MotionReveal>
      </section>

      {/* Active Notices Board */}
      {activeNotices.length > 0 ? (
        <MotionReveal className="mx-auto max-w-6xl px-4 sm:px-6 pb-10">
          <div className="rounded-2xl border border-[#7DD3FC] dark:border-[#38BDF8]/40 bg-white/95 dark:bg-[#22252B]/95 backdrop-blur-sm p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#0284C7] dark:text-[#7DD3FC]">
              <Bell className="h-4 w-4" />
              <span>Notices &amp; Announcements</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeNotices.map((notice) => {
                const badgeClass =
                  notice.type === 'alert'
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : notice.type === 'update'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#7DD3FC]';
                const badgeLabel =
                  notice.type === 'alert'
                    ? 'Important'
                    : notice.type === 'update'
                      ? 'Update'
                      : 'Notice';
                return (
                  <div
                    key={notice.id}
                    className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF]/60 dark:bg-[#181A1F]/70 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                      >
                        {badgeLabel}
                      </span>
                      <span className="text-[11px] text-[#475569] dark:text-[#9CA3AF] tabular-nums">
                        {new Date(notice.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {notice.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#475569] dark:text-[#9CA3AF] whitespace-pre-line">
                      {notice.message}
                    </p>
                    {notice.linkUrl ? (
                      <Link
                        href={notice.linkUrl}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] dark:text-[#7DD3FC] hover:underline pt-1"
                      >
                        {notice.linkLabel || 'Learn more'}
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </MotionReveal>
      ) : null}

      {/* Full 16:9 Ratio Studio Portrait + Overlay Developer Info (About Me) */}
      <MotionReveal className="mx-auto max-w-6xl px-4 sm:px-6 pb-12">
        <div className="relative rounded-3xl border border-[#C7DCF2] dark:border-[#343944] bg-[#14161A] overflow-hidden md:aspect-video flex flex-col md:flex-row md:items-center group">
          <div className="relative aspect-video w-full md:aspect-auto md:absolute md:inset-0 shrink-0 overflow-hidden bg-[#14161A]">
            <SafeImage
              src={profile.avatarUrl}
              alt={`${profile.fullName} portrait`}
              fallbackLabel={profile.fullName}
              className="w-full h-full object-cover object-left md:object-center transition-transform duration-700 group-hover:scale-[1.02]"
            />
            <div
              aria-hidden="true"
              className="hidden md:block absolute inset-0 bg-gradient-to-r from-transparent via-[#121418]/72 to-[#121418]/94"
            />
            <div
              aria-hidden="true"
              className="md:hidden absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#14161A] to-transparent"
            />
          </div>

          <div className="relative z-10 w-full md:w-[56%] lg:w-[54%] md:ml-auto bg-[#14161A] md:bg-transparent p-6 sm:p-8 lg:p-12 space-y-3.5 sm:space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#7DD3FC]">
              About Me
            </p>
            <div className="space-y-1">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
                {profile.fullName}
              </h2>
              <p className="text-sm font-medium text-[#CBD5E1]">
                {profile.professionalTitle}
              </p>
            </div>

            <p className="text-sm sm:text-[15px] leading-relaxed text-[#E2E8F0] md:line-clamp-3 lg:line-clamp-4 max-w-xl">
              {bioSummary}
            </p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#CBD5E1] pt-0.5">
              {profile.location ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#7DD3FC]" />
                  {profile.location}
                </span>
              ) : null}
              <a
                href={`mailto:${profile.contactEmail}`}
                className="inline-flex items-center gap-1.5 hover:text-[#7DD3FC] transition-colors"
              >
                <Mail className="h-3.5 w-3.5 text-[#7DD3FC]" />
                {profile.contactEmail}
              </a>
            </div>

            {profile.interests.length > 0 ? (
              <p className="text-xs text-[#94A3B8]">
                Focus: {profile.interests.slice(0, 4).join(' · ')}
              </p>
            ) : null}

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                href="/about"
                className="btn-3d-blue inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
              >
                Full developer profile
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/contact"
                className="btn-3d-secondary inline-flex items-center rounded-xl px-4 py-2 text-xs font-bold"
              >
                Start a conversation
              </Link>
            </div>
          </div>
        </div>

        {/* Full-Width Developer Stats Strip */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#C7DCF2] dark:divide-[#343944] rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white/95 dark:bg-[#22252B]/95 backdrop-blur-sm">
          <div className="p-5 sm:p-6">
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
              Published Apps
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              {liveApps.length}
            </p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
              Upcoming &amp; In Dev
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              {upcomingAndDevApps.length}
            </p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
              Social Channels
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              {allSocials.length}
            </p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
              Core Technologies
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              {skills.length}
            </p>
          </div>
        </div>
      </MotionReveal>

      {/* Published Applications */}
      <MotionReveal className="mx-auto max-w-6xl px-4 sm:px-6 py-14">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
              Published Applications
            </h2>
            <p className="mt-2 text-sm text-[#475569] dark:text-[#9CA3AF]">
              Live software crafted for speed, clarity, and daily utility.
            </p>
          </div>
          <Link
            href="/apps"
            className="btn-3d-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0"
          >
            View all apps
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {liveApps.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#C7DCF2] dark:border-[#343944] bg-white/80 dark:bg-[#22252B]/80 p-10 text-center space-y-3">
            <p className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              No applications published yet.
            </p>
            <p className="text-sm text-[#475569] dark:text-[#9CA3AF] max-w-md mx-auto">
              Applications added and published from the Admin Panel will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {liveApps.map((app) => (
              <AppCard key={app.id} app={app} />
            ))}
          </div>
        )}
      </MotionReveal>

      {/* Upcoming & Under Development Apps */}
      {upcomingAndDevApps.length > 0 ? (
        <MotionReveal className="mx-auto max-w-6xl px-4 sm:px-6 py-14 border-t border-[#C7DCF2] dark:border-[#343944]">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#0284C7] dark:text-[#7DD3FC] mb-1">
                <Sparkles className="h-3.5 w-3.5" />
                <span>In the Pipeline</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                Upcoming &amp; Under Development
              </h2>
              <p className="mt-2 text-sm text-[#475569] dark:text-[#9CA3AF]">
                Applications currently being built or scheduled for upcoming release.
              </p>
            </div>
            <Link
              href="/apps"
              className="btn-3d-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0"
            >
              Explore roadmap
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingAndDevApps.map((app) => {
              const isUpcoming = app.status === 'Coming Soon';
              return (
                <Link
                  key={app.id}
                  href={`/apps/${app.slug}`}
                  className="group flex flex-col rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white/95 dark:bg-[#22252B]/95 backdrop-blur-sm overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#38BDF8]"
                >
                  {/* Cover banner (16:9) — cover image only, styled placeholder when missing */}
                  <div className="relative aspect-video overflow-hidden bg-[#E0EEFC] dark:bg-[#181A1F]">
                    <AppCover
                      src={app.coverImageUrl}
                      name={app.name}
                      className="transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5 sm:p-6 flex-1 flex flex-col space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          isUpcoming
                            ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {isUpcoming ? (
                          <Clock className="h-3 w-3" />
                        ) : (
                          <Wrench className="h-3 w-3" />
                        )}
                        {isUpcoming ? 'Upcoming' : 'Under Development'}
                      </span>
                      <span className="text-xs font-mono text-[#475569] dark:text-[#9CA3AF]">
                        v{app.version}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      {/* App icon: square 1:1 (4:4) */}
                      <AppIcon
                        src={app.logoUrl}
                        name={app.name}
                        className="h-11 w-11 rounded-xl border border-[#C7DCF2] dark:border-[#343944] shadow-sm"
                        textClassName="text-base"
                      />
                      <h3 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#0284C7] dark:group-hover:text-[#7DD3FC]">
                        {app.name}
                      </h3>
                    </div>
                    <p className="text-sm text-[#475569] dark:text-[#9CA3AF] line-clamp-2 flex-1">
                      {app.shortDescription}
                    </p>
                    {app.upcomingFeatures ? (
                      <p className="text-xs text-[#0284C7] dark:text-[#7DD3FC] line-clamp-2 pt-2 border-t border-[#C7DCF2] dark:border-[#343944]">
                        Planned: {app.upcomingFeatures}
                      </p>
                    ) : null}
                  </div>
                </Link>
              );
            })}
          </div>
        </MotionReveal>
      ) : null}

      {/* Projects (only shown if added) + Core Stack */}
      <MotionReveal className="mx-auto max-w-6xl px-4 sm:px-6 py-14 border-t border-[#C7DCF2] dark:border-[#343944]">
        <div
          className={`grid grid-cols-1 ${
            studioProjects.length > 0 ? 'lg:grid-cols-12' : ''
          } gap-10`}
        >
          {studioProjects.length > 0 ? (
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                    Projects &amp; Experiments
                  </h2>
                  <p className="mt-1 text-sm text-[#475569] dark:text-[#9CA3AF]">
                    Additional engineering builds and standalone software projects.
                  </p>
                </div>
                <Link
                  href="/projects"
                  className="btn-3d-secondary inline-flex items-center rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap"
                >
                  All projects
                </Link>
              </div>

              <div className="divide-y divide-[#C7DCF2] dark:divide-[#343944] rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white/95 dark:bg-[#22252B]/95 backdrop-blur-sm">
                {studioProjects.map((proj) => (
                  <Link
                    key={proj.id}
                    href={`/apps/${proj.slug}`}
                    className="flex items-center justify-between gap-4 p-5 hover:bg-[#E0EEFC]/60 dark:hover:bg-[#2B2F37] transition-colors first:rounded-t-2xl last:rounded-b-2xl"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                        {proj.categoryName} · v{proj.version} · {proj.status}
                      </p>
                      <p className="mt-1 text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                        {proj.name}
                      </p>
                      <p className="mt-1 text-xs text-[#475569] dark:text-[#9CA3AF] line-clamp-1">
                        {proj.shortDescription}
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-[#0284C7] dark:text-[#7DD3FC] shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          <div
            className={`${
              studioProjects.length > 0 ? 'lg:col-span-5' : ''
            } space-y-6`}
          >
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                  Core Stack
                </h2>
                <p className="mt-1 text-sm text-[#475569] dark:text-[#9CA3AF]">
                  Languages, frameworks, and infrastructure.
                </p>
              </div>
              <Link
                href="/about"
                className="btn-3d-secondary inline-flex items-center rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap"
              >
                Full profile
              </Link>
            </div>

            <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white/95 dark:bg-[#22252B]/95 backdrop-blur-sm p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {skills.slice(0, 8).map((skill) => (
                <div
                  key={skill.id}
                  className="flex items-center justify-between text-sm rounded-xl border border-[#C7DCF2] dark:border-[#343944] px-4 py-3"
                >
                  <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                    {skill.name}
                  </span>
                  <span className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                    {skill.category}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </MotionReveal>

      {/* Latest Updates & Blog (shown when posts exist) */}
      {posts.length > 0 ? (
        <MotionReveal className="mx-auto max-w-6xl px-4 sm:px-6 py-14 border-t border-[#C7DCF2] dark:border-[#343944]">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                Latest Updates &amp; Essays
              </h2>
              <p className="mt-2 text-sm text-[#475569] dark:text-[#9CA3AF]">
                Release announcements, engineering architecture notes, and product progress.
              </p>
            </div>
            <Link
              href="/blog"
              className="btn-3d-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0"
            >
              Read blog
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {posts.map((post) => (
              <article
                key={post.id}
                className="group flex flex-col rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white/95 dark:bg-[#22252B]/95 backdrop-blur-sm p-6"
              >
                <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                  {post.contentType} ·{' '}
                  {post.publishedAt
                    ? new Date(post.publishedAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : ''}
                </p>
                <Link
                  href={`/blog/${post.slug}`}
                  className="mt-2 text-lg font-semibold leading-snug text-[#0F172A] dark:text-[#F1F5F9] group-hover:text-[#0284C7] dark:group-hover:text-[#7DD3FC] transition-colors"
                >
                  {post.title}
                </Link>
                <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#9CA3AF] line-clamp-3 flex-1">
                  {post.excerpt}
                </p>
                <Link
                  href={`/blog/${post.slug}`}
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] dark:text-[#7DD3FC] hover:underline"
                >
                  Read more
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </article>
            ))}
          </div>
        </MotionReveal>
      ) : null}

      {/* Community Reviews & Newsletter */}
      <MotionReveal className="mx-auto max-w-6xl px-4 sm:px-6 py-14 border-t border-[#C7DCF2] dark:border-[#343944]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white/95 dark:bg-[#22252B]/95 backdrop-blur-sm p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Community Reviews
              </h2>
              <p className="mt-1 text-sm text-[#475569] dark:text-[#9CA3AF]">
                Honest feedback from real users across published applications.
              </p>
            </div>

            {recentReviews.length === 0 ? (
              <div className="my-8 space-y-2">
                <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                  No user reviews submitted yet.
                </p>
                <p className="text-xs leading-relaxed text-[#475569] dark:text-[#9CA3AF]">
                  Try any published application on its detail page to submit the first review.
                </p>
              </div>
            ) : (
              <div className="my-6 space-y-4">
                {recentReviews.map((rev) => (
                  <Link
                    key={rev.id}
                    href={`/apps/${rev.appSlug}#reviews`}
                    className="block rounded-xl border border-[#C7DCF2] dark:border-[#343944] p-4 hover:border-[#38BDF8] transition-colors"
                  >
                    <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#9CA3AF]">
                      <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {rev.authorName} on {rev.appName}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-[#38BDF8] text-[#38BDF8]" />
                        {rev.rating}/5
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-[#475569] dark:text-[#9CA3AF] line-clamp-2">
                      {rev.content}
                    </p>
                  </Link>
                ))}
              </div>
            )}

            <div>
              <Link
                href="/apps"
                className="btn-3d-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
              >
                Browse applications to rate
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white/95 dark:bg-[#22252B]/95 backdrop-blur-sm p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div>
              <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Subscribe to Build Updates
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#475569] dark:text-[#9CA3AF]">
                Get notified directly when new applications launch, major versions ship, or updates go live.
              </p>
            </div>
            <NewsletterForm />
          </div>
        </div>
      </MotionReveal>

      {/* Final Section: Social Channels Hub */}
      {allSocials.length > 0 ? (
        <MotionReveal className="mx-auto max-w-6xl px-4 sm:px-6 pt-14 pb-4 border-t border-[#C7DCF2] dark:border-[#343944]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                Connect Across Platforms
              </h2>
              <p className="mt-2 text-sm text-[#475569] dark:text-[#9CA3AF]">
                Follow official social channels, updates, and repositories.
              </p>
            </div>
            <Link
              href="/socials"
              className="btn-3d-secondary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0"
            >
              All social channels
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {allSocials.map((soc) => (
              <a
                key={soc.id}
                href={soc.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-3 rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white/95 dark:bg-[#22252B]/95 backdrop-blur-sm p-4 transition-all hover:border-[#38BDF8] hover:-translate-y-0.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl shrink-0 transition-transform duration-200 group-hover:scale-105 ${getSocialBrandBadgeClass(
                      soc.platform
                    )}`}
                  >
                    <SocialPlatformIcon platform={soc.platform} className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#475569] dark:text-[#9CA3AF]">
                      {soc.platform}
                    </p>
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                      {soc.title}
                    </p>
                    <p className="text-[11px] font-mono text-[#475569] dark:text-[#9CA3AF] truncate">
                      {soc.username}
                    </p>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#475569] dark:text-[#9CA3AF] group-hover:text-[#0284C7] dark:group-hover:text-[#7DD3FC] shrink-0" />
              </a>
            ))}
          </div>
        </MotionReveal>
      ) : null}
    </PublicShell>
  );
}
