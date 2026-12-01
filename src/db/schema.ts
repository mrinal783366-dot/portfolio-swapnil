import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// 1. Users (Firebase Auth synchronized records)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').default(''),
  avatarUrl: text('avatar_url').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2. Developer Profile (Editable personal identity & bio)
export const profiles = pgTable('profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  isPrimary: boolean('is_primary').default(true).notNull(),
  fullName: text('full_name').notNull(),
  displayName: text('display_name').notNull(),
  avatarUrl: text('avatar_url').default('').notNull(),
  professionalTitle: text('professional_title').notNull(),
  shortIntro: text('short_intro').notNull(),
  bio: text('bio').notNull(),
  location: text('location').default(''),
  contactEmail: text('contact_email').default('').notNull(),
  whatsappUrl: text('whatsapp_url').default(''),
  interests: jsonb('interests').$type<string[]>().default([]).notNull(),
  futureGoals: text('future_goals').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 3. User Roles (Server-enforced RBAC)
export const userRoles = pgTable(
  'user_roles',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    role: text('role').default('user').notNull(), // 'admin' | 'user'
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('user_roles_user_id_idx').on(table.userId)]
);

// 4. App Categories
export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description').default(''),
  sortOrder: integer('sort_order').default(0).notNull(),
});

// 5. Applications & Software Projects
export const apps = pgTable(
  'apps',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    shortDescription: text('short_description').notNull(),
    fullDescription: text('full_description').notNull(),
    categoryId: integer('category_id').references(() => categories.id, {
      onDelete: 'set null',
    }),
    logoUrl: text('logo_url').default(''),
    coverImageUrl: text('cover_image_url').default(''),
    version: text('version').default('1.0.0').notNull(),
    releaseDate: text('release_date').default(''),
    updatedReleaseDate: text('updated_release_date').default(''),
    status: text('status').default('Released').notNull(), // Released | In Development | Beta | Coming Soon | Discontinued
    featured: boolean('featured').default(false).notNull(),
    isPublished: boolean('is_published').default(true).notNull(),
    isProjectOnly: boolean('is_project_only').default(false).notNull(),
    platforms: jsonb('platforms').$type<string[]>().default([]).notNull(),
    purposeUseCases: text('purpose_use_cases').default(''),
    technicalSpecs: text('technical_specs').default(''),
    minimumRequirements: text('minimum_requirements').default(''),
    upcomingFeatures: text('upcoming_features').default(''),
    privacyPolicyUrl: text('privacy_policy_url').default('/privacy'),
    termsUrl: text('terms_url').default('/terms'),
    sortOrder: integer('sort_order').default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('apps_slug_idx').on(table.slug),
    index('apps_category_idx').on(table.categoryId),
    index('apps_featured_idx').on(table.featured),
  ]
);

