'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AppWindow,
  Bell,
  ExternalLink,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RefreshCw,
  Share2,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { AdminShell } from '@/components/admin-shell';
import { AdminImageField } from '@/components/admin-image-field';
import { useAuth, useToast } from '@/components/providers';
import { uploadFileToStorage } from '@/lib/upload-client';

type TabKey = 'apps' | 'updates' | 'notices' | 'socials' | 'site';

interface AdminAppRow {
  id: number;
  name: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  categoryId: number | null;
  logoUrl: string;
  coverImageUrl: string;
  version: string;
  releaseDate: string;
  updatedReleaseDate: string;
  status: string;
  featured: boolean;
  isPublished: boolean;
  isProjectOnly: boolean;
  platforms: string[];
  upcomingFeatures: string;
  downloads: Array<{
    id: number;
    platform: string;
    label: string;
    downloadUrl: string;
    version: string;
  }>;
  changelogs: Array<{
    id: number;
    version: string;
    title: string;
    description: string;
    releaseDate: string;
  }>;
}

interface CategoryRow {
  id: number;
  name: string;
  slug: string;
}

interface NoticeItem {
  id: string;
  title: string;
  message: string;
  type: 'notice' | 'update' | 'alert';
  linkUrl?: string;
  linkLabel?: string;
  isActive: boolean;
  createdAt: string;
}

interface SocialRow {
  id: number;
  platform: string;
  title: string;
  username: string;
  profileUrl: string;
  imageUrl: string;
  description: string;
  followerCount: string;
  featured: boolean;
  isActive: boolean;
  sortOrder: number;
}

const PLATFORM_OPTIONS = ['Android', 'Web App', 'Windows', 'macOS', 'iOS', 'Linux'];
const SOCIAL_PLATFORMS = [
  'Facebook',
  'Instagram',
  'YouTube',
  'TikTok',
  'GitHub',
  'X',
  'LinkedIn',
  'Telegram',
  'Discord',
  'Website',
];

const STATUS_BADGE: Record<string, string> = {
  Released: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  Beta: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  'In Development': 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  'Coming Soon': 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
  Discontinued: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
};

