import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, MapPin } from 'lucide-react';
import { PublicShell } from '@/components/public-shell';
import { SafeImage } from '@/components/safe-image';
import { getAboutData } from '@/src/db/queries.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'About Me',
  description:
    'Developer biography, engineering background, technical skills, development interests, and career experience.',
};

export default async function AboutPage() {
  const { profile, skills, experiences } = await getAboutData();

  const skillsByCategory = new Map<string, typeof skills>();
  for (const s of skills) {
    const list = skillsByCategory.get(s.category) ?? [];
    list.push(s);
    skillsByCategory.set(s.category, list);
  }

  return (
    <PublicShell>
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 sm:py-16 space-y-16">
        {/* Developer Identity Split */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5">
            <div className="aspect-video rounded-2xl border border-[#C7DCF2] dark:border-[#343944] overflow-hidden bg-[#14161A]">
              <SafeImage
                src={profile.avatarUrl}
                alt={profile.fullName}
                fallbackLabel={profile.fullName}
                className="w-full h-full object-cover object-left"
              />
            </div>
          </div>

          <div className="md:col-span-7 space-y-5">
            <div>
              <p className="text-sm font-medium text-[#0284C7] dark:text-[#7DD3FC]">
                {profile.professionalTitle}
              </p>
              <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                {profile.fullName}
              </h1>
              {profile.location ? (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#475569] dark:text-[#9CA3AF]">
                  <MapPin className="h-3.5 w-3.5" />
                  {profile.location}
                </p>
              ) : null}
            </div>

            <p className="text-base font-medium leading-relaxed text-[#0F172A] dark:text-[#F1F5F9]">
              {profile.shortIntro}
            </p>

            <div className="text-sm sm:text-base leading-relaxed text-[#475569] dark:text-[#9CA3AF] whitespace-pre-line">
              {profile.bio}
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/apps"
                className="btn-3d-blue inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
              >
                Explore Applications
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-5 py-2.5 text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#38BDF8]"
              >
                Get in Touch
              </Link>
            </div>
          </div>
        </section>

        {/* Interests & Future Goals */}
        {(profile.interests.length > 0 || profile.futureGoals) ? (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-12 border-t border-[#C7DCF2] dark:border-[#343944]">
            {profile.interests.length > 0 ? (
              <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-3">
                <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Development Focus &amp; Interests
                </h2>
                <ul className="space-y-2 text-sm text-[#475569] dark:text-[#9CA3AF]">
                  {profile.interests.map((interest, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <span className="text-[#0284C7] dark:text-[#7DD3FC]">—</span>
                      <span>{interest}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {profile.futureGoals ? (
              <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-3">
                <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Looking Ahead
                </h2>
                <p className="text-sm leading-relaxed text-[#475569] dark:text-[#9CA3AF]">
                  {profile.futureGoals}
                </p>
              </div>
            ) : null}
          </section>
        ) : null}

        {/* Technical Skills */}
        {skills.length > 0 ? (
          <section className="space-y-6 pt-12 border-t border-[#C7DCF2] dark:border-[#343944]">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                Technical Skills
              </h2>
              <p className="mt-1 text-sm text-[#475569] dark:text-[#9CA3AF]">
                Languages, frameworks, databases, and tools used across shipped software.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from(skillsByCategory.entries()).map(([category, items]) => (
                <div
                  key={category}
                  className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-5 space-y-3"
                >
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-[#9CA3AF]">
                    {category}
                  </h3>
                  <div className="space-y-2">
                    {items.map((skill) => (
                      <div
                        key={skill.id}
                        className="flex items-center justify-between text-sm"
                      >
                        <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                          {skill.name}
                        </span>
                        {skill.proficiency ? (
                          <span className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                            {skill.proficiency}
                          </span>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Career & Experience Timeline */}
        {experiences.length > 0 ? (
          <section className="space-y-6 pt-12 border-t border-[#C7DCF2] dark:border-[#343944]">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                Career &amp; Experience
              </h2>
              <p className="mt-1 text-sm text-[#475569] dark:text-[#9CA3AF]">
                Roles, studios, and engineering milestones.
              </p>
            </div>

            <div className="space-y-4">
              {experiences.map((exp) => (
                <article
                  key={exp.id}
                  className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-2"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs text-[#475569] dark:text-[#9CA3AF] tabular-nums">
                    <span className="font-semibold text-[#0284C7] dark:text-[#7DD3FC]">
                      {exp.organization}
                    </span>
                    <span>
                      {exp.startDate} — {exp.isCurrent ? 'Present' : exp.endDate}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {exp.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#475569] dark:text-[#9CA3AF]">
                    {exp.description}
                  </p>
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </PublicShell>
  );
}
