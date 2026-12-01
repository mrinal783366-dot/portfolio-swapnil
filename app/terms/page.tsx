import type { Metadata } from 'next';
import { PublicShell } from '@/components/public-shell';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description:
    'Terms and conditions governing software downloads, user reviews, and use of this developer portfolio platform.',
};

export default function TermsPage() {
  return (
    <PublicShell>
      <article className="mx-auto max-w-3xl px-4 sm:px-6 py-12 sm:py-16 space-y-6">
        <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          Terms &amp; Conditions
        </h1>
        <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
          Last updated: December 2026
        </p>

        <div className="space-y-5 text-sm sm:text-base leading-relaxed text-[#475569] dark:text-[#9CA3AF]">
          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              1. Application Downloads &amp; Licensing
            </h2>
            <p>
              Applications listed on this platform are provided via verified release links. Specific open-source or commercial license terms are included with each respective application package.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              2. Community Reviews
            </h2>
            <p>
              Authenticated users may publish one genuine review per application. Automated spam, abusive language, or impersonation may be hidden or removed by site moderators.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              3. Acceptable Use
            </h2>
            <p>
              You agree not to attempt unauthorized access to administrative endpoints, bypass rate limits, or disrupt platform availability.
            </p>
          </section>
        </div>
      </article>
    </PublicShell>
  );
}
