import Link from 'next/link';
import { PublicShell } from '@/components/public-shell';

export default function NotFoundPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-xl px-4 sm:px-6 py-24 text-center space-y-5">
        <p className="text-xs font-mono text-[#0284C7] dark:text-[#7DD3FC]">404</p>
        <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          Page not found
        </h1>
        <p className="text-sm text-[#475569] dark:text-[#9CA3AF]">
          The application, article, or page you requested could not be found.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <Link
            href="/"
            className="btn-3d-blue rounded-xl px-5 py-2.5 text-sm font-semibold"
          >
            Back to Home
          </Link>
          <Link
            href="/apps"
            className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] px-5 py-2.5 text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
          >
            Browse Apps
          </Link>
        </div>
      </div>
    </PublicShell>
  );
}
