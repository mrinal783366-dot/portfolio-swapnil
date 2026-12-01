'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

interface AnalyticsTrackerProps {
  appId?: number;
}

export function AnalyticsTracker({ appId }: AnalyticsTrackerProps) {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return;
    const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const deviceCategory =
      width < 640 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop';

    fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventName: appId ? 'app_view' : 'page_view',
        pagePath: pathname,
        appId: appId ?? null,
        referrer: typeof document !== 'undefined' ? document.referrer : '',
        deviceCategory,
      }),
    }).catch(() => {});
  }, [pathname, appId]);

  return null;
}

export async function trackActionEvent(params: {
  eventName: 'download_click' | 'social_click';
  pagePath: string;
  appId?: number;
  socialId?: number;
}) {
  try {
    const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const deviceCategory =
      width < 640 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop';
    await fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventName: params.eventName,
        pagePath: params.pagePath,
        appId: params.appId ?? null,
        socialId: params.socialId ?? null,
        deviceCategory,
      }),
      keepalive: true,
    });
  } catch {
    // Non-blocking analytics
  }
}
