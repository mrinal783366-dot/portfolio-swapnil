'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, ShieldCheck } from 'lucide-react';
import { useAuth, useToast } from '@/components/providers';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';

export default function LoginPage() {
  const router = useRouter();
  const { sessionUser, loading, signIn, logout } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setSigningIn(true);
    try {
      await signIn(email, password);
      toast('Signed in successfully.');
      router.push('/admin');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Sign-in failed.', 'error');
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#EEF6FF] dark:bg-[#181A1F]">
      <SiteHeader siteName="Swapnil Biswas" />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-8 space-y-6">
          {loading ? (
            <p className="text-sm text-[#475569] dark:text-[#9CA3AF] text-center">
              Checking session...
            </p>
          ) : sessionUser ? (
            <div className="space-y-5">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#0284C7] dark:text-[#7DD3FC]">
                  Signed in
                </p>
                <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {sessionUser.displayName}
                </h1>
                <p className="text-sm text-[#475569] dark:text-[#9CA3AF]">
                  {sessionUser.email}
                </p>
              </div>

              <button
                type="button"
                onClick={() => router.push('/admin')}
                className="btn-3d-blue w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" />
                Open Admin Dashboard
              </button>

              <div className="flex items-center justify-between pt-2">
                <Link
                  href="/"
                  className="text-xs font-medium text-[#475569] dark:text-[#9CA3AF] hover:text-[#0284C7] dark:hover:text-[#7DD3FC]"
                >
                  Back to portfolio
                </Link>
                <button
                  type="button"
                  onClick={() => logout().then(() => toast('Signed out.'))}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                  Administrator Sign In
                </h1>
                <p className="mt-2 text-sm text-[#475569] dark:text-[#9CA3AF]">
                  This area is for the portfolio owner. Visitors can browse and
                  download apps without an account.
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-3">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                    Email address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="login-password" className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={signingIn}
                  className="btn-3d-blue w-full inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {signingIn ? 'Signing in...' : 'Continue'}
                </button>
              </form>

              <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                Access is restricted to the portfolio administrator account. No
                public sign-up is available.
              </p>
            </div>
          )}
        </div>
      </main>
      <SiteFooter
        siteName="Swapnil Biswas"
        tagline="Independent software studio crafting fast, minimalist applications."
        contactEmail="hello@swapnilbiswas.dev"
      />
    </div>
  );
}
