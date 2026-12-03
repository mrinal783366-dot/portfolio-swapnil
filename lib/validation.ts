import { z } from 'zod';

export function sanitizeSafeUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function slugify(input: string): string {
  const slug = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || `item-${Date.now().toString(36)}`;
}

const safeOptionalUrlSchema = z
  .string()
  .max(500)
  .optional()
  .default('')
  .refine((val) => val === '' || sanitizeSafeUrl(val) !== null, {
    message: 'URL must start with /, http://, or https://',
  });

const safeRequiredUrlSchema = z
  .string()
  .min(1, 'URL is required')
  .max(500)
  .refine((val) => sanitizeSafeUrl(val) !== null && sanitizeSafeUrl(val) !== '', {
    message: 'Enter a valid http://, https://, or relative URL',
  });

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Enter a valid email address').max(200),
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(200),
  category: z.enum([
    'General Inquiry',
    'Business Proposal',
    'Collaboration',
    'App Support',
    'Bug Report',
    'Feedback',
    'Other',
  ]),
  message: z
    .string()
    .trim()
    .min(10, 'Message must be at least 10 characters')
    .max(4000),
  website: z.string().max(100).optional().default(''), // honeypot
});

export const newsletterSubscribeSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(200),
  name: z.string().trim().max(120).optional().default(''),
  website: z.string().max(100).optional().default(''), // honeypot
});

export const reviewCreateSchema = z.object({
  appId: z.number().int().positive(),
  authorName: z.string().trim().min(2, 'Please add your name').max(160),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(''),
  content: z
    .string()
    .trim()
    .min(8, 'Review must be at least 8 characters')
    .max(2000),
});

export const reviewUpdateSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(''),
  content: z
    .string()
    .trim()
    .min(8, 'Review must be at least 8 characters')
    .max(2000),
});

export const reviewReportSchema = z.object({
  reason: z.string().trim().min(5, 'Please explain the reason').max(500),
});

export const appInputSchema = z.object({
  name: z.string().trim().min(2, 'App name must be at least 2 characters').max(120),
  slug: z.string().trim().min(2).max(120),
  shortDescription: z.string().trim().min(3, 'Short description is required').max(500),
  fullDescription: z.string().trim().max(6000).optional().default(''),
  categoryId: z.number().int().positive().nullable().optional(),
  logoUrl: safeOptionalUrlSchema,
  coverImageUrl: safeOptionalUrlSchema,
  version: z.string().trim().min(1).max(40).default('1.0.0'),
  releaseDate: z.string().trim().max(40).optional().default(''),
  updatedReleaseDate: z.string().trim().max(40).optional().default(''),
  status: z.enum([
    'Released',
    'In Development',
    'Beta',
    'Coming Soon',
    'Discontinued',
  ]),
  featured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  isProjectOnly: z.boolean().default(false),
  platforms: z.array(z.string().trim().min(1).max(40)).default([]),
  purposeUseCases: z.string().max(1500).optional().default(''),
  technicalSpecs: z.string().max(1500).optional().default(''),
  minimumRequirements: z.string().max(1000).optional().default(''),
  upcomingFeatures: z.string().max(1500).optional().default(''),
  privacyPolicyUrl: safeOptionalUrlSchema,
  termsUrl: safeOptionalUrlSchema,
  sortOrder: z.number().int().min(0).max(9999).default(0),
  features: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        description: z.string().trim().min(1).max(600),
        icon: z.string().trim().max(40).optional().default('Layers'),
      })
    )
    .optional()
    .default([]),
  downloads: z
    .array(
      z.object({
        platform: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1).max(80),
        downloadUrl: z
          .string()
          .trim()
          .max(1024)
          .refine((val) => val === '' || sanitizeSafeUrl(val) !== null, {
            message: 'Enter a valid http://, https://, or relative URL',
          })
          .optional()
          .default(''),
        fileId: z.string().trim().max(128).optional().default(''),
        fileName: z.string().trim().max(255).optional().default(''),
        fileSize: z.number().int().min(0).optional().default(0),
        version: z.string().trim().max(32).optional().default(''),
        isActive: z.boolean().optional().default(true),
      })
    )
    .optional()
    .default([]),
  media: z
    .array(
      z.object({
        mediaType: z.enum(['screenshot', 'video']),
        mediaUrl: safeRequiredUrlSchema,
        altText: z.string().trim().max(500).optional().default(''),
      })
    )
    .optional()
    .default([]),
  changelogs: z
    .array(
      z.object({
        version: z.string().trim().min(1).max(40),
        title: z.string().trim().min(1).max(160),
        description: z.string().trim().min(1).max(2000),
        releaseDate: z.string().trim().min(1).max(40),
      })
    )
    .optional()
    .default([]),
});

