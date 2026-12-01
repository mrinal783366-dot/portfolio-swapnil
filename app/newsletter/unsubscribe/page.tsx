'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';

function UnsubscribeForm() {
  const params = useSearchParams();
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setResult(null);
    try {
      const res = await fetch('/api/newsletter/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResult({ type: 'error', text: data.error || 'Could not unsubscribe.' });
      } else {
        setResult({ type: 'success', text: data.message });
      }
    } catch {
      setResult({ type: 'error', text: 'Network error. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 sm:px-6 py-20 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          Unsubscribe from Newsletter
        </h1>
        <p className="mt-2 text-sm text-[#475569] dark:text-[#9CA3AF]">
          Enter your email address below to opt out of future release announcements.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4"
      >
        <div>
          <label htmlFor="unsub-email" className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
            Email address
          </label>
          <input
            id="unsub-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2.5 text-sm"
          />
        </div>

        {result ? (
          <p
            role="status"
            className={`text-xs ${
              result.type === 'success'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            {result.text}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-[#0F172A] dark:bg-[#F1F5F9] px-4 py-2.5 text-sm font-semibold text-white dark:text-[#181A1F] cursor-pointer"
        >
          {submitting ? 'Processing...' : 'Unsubscribe'}
        </button>
      </form>

      <Link href="/" className="inline-block text-xs text-[#0284C7] dark:text-[#7DD3FC] hover:underline">
        Return to homepage
      </Link>
    </div>
  );
}

export default function UnsubscribePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#EEF6FF] dark:bg-[#181A1F]">
      <SiteHeader siteName="Swapnil Biswas" />
      <main className="flex-1">
        <Suspense fallback={<div className="p-12 text-center text-sm">Loading...</div>}>
          <UnsubscribeForm />
        </Suspense>
      </main>
      <SiteFooter
        siteName="Swapnil Biswas"
        tagline="Independent software studio crafting fast, minimalist applications."
        contactEmail="hello@swapnilbiswas.dev"
      />
    </div>
  );
}
