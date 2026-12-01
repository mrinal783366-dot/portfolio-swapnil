'use client';

import React, { useState } from 'react';
import { useToast } from './providers';

const CATEGORIES = [
  'General Inquiry',
  'Business Proposal',
  'Collaboration',
  'App Support',
  'Bug Report',
  'Feedback',
  'Other',
] as const;

export function ContactForm() {
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<string>('General Inquiry');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          subject,
          category,
          message,
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Please check your input fields and try again.';
        setFeedback({ type: 'error', text: msg });
        toast(msg, 'error');
      } else {
        setFeedback({ type: 'success', text: data.message });
        toast(data.message, 'success');
        setName('');
        setEmail('');
        setSubject('');
        setCategory('General Inquiry');
        setMessage('');
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Network error while sending your message. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 sm:p-8 space-y-5"
    >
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

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="contact-name"
            className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1.5"
          >
            Full name
          </label>
          <input
            id="contact-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jane Doe"
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#38BDF8] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="contact-email"
            className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1.5"
          >
            Email address
          </label>
          <input
            id="contact-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="jane@company.com"
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#38BDF8] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="contact-category"
            className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1.5"
          >
            Inquiry category
          </label>
          <select
            id="contact-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#38BDF8] focus:outline-none"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="contact-subject"
            className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1.5"
          >
            Subject
          </label>
          <input
            id="contact-subject"
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Project inquiry or app question"
            className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#38BDF8] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1.5"
        >
          Message
        </label>
        <textarea
          id="contact-message"
          required
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell me about your project, collaboration idea, or app feedback..."
          className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#38BDF8] focus:outline-none"
        />
      </div>

      {feedback ? (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
              : 'bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-900'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="btn-3d-blue w-full sm:w-auto inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-bold disabled:opacity-60 cursor-pointer"
      >
        {submitting ? 'Sending Message...' : 'Send Message'}
      </button>
    </form>
  );
}
