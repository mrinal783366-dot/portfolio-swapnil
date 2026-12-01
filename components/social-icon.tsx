import React from 'react';
import { Code2, Compass, Globe, Linkedin, Share2 } from 'lucide-react';
import {
  SiDiscord,
  SiFacebook,
  SiGithub,
  SiInstagram,
  SiTelegram,
  SiThreads,
  SiTiktok,
  SiWhatsapp,
  SiX,
  SiYoutube,
} from 'react-icons/si';

export function SocialPlatformIcon({
  platform,
  className = 'h-5 w-5',
}: {
  platform: string;
  className?: string;
}) {
  const key = platform.toLowerCase();
  if (key.includes('whatsapp')) return <SiWhatsapp className={className} />;
  if (key.includes('youtube')) return <SiYoutube className={className} />;
  if (key.includes('tiktok')) return <SiTiktok className={className} />;
  if (key.includes('instagram')) return <SiInstagram className={className} />;
  if (key.includes('facebook')) return <SiFacebook className={className} />;
  if (key.includes('github')) return <SiGithub className={className} />;
  if (key.includes('linkedin')) return <Linkedin className={className} />;
  if (key === 'x' || key.includes('twitter')) return <SiX className={className} />;
  if (key.includes('threads')) return <SiThreads className={className} />;
  if (key.includes('telegram')) return <SiTelegram className={className} />;
  if (key.includes('discord')) return <SiDiscord className={className} />;
  if (key.includes('web')) return <Globe className={className} />;
  if (key.includes('dev')) return <Code2 className={className} />;
  if (key.includes('compass')) return <Compass className={className} />;
  return <Share2 className={className} />;
}

export function getSocialBrandBadgeClass(platform: string): string {
  const key = platform.toLowerCase();
  if (key.includes('whatsapp')) {
    return 'bg-[#25D366] text-white shadow-[0_3px_10px_-2px_rgba(37,211,102,0.45)]';
  }
  if (key.includes('youtube')) {
    return 'bg-[#FF0000] text-white shadow-[0_3px_10px_-2px_rgba(255,0,0,0.45)]';
  }
  if (key.includes('tiktok')) {
    return 'bg-[#111318] text-white ring-1 ring-[#25F4EE]/55 shadow-[0_3px_10px_-2px_rgba(254,44,85,0.35)]';
  }
  if (key.includes('instagram')) {
    return 'bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white shadow-[0_3px_10px_-2px_rgba(221,42,123,0.42)]';
  }
  if (key.includes('github')) {
    return 'bg-[#181717] dark:bg-[#2F3542] text-white ring-1 ring-white/15';
  }
  if (key === 'x' || key.includes('twitter')) {
    return 'bg-[#0F172A] dark:bg-[#1E222A] text-white ring-1 ring-white/20';
  }
  if (key.includes('linkedin')) {
    return 'bg-[#0A66C2] text-white shadow-[0_3px_10px_-2px_rgba(10,102,194,0.4)]';
  }
  if (key.includes('facebook')) {
    return 'bg-[#1877F2] text-white';
  }
  if (key.includes('discord')) {
    return 'bg-[#5865F2] text-white';
  }
  if (key.includes('telegram')) {
    return 'bg-[#26A5E4] text-white';
  }
  return 'bg-[#E0EEFC] dark:bg-[#2B2F37] text-[#0284C7] dark:text-[#7DD3FC]';
}
