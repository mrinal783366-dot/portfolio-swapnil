'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useToast } from './providers';

interface NewsletterFormProps {
  compact?: boolean;
}

export function NewsletterForm({ compact = false }: NewsletterFormProps) {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [website, setWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, website }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Subscription failed.';
        setStatusMessage({ type: 'error', text: msg });
        toast(msg, 'error');
      } else {
        setStatusMessage({ type: 'success', text: data.message });
        toast(data.message, 'success');
        if (!data.alreadySubscribed) {
          setEmail('');
          setName('');
        }
      }
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Network error. Please check your connection and try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      {/* Honeypot */}
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      <div className={`flex flex-col ${compact ? 'sm:flex-row' : 'md:flex-row'} gap-3`}>
        {!compact ? (
          <div className="sm:w-48">
            <label htmlFor="newsletter-name" className="sr-only">
              Name (optional)
            </label>
            <input
              id="newsletter-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name (optional)"
              className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#475569] dark:placeholder:text-[#9CA3AF] focus:border-[#38BDF8] focus:outline-none"
            />
          </div>
        ) : null}

        <div className="flex-1">
          <label htmlFor={compact ? 'newsletter-email-compact' : 'newsletter-email'} className="sr-only">
            Email address
          </label>
          <input
            id={compact ? 'newsletter-email-compact' : 'newsletter-email'}
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#475569] dark:placeholder:text-[#9CA3AF] focus:border-[#38BDF8] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-3d-blue inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {submitting ? 'Subscribing...' : 'Subscribe'}
        </button>
      </div>

      {statusMessage ? (
        <p
          role="status"
          className={`text-xs ${
            statusMessage.type === 'success'
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-rose-700 dark:text-rose-400'
          }`}
        >
          {statusMessage.text}
        </p>
      ) : null}

      <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
        Release notes and occasional build updates only.{' '}
        <Link
          href="/newsletter/unsubscribe"
          className="underline underline-offset-4 hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
        >
          Unsubscribe anytime
        </Link>
        .
      </p>
    </form>
  );
}