// 6. App Features
export const appFeatures = pgTable('app_features', {
  id: serial('id').primaryKey(),
  appId: integer('app_id')
    .references(() => apps.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  icon: text('icon').default('Layers'),
  sortOrder: integer('sort_order').default(0).notNull(),
});

// 7. App Media (Screenshots & Preview Videos)
export const appMedia = pgTable('app_media', {
  id: serial('id').primaryKey(),
  appId: integer('app_id')
    .references(() => apps.id, { onDelete: 'cascade' })
    .notNull(),
  mediaType: text('media_type').default('screenshot').notNull(), // screenshot | video
  mediaUrl: text('media_url').notNull(),
  altText: text('alt_text').default(''),
  sortOrder: integer('sort_order').default(0).notNull(),
});

// 8. App Download Destinations
export const appDownloads = pgTable('app_downloads', {
  id: serial('id').primaryKey(),
  appId: integer('app_id')
    .references(() => apps.id, { onDelete: 'cascade' })
    .notNull(),
  platform: text('platform').notNull(), // Android APK | Google Play | App Store | Windows | macOS | Web App | GitHub | Other
  label: text('label').notNull(),
  downloadUrl: text('download_url').notNull(),
  version: text('version').default(''),
  isActive: boolean('is_active').default(true).notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 9. App Changelogs
export const appChangelogs = pgTable('app_changelogs', {
  id: serial('id').primaryKey(),
  appId: integer('app_id')
    .references(() => apps.id, { onDelete: 'cascade' })
    .notNull(),
  version: text('version').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  releaseDate: text('release_date').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 10. Social Accounts (Supports multiple accounts per platform)
export const socialAccounts = pgTable('social_accounts', {
  id: serial('id').primaryKey(),
  platform: text('platform').notNull(), // YouTube | TikTok | Instagram | Facebook | GitHub | LinkedIn | X | Threads | Telegram | Discord | Website | Custom
  title: text('title').notNull(),
  username: text('username').notNull(),
  profileUrl: text('profile_url').notNull(),
  imageUrl: text('image_url').default(''),
  description: text('description').default(''),
  followerCount: text('follower_count').default(''),
  featured: boolean('featured').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 11. Reviews (Unique 1 review per user per app)
export const reviews = pgTable(
  'reviews',
  {
    id: serial('id').primaryKey(),
    appId: integer('app_id')
      .references(() => apps.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    authorName: text('author_name').notNull(),
    authorAvatarUrl: text('author_avatar_url').default(''),
    rating: integer('rating').notNull(),
    title: text('title').default(''),
    content: text('content').notNull(),
    status: text('status').default('approved').notNull(), // approved | pending | rejected | hidden
    helpfulCount: integer('helpful_count').default(0).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('reviews_app_user_unique_idx').on(table.appId, table.userId),
    index('reviews_app_status_idx').on(table.appId, table.status),
  ]
);

// 12. Review Helpful Votes (Unique 1 vote per user per review)
export const reviewVotes = pgTable(
  'review_votes',
  {
    id: serial('id').primaryKey(),
    reviewId: integer('review_id')
      .references(() => reviews.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('review_votes_review_user_idx').on(table.reviewId, table.userId)]
);

// 13. Review Reports
export const reviewReports = pgTable('review_reports', {
  id: serial('id').primaryKey(),
  reviewId: integer('review_id')
    .references(() => reviews.id, { onDelete: 'cascade' })
    .notNull(),
  reporterUserId: integer('reporter_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  reason: text('reason').notNull(),
  status: text('status').default('open').notNull(), // open | resolved | dismissed
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 14. Contact Messages
export const contactMessages = pgTable(
  'contact_messages',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    subject: text('subject').notNull(),
    category: text('category').notNull(), // General Inquiry | Business Proposal | Collaboration | App Support | Bug Report | Feedback | Other
    message: text('message').notNull(),
    status: text('status').default('new').notNull(), // new | in_progress | resolved | archived
    isRead: boolean('is_read').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('contact_messages_created_idx').on(table.createdAt)]
);

// 15. Blog Categories
export const blogCategories = pgTable('blog_categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description').default(''),
});

// 16. Blog Posts & Development Updates
export const blogPosts = pgTable(
  'blog_posts',
  {
    id: serial('id').primaryKey(),
    title: text('title').notNull(),
    slug: text('slug').notNull().unique(),
    excerpt: text('excerpt').notNull(),
    content: text('content').notNull(),
    coverImageUrl: text('cover_image_url').default(''),
    authorName: text('author_name').default('Swapnil Biswas').notNull(),
    categoryId: integer('category_id').references(() => blogCategories.id, {
      onDelete: 'set null',
    }),
    contentType: text('content_type').default('Development Updates').notNull(),
    tags: jsonb('tags').$type<string[]>().default([]).notNull(),
    status: text('status').default('published').notNull(), // draft | published
    publishedAt: timestamp('published_at'),
    seoTitle: text('seo_title').default(''),
    seoDescription: text('seo_description').default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('blog_posts_slug_idx').on(table.slug),
    index('blog_posts_status_idx').on(table.status),
  ]
);

// 17. Technical Skills
export const skills = pgTable('skills', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  proficiency: text('proficiency').default(''),
  icon: text('icon').default('Code2'),
  sortOrder: integer('sort_order').default(0).notNull(),
});

// 18. Career & Experience Timeline
export const experiences = pgTable('experiences', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  organization: text('organization').notNull(),
  description: text('description').notNull(),
  startDate: text('start_date').notNull(),
  endDate: text('end_date').default(''),
  isCurrent: boolean('is_current').default(false).notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
});

// 19. Newsletter Subscribers
export const newsletterSubscribers = pgTable(
  'newsletter_subscribers',
  {
    id: serial('id').primaryKey(),
    email: text('email').notNull().unique(),
    name: text('name').default(''),
    status: text('status').default('active').notNull(), // active | unsubscribed
    confirmationTokenHash: text('confirmation_token_hash').notNull(),
    subscribedAt: timestamp('subscribed_at').defaultNow().notNull(),
    confirmedAt: timestamp('confirmed_at'),
    unsubscribedAt: timestamp('unsubscribed_at'),
  },
  (table) => [index('newsletter_email_idx').on(table.email)]
);

// 20. Privacy-Conscious Analytics Events
export const analyticsEvents = pgTable(
  'analytics_events',
  {
    id: serial('id').primaryKey(),
    eventName: text('event_name').notNull(), // page_view | app_view | download_click | social_click | contact_submit | newsletter_subscribe | review_submit
    pagePath: text('page_path').default('').notNull(),
    appId: integer('app_id').references(() => apps.id, { onDelete: 'set null' }),
    socialId: integer('social_id').references(() => socialAccounts.id, {
      onDelete: 'set null',
    }),
    sessionIdentifier: text('session_identifier').default(''),
    referrer: text('referrer').default(''),
    deviceCategory: text('device_category').default('desktop'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('analytics_event_name_idx').on(table.eventName),
    index('analytics_created_at_idx').on(table.createdAt),
  ]
);

// 21. Website Settings (Key-value CMS config)
export const websiteSettings = pgTable('website_settings', {
  id: serial('id').primaryKey(),
  settingKey: text('setting_key').notNull().unique(),
  settingValue: text('setting_value').default('').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 22. Admin Audit Logs
export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUid: text('actor_uid').notNull(),
  actorEmail: text('actor_email').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').default(''),
  details: text('details').default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many, one }) => ({
  role: one(userRoles, { fields: [users.id], references: [userRoles.userId] }),
  reviews: many(reviews),
}));

export const appsRelations = relations(apps, ({ one, many }) => ({
  category: one(categories, {
    fields: [apps.categoryId],
    references: [categories.id],
  }),
  features: many(appFeatures),
  media: many(appMedia),
  downloads: many(appDownloads),
  changelogs: many(appChangelogs),
  reviews: many(reviews),
}));

export const appFeaturesRelations = relations(appFeatures, ({ one }) => ({
  app: one(apps, { fields: [appFeatures.appId], references: [apps.id] }),
}));

export const appMediaRelations = relations(appMedia, ({ one }) => ({
  app: one(apps, { fields: [appMedia.appId], references: [apps.id] }),
}));

export const appDownloadsRelations = relations(appDownloads, ({ one }) => ({
  app: one(apps, { fields: [appDownloads.appId], references: [apps.id] }),
}));

export const appChangelogsRelations = relations(appChangelogs, ({ one }) => ({
  app: one(apps, { fields: [appChangelogs.appId], references: [apps.id] }),
}));

export const reviewsRelations = relations(reviews, ({ one, many }) => ({
  app: one(apps, { fields: [reviews.appId], references: [apps.id] }),
  user: one(users, { fields: [reviews.userId], references: [users.id] }),
  votes: many(reviewVotes),
  reports: many(reviewReports),
}));

export const blogPostsRelations = relations(blogPosts, ({ one }) => ({
  category: one(blogCategories, {
    fields: [blogPosts.categoryId],
    references: [blogCategories.id],
  }),
}));
