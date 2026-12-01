import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, Mail } from 'lucide-react';
import { PublicShell } from '@/components/public-shell';
import { ContactForm } from '@/components/contact-form';
import {
  SocialPlatformIcon,
  getSocialBrandBadgeClass,
} from '@/components/social-icon';
import { getActiveSocialAccounts, getSiteIdentity } from '@/src/db/queries.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Send a message for business proposals, software collaborations, app support, or general inquiries.',
};

const DEFAULT_WHATSAPP_URL =
  'https://api.whatsapp.com/send?text=Hi%20Swapnil%2C%20I%20would%20like%20to%20connect%20with%20you.';
const DEFAULT_FACEBOOK_URL = 'https://www.facebook.com/share/1bptGB8Vdn/';
const DEFAULT_INSTAGRAM_URL =
  'https://www.instagram.com/swapnilbiswas48?jplx=NnJ2NHV2cmgzeHJx';

export default async function ContactPage() {
  const [{ profile }, allSocials] = await Promise.all([
    getSiteIdentity(),
    getActiveSocialAccounts(false),
  ]);

  const facebookAcc = allSocials.find((s) =>
    s.platform.toLowerCase().includes('facebook')
  );
  const instagramAcc = allSocials.find((s) =>
    s.platform.toLowerCase().includes('instagram')
  );

  const whatsappUrl = profile.whatsappUrl?.trim() || DEFAULT_WHATSAPP_URL;
  const facebookUrl = facebookAcc?.profileUrl || DEFAULT_FACEBOOK_URL;
  const instagramUrl = instagramAcc?.profileUrl || DEFAULT_INSTAGRAM_URL;

  const otherFeatured = allSocials.filter(
    (s) =>
      s.featured &&
      !s.platform.toLowerCase().includes('facebook') &&
      !s.platform.toLowerCase().includes('instagram')
  );

  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                Get in Touch
              </h1>
              <p className="mt-3 text-base leading-relaxed text-[#475569] dark:text-[#9CA3AF]">
                Have a business proposal, collaboration idea, bug report, or feedback on an application? Send a message directly to my inbox.
              </p>
            </div>

            <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-5">
              <div>
                <p className="text-xs font-medium text-[#475569] dark:text-[#9CA3AF]">
                  Direct Email
                </p>
                <a
                  href={`mailto:${profile.contactEmail}`}
                  className="mt-1.5 inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#0284C7] dark:hover:text-[#7DD3FC]"
                >
                  <Mail className="h-4 w-4 text-[#0284C7] dark:text-[#7DD3FC]" />
                  {profile.contactEmail}
                </a>
              </div>

              <div className="pt-4 border-t border-[#C7DCF2] dark:border-[#343944] space-y-3">
                <p className="text-xs font-medium text-[#475569] dark:text-[#9CA3AF]">
                  Direct Messaging &amp; Social Profiles
                </p>

                <div className="space-y-2.5">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between gap-3 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF]/60 dark:bg-[#181A1F]/70 p-3 transition-all hover:border-[#25D366]"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg shrink-0 ${getSocialBrandBadgeClass(
                          'whatsapp'
                        )}`}
                      >
                        <SocialPlatformIcon platform="whatsapp" className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          WhatsApp
                        </p>
                        <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                          Chat directly on WhatsApp
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-[#475569] dark:text-[#9CA3AF] group-hover:text-[#25D366]" />
                  </a>

                  <a
                    href={facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between gap-3 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF]/60 dark:bg-[#181A1F]/70 p-3 transition-all hover:border-[#1877F2]"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg shrink-0 ${getSocialBrandBadgeClass(
                          'facebook'
                        )}`}
                      >
                        <SocialPlatformIcon platform="facebook" className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          Facebook
                        </p>
                        <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                          {facebookAcc?.username || 'Swapnil Biswas'}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-[#475569] dark:text-[#9CA3AF] group-hover:text-[#1877F2]" />
                  </a>

                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between gap-3 rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF]/60 dark:bg-[#181A1F]/70 p-3 transition-all hover:border-[#DD2A7B]"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg shrink-0 ${getSocialBrandBadgeClass(
                          'instagram'
                        )}`}
                      >
                        <SocialPlatformIcon platform="instagram" className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          Instagram
                        </p>
                        <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                          {instagramAcc?.username || '@swapnilbiswas48'}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-[#475569] dark:text-[#9CA3AF] group-hover:text-[#DD2A7B]" />
                  </a>
                </div>
              </div>

              <div className="pt-4 border-t border-[#C7DCF2] dark:border-[#343944]">
                <p className="text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-3">
                  Other Platforms
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {otherFeatured.map((soc) => (
                    <a
                      key={soc.id}
                      href={soc.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-[#C7DCF2] dark:border-[#343944] px-3 py-1.5 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#38BDF8]"
                    >
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded ${getSocialBrandBadgeClass(
                          soc.platform
                        )}`}
                      >
                        <SocialPlatformIcon platform={soc.platform} className="h-3 w-3" />
                      </span>
                      {soc.platform}
                    </a>
                  ))}
                </div>
                <Link
                  href="/socials"
                  className="mt-3 inline-block text-xs font-semibold text-[#0284C7] dark:text-[#7DD3FC] hover:underline"
                >
                  View all social accounts
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <ContactForm />
          </div>
        </div>
      </div>
    </PublicShell>
  );
}
