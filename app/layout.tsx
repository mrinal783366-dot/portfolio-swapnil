import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/providers';

// Fonts are self-hosted in /public/fonts and declared in globals.css so the
// build never depends on an outbound request to fonts.googleapis.com.

const siteTitle = 'Swapnil Biswas — Developer Portfolio & App Studio';
const siteDescription =
  'Personal developer portfolio, software applications, Maya Studio & Neel Studio projects, engineering essays, and social hub by Swapnil Biswas.';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || 'http://localhost:3000'),
  title: {
    default: siteTitle,
    template: '%s — Swapnil Biswas',
  },
  description: siteDescription,
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    type: 'website',
    siteName: 'Swapnil Biswas',
  },
  twitter: {
    card: 'summary_large_image',
    title: siteTitle,
    description: siteDescription,
  },
};

const themeInitScript = `
(function(){
  try {
    var stored = localStorage.getItem('portfolio_theme') || 'system';
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = stored === 'dark' || (stored === 'system' && prefersDark);
    if (isDark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className="min-h-screen antialiased bg-[#EEF6FF] text-[#0F172A] dark:bg-[#181A1F] dark:text-[#F1F5F9]"
        suppressHydrationWarning
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
