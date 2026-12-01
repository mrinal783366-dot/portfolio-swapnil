'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleAuthProvider } from '@/lib/firebase';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export type ThemePreference = 'light' | 'dark' | 'system';

interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme: ThemePreference) => void;
  cycleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'system',
  resolvedTheme: 'dark',
  setTheme: () => {},
  cycleTheme: () => {},
});

export interface AuthSessionUser {
  uid: string;
  email: string;
  displayName: string;
  avatarUrl: string;
  role: 'admin' | 'user';
}

interface AuthContextValue {
  firebaseUser: User | null;
  sessionUser: AuthSessionUser | null;
  idToken: string | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  firebaseUser: null,
  sessionUser: null,
  idToken: null,
  loading: true,
  signInWithGoogle: async () => {},
  logout: async () => {},
  refreshSession: async () => {},
});

interface ToastItem {
  id: string;
  type: 'success' | 'error';
  message: string;
}

interface ToastContextValue {
  toast: (message: string, type?: 'success' | 'error') => void;
}

const ToastContext = createContext<ToastContextValue>({
  toast: () => {},
});

export function Providers({ children }: { children: React.ReactNode }) {
  // Theme state
  const [theme, setThemeState] = useState<ThemePreference>('system');
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');

  const applyTheme = useCallback((pref: ThemePreference) => {
    if (typeof window === 'undefined') return;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const actual = pref === 'dark' || (pref === 'system' && prefersDark) ? 'dark' : 'light';
    if (actual === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    return actual;
  }, []);

  useEffect(() => {
    const stored =
      (localStorage.getItem('portfolio_theme') as ThemePreference | null) ?? 'system';
    const actual = applyTheme(stored) ?? 'light';
    const raf = requestAnimationFrame(() => {
      setThemeState(stored);
      setResolvedTheme(actual);
    });

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => {
      const current =
        (localStorage.getItem('portfolio_theme') as ThemePreference | null) ?? 'system';
      if (current === 'system') {
        const nextActual = applyTheme('system') ?? 'light';
        setResolvedTheme(nextActual);
      }
    };
    media.addEventListener('change', listener);
    return () => {
      cancelAnimationFrame(raf);
      media.removeEventListener('change', listener);
    };
  }, [applyTheme]);

  const setTheme = useCallback(
    (next: ThemePreference) => {
      setThemeState(next);
      localStorage.setItem('portfolio_theme', next);
      const actual = applyTheme(next) ?? 'light';
      setResolvedTheme(actual);
    },
    [applyTheme]
  );

  const cycleTheme = useCallback(() => {
    const next: ThemePreference =
      theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light';
    setTheme(next);
  }, [theme, setTheme]);

  // Auth state (token kept in React memory, never localStorage)
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [sessionUser, setSessionUser] = useState<AuthSessionUser | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const syncWithServer = useCallback(async (user: User | null) => {
    if (!user) {
      setSessionUser(null);
      setIdToken(null);
      setLoading(false);
      return;
    }

    try {
      const token = await user.getIdToken();
      setIdToken(token);
      const res = await fetch('/api/auth/session', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated && data.user) {
          setSessionUser(data.user);
        } else {
          setSessionUser(null);
        }
      }
    } catch (err) {
      console.error('Session sync error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      syncWithServer(user);
    });
    return () => unsub();
  }, [syncWithServer]);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleAuthProvider);
    await syncWithServer(cred.user);
  }, [syncWithServer]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setFirebaseUser(null);
    setSessionUser(null);
    setIdToken(null);
  }, []);

  const refreshSession = useCallback(async () => {
    await syncWithServer(auth.currentUser);
  }, [syncWithServer]);

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, cycleTheme }}>
      <AuthContext.Provider
        value={{
          firebaseUser,
          sessionUser,
          idToken,
          loading,
          signInWithGoogle,
          logout,
          refreshSession,
        }}
      >
        <ToastContext.Provider value={{ toast }}>
          {children}
          <div
            aria-live="polite"
            className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
          >
            {toasts.map((item) => (
              <div
                key={item.id}
                role="status"
                className="pointer-events-auto flex items-start gap-3 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-4 py-3 text-sm shadow-lg"
              >
                {item.type === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                )}
                <p className="flex-1 text-[#0F172A] dark:text-[#F1F5F9]">
                  {item.message}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setToasts((prev) => prev.filter((t) => t.id !== item.id))
                  }
                  aria-label="Dismiss notification"
                  className="text-[#475569] dark:text-[#9CA3AF] hover:text-[#0F172A] dark:hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </ToastContext.Provider>
      </AuthContext.Provider>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function useAuth() {
  return useContext(AuthContext);
}

export function useToast() {
  return useContext(ToastContext);
}