export default function AdminOverviewPage() {
  const { idToken, sessionUser } = useAuth();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<TabKey>('apps');
  const [loading, setLoading] = useState(true);

  const [apps, setApps] = useState<AdminAppRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [bannerText, setBannerText] = useState('');
  const [socials, setSocials] = useState<SocialRow[]>([]);

  // Site & Profile quick edit state
  const [siteName, setSiteName] = useState('');
  const [heroTitle, setHeroTitle] = useState('');
  const [footerTagline, setFooterTagline] = useState('');
  const [profileFullName, setProfileFullName] = useState('');
  const [profileTitle, setProfileTitle] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileLocation, setProfileLocation] = useState('');
  const [profileAvatar, setProfileAvatar] = useState('');
  const [profileShortIntro, setProfileShortIntro] = useState('');
  const [profileBio, setProfileBio] = useState('');
  const [savingSite, setSavingSite] = useState(false);

  // Apps tab state
  const [showAppForm, setShowAppForm] = useState(false);
  const [appFilter, setAppFilter] = useState<'all' | 'live' | 'dev' | 'upcoming'>('all');
  const [appName, setAppName] = useState('');
  const [appStatus, setAppStatus] = useState<string>('Released');
  const [appCategoryId, setAppCategoryId] = useState<number | ''>('');
  const [appVersion, setAppVersion] = useState('1.0.0');
  const [appImage, setAppImage] = useState('');
  const [appLogo, setAppLogo] = useState('');
  const [appShortDesc, setAppShortDesc] = useState('');
  const [appFullDesc, setAppFullDesc] = useState('');
  const [appUpcomingNotes, setAppUpcomingNotes] = useState('');
  const [appPlatforms, setAppPlatforms] = useState<string[]>(['Android']);
  const [appDownloadLabel, setAppDownloadLabel] = useState('Download App');
  const [appDownloadUrl, setAppDownloadUrl] = useState('');
  const [appDownloadFileId, setAppDownloadFileId] = useState('');
  const [appDownloadFileName, setAppDownloadFileName] = useState('');
  const [appDownloadFileSize, setAppDownloadFileSize] = useState(0);
  const [appFeatured, setAppFeatured] = useState(true);
  const [appPublished, setAppPublished] = useState(true);
  const [uploadingBinary, setUploadingBinary] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [savingApp, setSavingApp] = useState(false);

  // App Updates tab state
  const [updateAppId, setUpdateAppId] = useState<number | ''>('');
  const [updateVersion, setUpdateVersion] = useState('');
  const [updateTitle, setUpdateTitle] = useState('');
  const [updateDescription, setUpdateDescription] = useState('');
  const [updateDate, setUpdateDate] = useState(new Date().toISOString().slice(0, 10));
  const [updatePublishBlog, setUpdatePublishBlog] = useState(true);
  const [savingUpdate, setSavingUpdate] = useState(false);

  // Notices tab state
  const [savingBanner, setSavingBanner] = useState(false);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeMessage, setNoticeMessage] = useState('');
  const [noticeType, setNoticeType] = useState<'notice' | 'update' | 'alert'>('notice');
  const [noticeLinkUrl, setNoticeLinkUrl] = useState('');
  const [noticeLinkLabel, setNoticeLinkLabel] = useState('');
  const [savingNotice, setSavingNotice] = useState(false);

  // Socials tab state
  const [editingSocialId, setEditingSocialId] = useState<number | null>(null);
  const [socPlatform, setSocPlatform] = useState('Facebook');
  const [socTitle, setSocTitle] = useState('');
  const [socUsername, setSocUsername] = useState('');
  const [socUrl, setSocUrl] = useState('');
  const [socImage, setSocImage] = useState('');
  const [socDesc, setSocDesc] = useState('');
  const [socFollowers, setSocFollowers] = useState('');
  const [socActive, setSocActive] = useState(true);
  const [socFeatured, setSocFeatured] = useState(true);
  const [savingSocial, setSavingSocial] = useState(false);

  const loadAllData = useCallback(async (showSpinner = false) => {
    if (!idToken) return;
    if (showSpinner) setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${idToken}` };
      const [appsRes, noticesRes, socialsRes, profileRes] = await Promise.all([
        fetch('/api/admin/apps', { headers, cache: 'no-store' }),
        fetch('/api/admin/notices', { headers, cache: 'no-store' }),
        fetch('/api/admin/socials', { headers, cache: 'no-store' }),
        fetch('/api/admin/profile', { headers, cache: 'no-store' }),
      ]);

      if (appsRes.ok) {
        const d = await appsRes.json();
        const loadedApps = (d.apps ?? []) as AdminAppRow[];
        setApps(loadedApps);
        setCategories(d.categories ?? []);
        if (loadedApps.length > 0) {
          setUpdateAppId((prev) => prev || loadedApps[0].id);
          setUpdateVersion((prev) => prev || loadedApps[0].version);
        }
      }
      if (noticesRes.ok) {
        const d = await noticesRes.json();
        setNotices(d.notices ?? []);
        setBannerText(d.announcementBanner ?? '');
      }
      if (socialsRes.ok) {
        const d = await socialsRes.json();
        setSocials(d.socials ?? []);
      }
      if (profileRes.ok) {
        const d = await profileRes.json();
        const s = d.settings ?? {};
        const p = d.profile ?? {};
        setSiteName(s.site_name ?? '');
        setHeroTitle(s.hero_title ?? '');
        setFooterTagline(s.footer_tagline ?? '');
        setProfileFullName(p.fullName ?? '');
        setProfileTitle(p.professionalTitle ?? '');
        setProfileEmail(p.contactEmail ?? '');
        setProfileLocation(p.location ?? '');
        setProfileAvatar(p.avatarUrl ?? '');
        setProfileShortIntro(p.shortIntro ?? '');
        setProfileBio(p.bio ?? '');
      }
    } finally {
      setLoading(false);
    }
  }, [idToken]);

  useEffect(() => {
    if (!idToken || sessionUser?.role !== 'admin') return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadAllData(false);
    });
    return () => {
      active = false;
    };
  }, [idToken, sessionUser?.role, loadAllData]);

  const stats = useMemo(() => {
    const published = apps.filter(
      (a) => a.isPublished && (a.status === 'Released' || a.status === 'Beta')
    ).length;
    const pipeline = apps.filter(
      (a) => a.status === 'In Development' || a.status === 'Coming Soon'
    ).length;
    const activeNotices = notices.filter((n) => n.isActive).length;
    const activeSocials = socials.filter((s) => s.isActive).length;
    return { published, pipeline, activeNotices, activeSocials };
  }, [apps, notices, socials]);

  const filteredApps = useMemo(() => {
    if (appFilter === 'all') return apps;
    if (appFilter === 'live') {
      return apps.filter((a) => a.status === 'Released' || a.status === 'Beta');
    }
    if (appFilter === 'dev') {
      return apps.filter((a) => a.status === 'In Development');
    }
    return apps.filter((a) => a.status === 'Coming Soon');
  }, [apps, appFilter]);

  const togglePlatform = (plat: string) => {
    setAppPlatforms((prev) =>
      prev.includes(plat) ? prev.filter((p) => p !== plat) : [...prev, plat]
    );
  };

  const handleBinaryUpload = async (file: File) => {
    setUploadingBinary(true);
    setUploadProgress(0);
    try {
      const uploaded = await uploadFileToStorage(file, {
        idToken,
        onProgress: (pct) => setUploadProgress(pct),
      });
      setAppDownloadUrl(uploaded.downloadUrl);
      setAppDownloadFileId(uploaded.fileId);
      setAppDownloadFileName(uploaded.fileName);
      setAppDownloadFileSize(uploaded.fileSize);
      if (!appDownloadLabel || appDownloadLabel === 'Download App') {
        const ext = (uploaded.fileName.split('.').pop() || 'App').toUpperCase();
        setAppDownloadLabel(`Download ${ext}`);
      }
      toast('App file uploaded.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'File upload failed.', 'error');
    } finally {
      setUploadingBinary(false);
      setUploadProgress(0);
    }
  };

  const handleCreateApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) return;
    setSavingApp(true);
    try {
      const downloads = appDownloadUrl.trim()
        ? [
            {
              platform: appPlatforms[0] || 'Download',
              label: appDownloadLabel.trim() || 'Download',
              downloadUrl: appDownloadUrl.trim(),
              fileId: appDownloadFileId,
              fileName: appDownloadFileName,
              fileSize: appDownloadFileSize,
              version: appVersion.trim() || '1.0.0',
              isActive: true,
            },
          ]
        : [];

      const res = await fetch('/api/admin/apps', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          name: appName.trim(),
          shortDescription: appShortDesc.trim(),
          fullDescription: appFullDesc.trim() || appShortDesc.trim(),
          categoryId: appCategoryId === '' ? null : Number(appCategoryId),
          coverImageUrl: appImage.trim(),
          logoUrl: appLogo.trim(),
          version: appVersion.trim() || '1.0.0',
          releaseDate: new Date().toISOString().slice(0, 10),
          status: appStatus,
          featured: appFeatured,
          isPublished: appPublished,
          isProjectOnly: false,
          platforms: appPlatforms.length > 0 ? appPlatforms : ['Cross-platform'],
          upcomingFeatures: appUpcomingNotes.trim(),
          downloads,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not add app.', 'error');
        return;
      }

      toast(`"${data.app?.name ?? appName}" saved!`);
      setAppName('');
      setAppShortDesc('');
      setAppFullDesc('');
      setAppUpcomingNotes('');
      setAppImage('');
      setAppLogo('');
      setAppDownloadUrl('');
      setAppDownloadFileId('');
      setAppDownloadFileName('');
      setAppDownloadFileSize(0);
      setAppDownloadLabel('Download App');
      setShowAppForm(false);
      await loadAllData();
    } finally {
      setSavingApp(false);
    }
  };

  const quickPatchApp = async (
    appId: number,
    patch: { isPublished?: boolean; featured?: boolean; status?: string }
  ) => {
    if (!idToken) return;
    const res = await fetch(`/api/admin/apps/${appId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ _quickPatch: true, ...patch }),
    });
    if (res.ok) {
      setApps((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, ...patch } : a))
      );
      toast('App updated.');
    } else {
      toast('Failed to update app.', 'error');
    }
  };

  const deleteApp = async (app: AdminAppRow) => {
    if (!idToken) return;
    if (!window.confirm(`Delete "${app.name}" permanently?`)) return;
    const res = await fetch(`/api/admin/apps/${app.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      setApps((prev) => prev.filter((a) => a.id !== app.id));
      toast(`Deleted "${app.name}".`);
    } else {
      toast('Failed to delete app.', 'error');
    }
  };

  const handlePublishAppUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken || !updateAppId) return;
    setSavingUpdate(true);
    try {
      const res = await fetch(`/api/admin/apps/${updateAppId}/updates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          version: updateVersion.trim(),
          title: updateTitle.trim(),
          description: updateDescription.trim(),
          releaseDate: updateDate,
          publishBlogPost: updatePublishBlog,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Failed to publish update.', 'error');
        return;
      }
      toast('App update published!');
      setUpdateTitle('');
      setUpdateDescription('');
      await loadAllData();
    } finally {
      setSavingUpdate(false);
    }
  };

  const handleDeleteChangelog = async (appId: number, changelogId: number) => {
    if (!idToken) return;
    if (!window.confirm('Delete this update note?')) return;
    const res = await fetch(
      `/api/admin/apps/${appId}/updates?changelogId=${changelogId}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${idToken}` },
      }
    );
    if (res.ok) {
      toast('Update note removed.');
      await loadAllData();
    }
  };

  const handleSaveBanner = async (value: string) => {
    if (!idToken) return;
    setSavingBanner(true);
    try {
      const res = await fetch('/api/admin/notices', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ announcementBanner: value }),
      });
      if (res.ok) {
        setBannerText(value);
        toast(value ? 'Top banner updated.' : 'Top banner cleared.');
      } else {
        toast('Failed to update banner.', 'error');
      }
    } finally {
      setSavingBanner(false);
    }
  };

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) return;
    setSavingNotice(true);
    try {
      const res = await fetch('/api/admin/notices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          title: noticeTitle.trim(),
          message: noticeMessage.trim(),
          type: noticeType,
          linkUrl: noticeLinkUrl.trim(),
          linkLabel: noticeLinkLabel.trim(),
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Failed to post notice.', 'error');
        return;
      }
      setNotices(data.notices ?? []);
      setNoticeTitle('');
      setNoticeMessage('');
      setNoticeLinkUrl('');
      setNoticeLinkLabel('');
      toast('Notice published!');
    } finally {
      setSavingNotice(false);
    }
  };

  const toggleNotice = async (notice: NoticeItem) => {
    if (!idToken) return;
    const res = await fetch('/api/admin/notices', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ id: notice.id, isActive: !notice.isActive }),
    });
    if (res.ok) {
      const data = await res.json();
      setNotices(data.notices ?? []);
      toast(notice.isActive ? 'Notice hidden.' : 'Notice activated.');
    }
  };

  const deleteNotice = async (id: string) => {
    if (!idToken) return;
    if (!window.confirm('Delete this notice?')) return;
    const res = await fetch(`/api/admin/notices?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      setNotices(data.notices ?? []);
      toast('Notice deleted.');
    }
  };

  const resetSocialForm = () => {
    setEditingSocialId(null);
    setSocPlatform('Facebook');
    setSocTitle('');
    setSocUsername('');
    setSocUrl('');
    setSocImage('');
    setSocDesc('');
    setSocFollowers('');
    setSocActive(true);
    setSocFeatured(true);
  };

  const handleSaveSocial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) return;
    setSavingSocial(true);
    try {
      const url = editingSocialId
        ? `/api/admin/socials/${editingSocialId}`
        : '/api/admin/socials';
      const res = await fetch(url, {
        method: editingSocialId ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          platform: socPlatform.trim(),
          title: socTitle.trim(),
          username: socUsername.trim(),
          profileUrl: socUrl.trim(),
          imageUrl: socImage.trim(),
          description: socDesc.trim(),
          followerCount: socFollowers.trim(),
          isActive: socActive,
          featured: socFeatured,
          sortOrder: socials.length + 1,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Failed to save social account.', 'error');
        return;
      }
      toast(editingSocialId ? 'Social account updated!' : 'Social account added!');
      resetSocialForm();
      await loadAllData();
    } finally {
      setSavingSocial(false);
    }
  };

  const toggleSocialActive = async (soc: SocialRow) => {
    if (!idToken) return;
    const res = await fetch(`/api/admin/socials/${soc.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ _quickPatch: true, isActive: !soc.isActive }),
    });
    if (res.ok) {
      setSocials((prev) =>
        prev.map((s) => (s.id === soc.id ? { ...s, isActive: !s.isActive } : s))
      );
      toast('Social status updated.');
    }
  };

  const deleteSocial = async (soc: SocialRow) => {
    if (!idToken) return;
    if (!window.confirm(`Remove "${soc.title}"?`)) return;
    const res = await fetch(`/api/admin/socials/${soc.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      setSocials((prev) => prev.filter((s) => s.id !== soc.id));
      toast('Social account deleted.');
    }
  };

  const handleSaveSiteAndProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) return;
    setSavingSite(true);
    try {
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      };
      const [settingsRes, profileRes] = await Promise.all([
        fetch('/api/admin/profile', {
          method: 'PATCH',
          headers,
          body: JSON.stringify({
            section: 'settings',
            data: {
              site_name: siteName,
              hero_title: heroTitle,
              footer_tagline: footerTagline,
            },
          }),
        }),
        fetch('/api/admin/profile', {
          method: 'PATCH',
          headers,
          body: JSON.stringify({
            section: 'profile',
            data: {
              fullName: profileFullName,
              displayName: siteName || profileFullName,
              avatarUrl: profileAvatar,
              professionalTitle: profileTitle,
              shortIntro: profileShortIntro,
              bio: profileBio,
              location: profileLocation,
              contactEmail: profileEmail,
            },
          }),
        }),
      ]);

      if (settingsRes.ok && profileRes.ok) {
        toast('Site & Profile updated!');
      } else {
        toast('Failed to save some fields.', 'error');
      }
    } finally {
      setSavingSite(false);
    }
  };

  const selectedUpdateApp = apps.find((a) => a.id === updateAppId);

  return (
    <AdminShell title="Control Center">
      <div className="space-y-6">
        {/* Top Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => {
              setActiveTab('apps');
              setAppFilter('live');
            }}
            className="text-left rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-4 hover:border-[#38BDF8] transition-colors cursor-pointer"
          >
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">Published Apps</p>
            <p className="mt-1 text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              {stats.published}
            </p>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('apps');
              setAppFilter('dev');
            }}
            className="text-left rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-4 hover:border-[#38BDF8] transition-colors cursor-pointer"
          >
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
              Upcoming / In Dev
            </p>
            <p className="mt-1 text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              {stats.pipeline}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('notices')}
            className="text-left rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-4 hover:border-[#38BDF8] transition-colors cursor-pointer"
          >
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">Active Notices</p>
            <p className="mt-1 text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              {stats.activeNotices}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('socials')}
            className="text-left rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-4 hover:border-[#38BDF8] transition-colors cursor-pointer"
          >
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">Active Socials</p>
            <p className="mt-1 text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              {stats.activeSocials}
            </p>
          </button>
        </div>

        {/* Simple Tab Bar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#C7DCF2] dark:border-[#343944] pb-3">
          {(
            [
              { key: 'apps', label: 'Apps & Releases', icon: AppWindow },
              { key: 'updates', label: 'App Updates', icon: RefreshCw },
              { key: 'notices', label: 'Notices', icon: Bell },
              { key: 'socials', label: 'Social Accounts', icon: Share2 },
              { key: 'site', label: 'Site & Profile', icon: Sparkles },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'btn-3d-blue'
                    : 'bg-white dark:bg-[#22252B] border border-[#C7DCF2] dark:border-[#343944] text-[#475569] dark:text-[#9CA3AF] hover:border-[#38BDF8]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="h-48 rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] animate-pulse" />
        ) : null}

        {/* TAB 1: APPS & RELEASES */}
        {!loading && activeTab === 'apps' ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', label: `All (${apps.length})` },
                  { id: 'live', label: 'Published / Released' },
                  { id: 'dev', label: 'Under Development' },
                  { id: 'upcoming', label: 'Upcoming' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setAppFilter(f.id as typeof appFilter)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      appFilter === f.id
                        ? 'bg-[#0F172A] text-white dark:bg-[#F1F5F9] dark:text-[#181A1F]'
                        : 'bg-white dark:bg-[#22252B] border border-[#C7DCF2] dark:border-[#343944] text-[#475569] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowAppForm((prev) => !prev)}
                className="btn-3d-blue inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                {showAppForm ? 'Close Form' : 'Upload / Add New App'}
              </button>
            </div>

            {showAppForm ? (
              <form
                onSubmit={handleCreateApp}
                className="rounded-2xl border border-[#7DD3FC] dark:border-[#38BDF8]/40 bg-white dark:bg-[#22252B] p-6 space-y-5"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    Upload &amp; Publish New Application
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="quick-app-name"
                      className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                    >
                      App Name *
                    </label>
                    <input
                      id="quick-app-name"
                      required
                      value={appName}
                      onChange={(e) => setAppName(e.target.value)}
                      placeholder="e.g. Swapnil Player"
                      className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quick-app-status"
                      className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                    >
                      Release Stage *
                    </label>
                    <select
                      id="quick-app-status"
                      value={appStatus}
                      onChange={(e) => setAppStatus(e.target.value)}
                      className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                    >
                      <option value="Released">Released (Live App)</option>
                      <option value="In Development">Under Development</option>
                      <option value="Coming Soon">Upcoming App</option>
                      <option value="Beta">Beta / Early Access</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="quick-app-version"
                      className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                    >
                      Version
                    </label>
                    <input
                      id="quick-app-version"
                      value={appVersion}
                      onChange={(e) => setAppVersion(e.target.value)}
                      placeholder="1.0.0"
                      className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <AdminImageField
                    id="quick-app-logo"
                    label="App Icon (logo)"
                    variant="icon"
                    value={appLogo}
                    onChange={setAppLogo}
                    hint="Square 1:1 (4:4). Shown as the app icon everywhere. Auto-cropped to 512×512 WebP."
                  />
                  <AdminImageField
                    id="quick-app-cover"
                    label="Cover Image (banner)"
                    variant="cover"
                    value={appImage}
                    onChange={setAppImage}
                    hint="Wide 16:9 banner for the app card and app page header. Never used as the icon. Auto-cropped to 1600×900 WebP."
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="quick-app-cat"
                      className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                    >
                      Category
                    </label>
                    <select
                      id="quick-app-cat"
                      value={appCategoryId}
                      onChange={(e) =>
                        setAppCategoryId(
                          e.target.value ? Number(e.target.value) : ''
                        )
                      }
                      className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                    >
                      <option value="">General</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <span className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                      Platforms
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {PLATFORM_OPTIONS.map((plat) => {
                        const selected = appPlatforms.includes(plat);
                        return (
                          <button
                            key={plat}
                            type="button"
                            onClick={() => togglePlatform(plat)}
                            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium border cursor-pointer ${
                              selected
                                ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#0284C7] dark:text-[#7DD3FC]'
                                : 'border-[#C7DCF2] dark:border-[#343944] text-[#475569] dark:text-[#9CA3AF]'
                            }`}
                          >
                            {plat}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="quick-app-short"
                    className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                  >
                    Short Description *
                  </label>
                  <input
                    id="quick-app-short"
                    required
                    value={appShortDesc}
                    onChange={(e) => setAppShortDesc(e.target.value)}
                    placeholder="One-line summary shown on app cards"
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="quick-app-full"
                    className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                  >
                    Full Description (optional — uses short description if blank)
                  </label>
                  <textarea
                    id="quick-app-full"
                    rows={3}
                    value={appFullDesc}
                    onChange={(e) => setAppFullDesc(e.target.value)}
                    placeholder="Describe features, how to use it, and what makes it special..."
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                  />
                </div>

                {(appStatus === 'Coming Soon' || appStatus === 'In Development') ? (
                  <div>
                    <label
                      htmlFor="quick-app-upcoming"
                      className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                    >
                      Upcoming Roadmap / Progress Notes
                    </label>
                    <input
                      id="quick-app-upcoming"
                      value={appUpcomingNotes}
                      onChange={(e) => setAppUpcomingNotes(e.target.value)}
                      placeholder="e.g. Launching next month with offline sync..."
                      className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                    />
                  </div>
                ) : null}

                {/* Download File or URL */}
                <div className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF]/60 dark:bg-[#181A1F]/60 p-4 space-y-3">
                  <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    Download Link or App File (optional · up to 50 MB)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                    <input
                      value={appDownloadLabel}
                      onChange={(e) => setAppDownloadLabel(e.target.value)}
                      placeholder="Button label (e.g. Download APK)"
                      className="sm:col-span-4 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-3 py-2 text-xs"
                    />
                    <input
                      value={appDownloadUrl}
                      onChange={(e) => setAppDownloadUrl(e.target.value)}
                      placeholder="https://... or upload file ->"
                      className="sm:col-span-5 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-3 py-2 text-xs"
                    />
                    <label className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-3 py-2 text-xs font-medium hover:border-[#38BDF8] cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      <span>
                        {uploadingBinary
                          ? uploadProgress > 0
                            ? `Uploading ${uploadProgress}%`
                            : 'Uploading...'
                          : 'Upload APK/Zip'}
                      </span>
                      <input
                        type="file"
                        disabled={uploadingBinary}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleBinaryUpload(file);
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <div className="flex flex-wrap gap-6">
                    <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={appPublished}
                        onChange={(e) => setAppPublished(e.target.checked)}
                      />
                      Publish on site immediately
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={appFeatured}
                        onChange={(e) => setAppFeatured(e.target.checked)}
                      />
                      Highlight on Homepage
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={savingApp}
                    className="btn-3d-blue rounded-xl px-6 py-2.5 text-sm font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    {savingApp ? 'Saving...' : 'Save & Publish App'}
                  </button>
                </div>
              </form>
            ) : null}

            {/* Apps List */}
            <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] overflow-hidden">
              {filteredApps.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    No applications found here yet.
                  </p>
                  <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                    Click &ldquo;Upload / Add New App&rdquo; above to publish an app, upcoming release, or under-development build.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#C7DCF2] dark:divide-[#343944]">
                  {filteredApps.map((app) => (
                    <div
                      key={app.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#EEF6FF]/50 dark:hover:bg-[#2B2F37]/50"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="h-14 w-14 aspect-square rounded-xl border border-[#C7DCF2] dark:border-[#343944] overflow-hidden bg-[#E0EEFC] dark:bg-[#181A1F] shrink-0 flex items-center justify-center">
                          {app.logoUrl ? (
                            <img
                              src={app.logoUrl}
                              alt={`${app.name} icon`}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <AppWindow className="h-6 w-6 text-[#0284C7]" />
                          )}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                              {app.name}
                            </p>
                            <span className="text-xs font-mono text-[#475569] dark:text-[#9CA3AF]">
                              v{app.version}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                STATUS_BADGE[app.status] ?? STATUS_BADGE.Released
                              }`}
                            >
                              {app.status}
                            </span>
                          </div>
                          <p className="text-xs text-[#475569] dark:text-[#9CA3AF] line-clamp-1">
                            {app.shortDescription}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          aria-label={`Change status for ${app.name}`}
                          value={app.status}
                          onChange={(e) =>
                            quickPatchApp(app.id, { status: e.target.value })
                          }
                          className="rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-2.5 py-1.5 text-xs"
                        >
                          <option value="Released">Released</option>
                          <option value="In Development">Under Development</option>
                          <option value="Coming Soon">Upcoming</option>
                          <option value="Beta">Beta</option>
                          <option value="Discontinued">Discontinued</option>
                        </select>

                        <button
                          type="button"
                          onClick={() =>
                            quickPatchApp(app.id, { isPublished: !app.isPublished })
                          }
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                            app.isPublished
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-[#E0EEFC] dark:bg-[#343944] text-[#475569]'
                          }`}
                        >
                          {app.isPublished ? (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              Live
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              Hidden
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setUpdateAppId(app.id);
                            setUpdateVersion(app.version);
                            setActiveTab('updates');
                          }}
                          className="rounded-lg border border-[#C7DCF2] dark:border-[#343944] px-2.5 py-1.5 text-xs font-medium hover:border-[#38BDF8] cursor-pointer"
                        >
                          + Update
                        </button>

                        <Link
                          href={`/admin/apps/${app.id}`}
                          aria-label={`Edit ${app.name}`}
                          className="p-2 text-[#475569] hover:text-[#0284C7] dark:hover:text-[#7DD3FC]"
                        >
                          <Pencil className="h-4 w-4" />
                        </Link>
                        <Link
                          href={`/apps/${app.slug}`}
                          aria-label={`View ${app.name}`}
                          className="p-2 text-[#475569] hover:text-[#0F172A] dark:hover:text-white"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => deleteApp(app)}
                          aria-label={`Delete ${app.name}`}
                          className="p-2 text-[#475569] hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}

        {/* TAB 2: APP UPDATES */}
        {!loading && activeTab === 'updates' ? (
          <div className="space-y-6">
            {apps.length === 0 ? (
              <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-8 text-center space-y-3">
                <p className="text-sm font-semibold">Add an app first to post updates.</p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('apps');
                    setShowAppForm(true);
                  }}
                  className="btn-3d-blue rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Add First App
                </button>
              </div>
            ) : (
              <>
                <form
                  onSubmit={handlePublishAppUpdate}
                  className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4"
                >
                  <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    Post App Update / Changelog
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label
                        htmlFor="upd-app"
                        className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                      >
                        Select App *
                      </label>
                      <select
                        id="upd-app"
                        value={updateAppId}
                        onChange={(e) => {
                          const id = Number(e.target.value);
                          setUpdateAppId(id);
                          const match = apps.find((a) => a.id === id);
                          if (match) setUpdateVersion(match.version);
                        }}
                        className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                      >
                        {apps.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name} (v{a.version})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="upd-ver"
                        className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                      >
                        New Version *
                      </label>
                      <input
                        id="upd-ver"
                        required
                        value={updateVersion}
                        onChange={(e) => setUpdateVersion(e.target.value)}
                        placeholder="e.g. 1.2.0"
                        className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="upd-date"
                        className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                      >
                        Release Date *
                      </label>
                      <input
                        id="upd-date"
                        type="date"
                        required
                        value={updateDate}
                        onChange={(e) => setUpdateDate(e.target.value)}
                        className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="upd-title"
                      className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                    >
                      Update Title *
                    </label>
                    <input
                      id="upd-title"
                      required
                      value={updateTitle}
                      onChange={(e) => setUpdateTitle(e.target.value)}
                      placeholder="e.g. Faster performance & new UI polish"
                      className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="upd-desc"
                      className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                    >
                      What&apos;s New *
                    </label>
                    <textarea
                      id="upd-desc"
                      required
                      rows={3}
                      value={updateDescription}
                      onChange={(e) => setUpdateDescription(e.target.value)}
                      placeholder="List improvements, bug fixes, or new features..."
                      className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        checked={updatePublishBlog}
                        onChange={(e) => setUpdatePublishBlog(e.target.checked)}
                      />
                      Also publish this update in Blog &amp; Updates
                    </label>
                    <button
                      type="submit"
                      disabled={savingUpdate}
                      className="btn-3d-blue rounded-xl px-6 py-2.5 text-sm font-semibold disabled:opacity-60 cursor-pointer"
                    >
                      {savingUpdate ? 'Publishing...' : 'Publish App Update'}
                    </button>
                  </div>
                </form>

                {selectedUpdateApp ? (
                  <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4">
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      Update History for {selectedUpdateApp.name}
                    </h3>
                    {selectedUpdateApp.changelogs.length === 0 ? (
                      <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                        No updates posted for this app yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#C7DCF2] dark:divide-[#343944]">
                        {selectedUpdateApp.changelogs.map((log) => (
                          <div
                            key={log.id}
                            className="py-3 flex items-start justify-between gap-4"
                          >
                            <div className="space-y-1">
                              <p className="text-xs font-mono text-[#0284C7] dark:text-[#7DD3FC]">
                                v{log.version} · {log.releaseDate}
                              </p>
                              <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                                {log.title}
                              </p>
                              <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                                {log.description}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteChangelog(selectedUpdateApp.id, log.id)
                              }
                              aria-label="Delete update note"
                              className="p-1.5 text-[#475569] hover:text-rose-500 cursor-pointer shrink-0"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}
              </>
            )}
          </div>
        ) : null}

        {/* TAB 3: NOTICES */}
        {!loading && activeTab === 'notices' ? (
          <div className="space-y-6">
            {/* Top Header Banner */}
            <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-3">
              <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Top Site Notice Bar
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                Shows as a single-line notice banner at the very top of every page (leave blank to hide).
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={bannerText}
                  onChange={(e) => setBannerText(e.target.value)}
                  placeholder="e.g. New Android App v2.0 releasing this Friday!"
                  className="flex-1 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                />
                <button
                  type="button"
                  disabled={savingBanner}
                  onClick={() => handleSaveBanner(bannerText)}
                  className="btn-3d-blue rounded-xl px-5 py-2 text-xs font-semibold cursor-pointer"
                >
                  Save Banner
                </button>
                {bannerText ? (
                  <button
                    type="button"
                    disabled={savingBanner}
                    onClick={() => handleSaveBanner('')}
                    className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] px-4 py-2 text-xs font-medium cursor-pointer"
                  >
                    Clear
                  </button>
                ) : null}
              </div>
            </div>

            {/* Add Notice Card */}
            <form
              onSubmit={handleCreateNotice}
              className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4"
            >
              <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Add Notice to Homepage Notice Board
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="notice-title"
                    className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                  >
                    Notice Title *
                  </label>
                  <input
                    id="notice-title"
                    required
                    value={noticeTitle}
                    onChange={(e) => setNoticeTitle(e.target.value)}
                    placeholder="e.g. Server maintenance / New app announcement"
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="notice-type"
                    className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                  >
                    Badge Type
                  </label>
                  <select
                    id="notice-type"
                    value={noticeType}
                    onChange={(e) =>
                      setNoticeType(e.target.value as 'notice' | 'update' | 'alert')
                    }
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                  >
                    <option value="notice">Notice</option>
                    <option value="update">Update</option>
                    <option value="alert">Important</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="notice-msg"
                  className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                >
                  Notice Message *
                </label>
                <textarea
                  id="notice-msg"
                  required
                  rows={3}
                  value={noticeMessage}
                  onChange={(e) => setNoticeMessage(e.target.value)}
                  placeholder="Write your notice here..."
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="notice-link"
                    className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                  >
                    Optional Link URL
                  </label>
                  <input
                    id="notice-link"
                    value={noticeLinkUrl}
                    onChange={(e) => setNoticeLinkUrl(e.target.value)}
                    placeholder="/apps or https://..."
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="notice-link-label"
                    className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                  >
                    Link Button Text (optional)
                  </label>
                  <input
                    id="notice-link-label"
                    value={noticeLinkLabel}
                    onChange={(e) => setNoticeLinkLabel(e.target.value)}
                    placeholder="e.g. Check it out"
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingNotice}
                className="btn-3d-blue rounded-xl px-6 py-2.5 text-sm font-semibold disabled:opacity-60 cursor-pointer"
              >
                {savingNotice ? 'Posting...' : 'Publish Notice'}
              </button>
            </form>

            {/* Existing Notices */}
            <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] overflow-hidden">
              {notices.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#475569] dark:text-[#9CA3AF]">
                  No notices posted yet.
                </div>
              ) : (
                <div className="divide-y divide-[#C7DCF2] dark:divide-[#343944]">
                  {notices.map((n) => (
                    <div
                      key={n.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                            {n.title}
                          </span>
                          <span className="text-[11px] uppercase font-mono text-[#0284C7] dark:text-[#7DD3FC]">
                            {n.type}
                          </span>
                        </div>
                        <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                          {n.message}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleNotice(n)}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                            n.isActive
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-[#E0EEFC] dark:bg-[#343944] text-[#475569]'
                          }`}
                        >
                          {n.isActive ? 'Visible' : 'Hidden'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteNotice(n.id)}
                          aria-label={`Delete notice ${n.title}`}
                          className="p-1.5 text-[#475569] hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}

        {/* TAB 4: SOCIAL ACCOUNTS */}
        {!loading && activeTab === 'socials' ? (
          <div className="space-y-6">
            <form
              onSubmit={handleSaveSocial}
              className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {editingSocialId ? 'Edit Social Account' : 'Add Social Account'}
                </h2>
                {editingSocialId ? (
                  <button
                    type="button"
                    onClick={resetSocialForm}
                    className="text-xs text-[#0284C7] hover:underline cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                ) : null}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="soc-platform"
                    className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                  >
                    Platform *
                  </label>
                  <select
                    id="soc-platform"
                    value={socPlatform}
                    onChange={(e) => setSocPlatform(e.target.value)}
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                  >
                    {SOCIAL_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="soc-title"
                    className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                  >
                    Display Title *
                  </label>
                  <input
                    id="soc-title"
                    required
                    value={socTitle}
                    onChange={(e) => setSocTitle(e.target.value)}
                    placeholder="e.g. Swapnil on YouTube"
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="soc-user"
                    className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                  >
                    Username / Handle *
                  </label>
                  <input
                    id="soc-user"
                    required
                    value={socUsername}
                    onChange={(e) => setSocUsername(e.target.value)}
                    placeholder="@username"
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="soc-url"
                    className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                  >
                    Profile Link (URL) *
                  </label>
                  <input
                    id="soc-url"
                    required
                    value={socUrl}
                    onChange={(e) => setSocUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                  />
                </div>
                <AdminImageField
                  id="soc-img-simple"
                  label="Profile Picture (optional)"
                  variant="avatar"
                  value={socImage}
                  onChange={setSocImage}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="soc-desc"
                    className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                  >
                    Short Description (optional)
                  </label>
                  <input
                    id="soc-desc"
                    value={socDesc}
                    onChange={(e) => setSocDesc(e.target.value)}
                    placeholder="What you share on this channel..."
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="soc-followers"
                    className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                  >
                    Followers / Label (optional)
                  </label>
                  <input
                    id="soc-followers"
                    value={socFollowers}
                    onChange={(e) => setSocFollowers(e.target.value)}
                    placeholder="e.g. 10K followers"
                    className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-6">
                  <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={socActive}
                      onChange={(e) => setSocActive(e.target.checked)}
                    />
                    Active on public site
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={socFeatured}
                      onChange={(e) => setSocFeatured(e.target.checked)}
                    />
                    Featured
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={savingSocial}
                  className="btn-3d-blue rounded-xl px-6 py-2.5 text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {savingSocial
                    ? 'Saving...'
                    : editingSocialId
                      ? 'Update Social Account'
                      : 'Add Social Account'}
                </button>
              </div>
            </form>

            <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] overflow-hidden">
              {socials.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#475569] dark:text-[#9CA3AF]">
                  No social accounts added yet.
                </div>
              ) : (
                <div className="divide-y divide-[#C7DCF2] dark:divide-[#343944]">
                  {socials.map((soc) => (
                    <div
                      key={soc.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-xs font-semibold text-[#0284C7] dark:text-[#7DD3FC]">
                          {soc.platform}
                        </p>
                        <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          {soc.title}{' '}
                          <span className="font-mono text-xs font-normal text-[#475569] dark:text-[#9CA3AF]">
                            ({soc.username})
                          </span>
                        </p>
                        <p className="text-xs text-[#475569] dark:text-[#9CA3AF] truncate">
                          {soc.profileUrl}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleSocialActive(soc)}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                            soc.isActive
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-[#E0EEFC] dark:bg-[#343944] text-[#475569]'
                          }`}
                        >
                          {soc.isActive ? 'Active' : 'Hidden'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSocialId(soc.id);
                            setSocPlatform(soc.platform);
                            setSocTitle(soc.title);
                            setSocUsername(soc.username);
                            setSocUrl(soc.profileUrl);
                            setSocImage(soc.imageUrl ?? '');
                            setSocDesc(soc.description ?? '');
                            setSocFollowers(soc.followerCount ?? '');
                            setSocActive(soc.isActive);
                            setSocFeatured(soc.featured);
                          }}
                          aria-label={`Edit ${soc.title}`}
                          className="p-1.5 text-[#475569] hover:text-[#0284C7] cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSocial(soc)}
                          aria-label={`Delete ${soc.title}`}
                          className="p-1.5 text-[#475569] hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}

        {/* TAB 5: SITE & PROFILE */}
        {!loading && activeTab === 'site' ? (
          <form
            onSubmit={handleSaveSiteAndProfile}
            className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-5"
          >
            <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Quick Site &amp; Developer Identity
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="site-name-q"
                  className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                >
                  Site Name
                </label>
                <input
                  id="site-name-q"
                  required
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="hero-title-q"
                  className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                >
                  Homepage Headline
                </label>
                <input
                  id="hero-title-q"
                  required
                  value={heroTitle}
                  onChange={(e) => setHeroTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="prof-name-q"
                  className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                >
                  Your Full Name
                </label>
                <input
                  id="prof-name-q"
                  required
                  value={profileFullName}
                  onChange={(e) => setProfileFullName(e.target.value)}
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="prof-title-q"
                  className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                >
                  Role / Title
                </label>
                <input
                  id="prof-title-q"
                  required
                  value={profileTitle}
                  onChange={(e) => setProfileTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="prof-email-q"
                  className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                >
                  Contact Email
                </label>
                <input
                  id="prof-email-q"
                  type="email"
                  required
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="prof-loc-q"
                  className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
                >
                  Location
                </label>
                <input
                  id="prof-loc-q"
                  value={profileLocation}
                  onChange={(e) => setProfileLocation(e.target.value)}
                  className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <AdminImageField
              id="prof-avatar-q"
              label="Your Portrait / Photo"
              variant="avatar"
              value={profileAvatar}
              onChange={setProfileAvatar}
            />

            <div>
              <label
                htmlFor="prof-bio-q"
                className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
              >
                About Me Bio
              </label>
              <textarea
                id="prof-bio-q"
                rows={4}
                required
                value={profileBio}
                onChange={(e) => setProfileBio(e.target.value)}
                className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="footer-tag-q"
                className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1"
              >
                Footer Tagline
              </label>
              <input
                id="footer-tag-q"
                value={footerTagline}
                onChange={(e) => setFooterTagline(e.target.value)}
                className="w-full rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <button
                type="submit"
                disabled={savingSite}
                className="btn-3d-blue rounded-xl px-6 py-2.5 text-sm font-semibold disabled:opacity-60 cursor-pointer"
              >
                {savingSite ? 'Saving...' : 'Save Site & Profile'}
              </button>
              <div className="flex flex-wrap gap-3 text-xs">
                <Link href="/admin/messages" className="text-[#0284C7] hover:underline">
                  Inbox Messages
                </Link>
                <Link href="/admin/reviews" className="text-[#0284C7] hover:underline">
                  Reviews
                </Link>
                <Link href="/admin/settings" className="text-[#0284C7] hover:underline">
                  Categories &amp; SEO
                </Link>
              </div>
            </div>
          </form>
        ) : null}
      </div>
    </AdminShell>
  );
}
