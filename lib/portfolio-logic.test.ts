import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateAnalytics,
  calculateRatingSummary,
  filterAndSortApps,
  isAdminEmailAllowed,
} from './portfolio-logic';
import { sanitizeSafeUrl, slugify, contactSchema } from './validation';

test('calculateRatingSummary handles empty and populated reviews accurately', () => {
  const empty = calculateRatingSummary([]);
  assert.equal(empty.averageRating, 0);
  assert.equal(empty.totalReviews, 0);
  assert.equal(empty.distribution[0].percentage, 0);

  const populated = calculateRatingSummary([
    { rating: 5 },
    { rating: 5 },
    { rating: 4 },
    { rating: 2 },
  ]);
  assert.equal(populated.totalReviews, 4);
  assert.equal(populated.averageRating, 4);
  assert.equal(populated.distribution[0].stars, 5);
  assert.equal(populated.distribution[0].count, 2);
  assert.equal(populated.distribution[0].percentage, 50);
  assert.equal(populated.distribution[1].count, 1);
  assert.equal(populated.distribution[3].count, 1);
});

test('filterAndSortApps filters by query, category, platform and sorts deterministically', () => {
  const sample = [
    {
      id: 1,
      name: 'Pulse Workspace',
      shortDescription: 'AI coding environment',
      categorySlug: 'ai-applications',
      platforms: ['macOS', 'Windows', 'Web'],
      featured: true,
      sortOrder: 1,
      createdAt: '2026-01-10T00:00:00Z',
      reviewCount: 4,
      averageRating: 4.5,
    },
    {
      id: 2,
      name: 'Cadence Audio',
      shortDescription: 'Spatial music player',
      categorySlug: 'music-entertainment',
      platforms: ['macOS', 'Android'],
      featured: false,
      sortOrder: 2,
      createdAt: '2026-06-15T00:00:00Z',
      reviewCount: 12,
      averageRating: 4.9,
    },
  ];

  const byQuery = filterAndSortApps(sample, { query: 'music' });
  assert.equal(byQuery.length, 1);
  assert.equal(byQuery[0].id, 2);

  const byPlatform = filterAndSortApps(sample, { platform: 'android' });
  assert.equal(byPlatform.length, 1);
  assert.equal(byPlatform[0].id, 2);

  const byPopular = filterAndSortApps(sample, { sort: 'popular' });
  assert.equal(byPopular[0].id, 2);

  const byFeatured = filterAndSortApps(sample, { sort: 'featured' });
  assert.equal(byFeatured[0].id, 1);
});

test('aggregateAnalytics builds daily series, unique sessions, and device percentages', () => {
  const now = new Date('2026-12-01T12:00:00Z');
  const events = [
    {
      eventName: 'page_view',
      pagePath: '/',
      sessionIdentifier: 's1',
      deviceCategory: 'desktop',
      createdAt: '2026-12-01T10:00:00Z',
    },
    {
      eventName: 'app_view',
      pagePath: '/apps/pulse',
      sessionIdentifier: 's1',
      deviceCategory: 'desktop',
      createdAt: '2026-12-01T10:05:00Z',
    },
    {
      eventName: 'download_click',
      pagePath: '/apps/pulse',
      sessionIdentifier: 's2',
      deviceCategory: 'mobile',
      createdAt: '2026-11-30T10:05:00Z',
    },
    {
      eventName: 'social_click',
      pagePath: '/socials',
      sessionIdentifier: 's2',
      deviceCategory: 'mobile',
      createdAt: '2026-11-30T11:00:00Z',
    },
  ];

  const summary = aggregateAnalytics(events, 7, now);
  assert.equal(summary.totalPageViews, 2);
  assert.equal(summary.uniqueVisitors, 2);
  assert.equal(summary.downloadClicks, 1);
  assert.equal(summary.socialClicks, 1);
  assert.equal(summary.dailySeries.length, 7);
  assert.equal(summary.topPages[0].path, '/');
  assert.equal(summary.deviceBreakdown[0].percentage, 100);
});

test('sanitizeSafeUrl blocks dangerous schemes and accepts valid urls', () => {
  assert.equal(sanitizeSafeUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeSafeUrl('data:text/html,<script>'), null);
  assert.equal(sanitizeSafeUrl('/apps/pulse'), '/apps/pulse');
  assert.equal(sanitizeSafeUrl('https://github.com/example'), 'https://github.com/example');
});

test('slugify and validation schemas enforce strict rules', () => {
  assert.equal(slugify('  Maya AI Studio 2.0! '), 'maya-ai-studio-20');
  const badContact = contactSchema.safeParse({
    name: 'A',
    email: 'not-an-email',
    subject: 'Hi',
    category: 'General Inquiry',
    message: 'Too short',
  });
  assert.equal(badContact.success, false);
});

test('isAdminEmailAllowed checks allowlist case-insensitively', () => {
  assert.equal(isAdminEmailAllowed('MRINAL783366@gmail.com', undefined), true);
  assert.equal(isAdminEmailAllowed('visitor@example.com', undefined), false);
  assert.equal(
    isAdminEmailAllowed('owner@studio.dev', 'admin@studio.dev, owner@studio.dev'),
    true
  );
});
