import type { Metadata } from 'next';
import { PublicShell } from '@/components/public-shell';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'Privacy policy describing how visitor analytics, contact inquiries, reviews, and newsletter subscriptions are handled.',
};

export default function PrivacyPage() {
  return (
    <PublicShell>
      <article className="mx-auto max-w-3xl px-4 sm:px-6 py-12 sm:py-16 space-y-6">
        <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          Privacy Policy
        </h1>
        <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
          Last updated: December 2026
        </p>

        <div className="space-y-5 text-sm sm:text-base leading-relaxed text-[#475569] dark:text-[#9CA3AF]">
          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              1. Information We Collect
            </h2>
            <p>
              When you submit a contact inquiry, subscribe to the newsletter, or sign in to leave an application review, we store only the information you explicitly provide (such as your name, email address, and review content).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              2. Privacy-Conscious Analytics
            </h2>
            <p>
              Aggregated page views, application download link clicks, and social channel clicks are recorded without third-party advertising trackers or persistent cross-site profiling cookies. Daily session identifiers are cryptographically hashed and never expose raw IP addresses in reports.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              3. Newsletter &amp; Unsubscribe Rights
            </h2>
            <p>
              Newsletter emails are sent only when you opt in. You may unsubscribe at any time using the unsubscribe page, which immediately marks your subscription inactive.
            </p>
          </section>
        </div>
      </article>
    </PublicShell>
  );
}