export const socialAccountSchema = z.object({
  platform: z.string().trim().min(1).max(60),
  title: z.string().trim().min(2).max(120),
  username: z.string().trim().min(1).max(120),
  profileUrl: safeRequiredUrlSchema,
  imageUrl: safeOptionalUrlSchema,
  description: z.string().trim().max(400).optional().default(''),
  followerCount: z.string().trim().max(40).optional().default(''),
  featured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});

export const blogPostSchema = z.object({
  title: z.string().trim().min(3).max(200),
  slug: z.string().trim().min(2).max(160),
  excerpt: z.string().trim().min(3).max(1000),
  content: z.string().trim().min(5).max(11000),
  coverImageUrl: safeOptionalUrlSchema,
  authorName: z.string().trim().min(2).max(100).default('Swapnil Biswas'),
  categoryId: z.number().int().positive().nullable().optional(),
  contentType: z.string().trim().min(2).max(80).default('Development Updates'),
  tags: z.array(z.string().trim().min(1).max(64)).default([]),
  status: z.enum(['draft', 'published']),
  seoTitle: z.string().trim().max(160).optional().default(''),
  seoDescription: z.string().trim().max(320).optional().default(''),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  displayName: z.string().trim().min(2).max(120),
  avatarUrl: safeOptionalUrlSchema,
  professionalTitle: z.string().trim().min(2).max(160),
  shortIntro: z.string().trim().min(10).max(600),
  bio: z.string().trim().min(20).max(8000),
  location: z.string().trim().max(160).optional().default(''),
  contactEmail: z.string().trim().email().max(200),
  whatsappUrl: safeOptionalUrlSchema,
  interests: z.array(z.string().trim().min(1).max(160)).default([]),
  futureGoals: z.string().trim().max(1000).optional().default(''),
});

export const skillSchema = z.object({
  name: z.string().trim().min(1).max(80),
  category: z.string().trim().min(1).max(80),
  proficiency: z.string().trim().max(40).optional().default(''),
  icon: z.string().trim().max(40).optional().default('Code2'),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});

export const experienceSchema = z.object({
  title: z.string().trim().min(2).max(160),
  organization: z.string().trim().min(2).max(160),
  description: z.string().trim().min(5).max(2000),
  startDate: z.string().trim().min(2).max(40),
  endDate: z.string().trim().max(40).optional().default(''),
  isCurrent: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(9999).default(0),
});

export const analyticsEventSchema = z.object({
  eventName: z.enum([
    'page_view',
    'app_view',
    'download_click',
    'social_click',
    'contact_submit',
    'newsletter_subscribe',
    'review_submit',
  ]),
  pagePath: z.string().trim().max(300),
  appId: z.number().int().positive().nullable().optional(),
  socialId: z.number().int().positive().nullable().optional(),
  referrer: z.string().trim().max(300).optional().default(''),
  deviceCategory: z.enum(['mobile', 'tablet', 'desktop']).optional().default('desktop'),
});

export const noticeSchema = z.object({
  title: z.string().trim().min(2, 'Notice title is required').max(160),
  message: z.string().trim().min(3, 'Notice message is required').max(1500),
  type: z.enum(['notice', 'update', 'alert']).default('notice'),
  linkUrl: safeOptionalUrlSchema,
  linkLabel: z.string().trim().max(60).optional().default(''),
  isActive: z.boolean().default(true),
});

export const appUpdateSchema = z.object({
  version: z.string().trim().min(1, 'Version is required').max(40),
  title: z.string().trim().min(2, 'Update title is required').max(160),
  description: z.string().trim().min(3, 'Update description is required').max(2000),
  releaseDate: z.string().trim().min(4).max(40),
  publishBlogPost: z.boolean().optional().default(false),
});
