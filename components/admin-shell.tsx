'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  AppWindow,
  BarChart3,
  Briefcase,
  Code2,
  ExternalLink,
  FileText,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquareWarning,
  Moon,
  Settings,
  Share2,
  ShieldAlert,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useAuth, useTheme, useToast } from './providers';

const adminNavItems = [
  { href: '/admin', label: 'Control Center', icon: LayoutDashboard },
  { href: '/admin/apps', label: 'Applications', icon: AppWindow },
  { href: '/admin/socials', label: 'Social Hub', icon: Share2 },
  { href: '/admin/reviews', label: 'Reviews', icon: MessageSquareWarning },
  { href: '/admin/messages', label: 'Messages', icon: Inbox },
  { href: '/admin/blog', label: 'Blog & Updates', icon: FileText },
  { href: '/admin/newsletter', label: 'Newsletter', icon: Mail },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/admin/profile', label: 'Profile', icon: User },
  { href: '/admin/skills', label: 'Skills', icon: Code2 },
  { href: '/admin/experience', label: 'Experience', icon: Briefcase },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { sessionUser, loading, signIn, logout } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const { toast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setSigningIn(true);
    try {
      await signIn(email, password);
      toast('Signed in successfully.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Sign-in failed.', 'error');
    } finally {
      setSigningIn(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EEF6FF] dark:bg-[#181A1F] text-sm text-[#475569] dark:text-[#9CA3AF]">
        Verifying administrator session...
      </div>
    );
  }

  if (!sessionUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EEF6FF] dark:bg-[#181A1F] px-4">
        <div className="w-full max-w-md rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-8 space-y-5 text-center">
          <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Admin Authentication Required
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#9CA3AF]">
            Sign in with your administrator credentials to access the portfolio CMS and analytics console.
          </p>
          <form onSubmit={handleLogin} className="space-y-3 text-left">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                Email address
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                Password
              </label>
              <input
                id="admin-password"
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
              className="btn-3d-blue w-full rounded-xl px-5 py-3 text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {signingIn ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
          <Link
            href="/"
            className="inline-block text-xs text-[#475569] dark:text-[#9CA3AF] hover:text-[#0284C7] dark:hover:text-[#7DD3FC]"
          >
            Return to public site
          </Link>
        </div>
      </div>
    );
  }

  if (sessionUser.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EEF6FF] dark:bg-[#181A1F] px-4">
        <div className="w-full max-w-md rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-8 space-y-4 text-center">
          <ShieldAlert className="h-8 w-8 text-rose-500 mx-auto" />
          <h1 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            Administrator Access Denied
          </h1>
          <p className="text-sm text-[#475569] dark:text-[#9CA3AF]">
            Signed in as <span className="font-mono">{sessionUser.email}</span>, which does not hold administrator privileges.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/"
              className="rounded-xl bg-[#0F172A] dark:bg-[#F1F5F9] px-4 py-2 text-xs font-semibold text-white dark:text-[#181A1F]"
            >
              Back to Portfolio
            </Link>
            <button
              type="button"
              onClick={() => logout()}
              className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] px-4 py-2 text-xs font-medium cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#EEF6FF] dark:bg-[#181A1F]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#1E2026]">
        <div className="h-16 flex items-center justify-between px-5 border-b border-[#C7DCF2] dark:border-[#343944]">
          <Link
            href="/admin"
            className="text-base font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]"
          >
            Studio Admin
          </Link>
          <Link
            href="/"
            title="View public site"
            aria-label="View public site"
            className="p-1.5 rounded-lg text-[#475569] hover:text-[#0284C7] dark:hover:text-[#7DD3FC]"
          >
            <ExternalLink className="h-4 w-4" />
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {adminNavItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/admin'
                ? pathname === '/admin'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#38BDF8]/10 text-[#0284C7] dark:text-[#7DD3FC]'
                    : 'text-[#475569] dark:text-[#9CA3AF] hover:bg-[#E0EEFC] dark:hover:bg-[#2B2F37] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#C7DCF2] dark:border-[#343944] space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
              {sessionUser.displayName}
            </p>
            <p className="text-[#475569] dark:text-[#9CA3AF] truncate">
              {sessionUser.email}
            </p>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#C7DCF2] dark:border-[#343944] px-3 py-2 text-xs font-medium text-[#475569] dark:text-[#9CA3AF] hover:text-rose-500 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/50"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="w-64 h-full bg-white dark:bg-[#1E2026] p-4 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#C7DCF2] dark:border-[#343944]">
              <span className="font-bold text-base">Studio Admin</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close admin menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 py-4 space-y-1 overflow-y-auto">
              {adminNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#E0EEFC] dark:hover:bg-[#2B2F37]"
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      ) : null}

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#1E2026] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-lg hover:bg-[#E0EEFC] dark:hover:bg-[#2B2F37]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <Link
                href="/admin"
                className="text-[#475569] dark:text-[#9CA3AF] hover:text-[#0F172A] dark:hover:text-white"
              >
                Admin
              </Link>
              <span className="text-[#475569] dark:text-[#9CA3AF]">/</span>
              <h1 className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')
              }
              aria-label="Toggle color theme"
              className="p-2 rounded-lg border border-[#C7DCF2] dark:border-[#343944] text-[#475569] dark:text-[#9CA3AF] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#C7DCF2] dark:border-[#343944] px-3 py-1.5 text-xs font-medium hover:border-[#38BDF8] whitespace-nowrap"
            >
              Public Site
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
