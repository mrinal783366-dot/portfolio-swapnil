import type { Metadata } from 'next';
import { PublicShell } from '@/components/public-shell';
import { BlogExplorer } from '@/components/blog-explorer';
import { getPublishedBlogPosts } from '@/src/db/queries.ts';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Blog & Updates',
  description:
    'Development updates, application release notes, engineering essays, and product design progress.',
};

export default async function BlogPage() {
  const { posts, categories } = await getPublishedBlogPosts();

  const serialized = posts.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt,
    coverImageUrl: p.coverImageUrl,
    contentType: p.contentType,
    categoryName: p.categoryName,
    categorySlug: p.categorySlug,
    tags: p.tags,
    publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
  }));

  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16 space-y-10">
        <div className="max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            Blog &amp; Development Updates
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#475569] dark:text-[#9CA3AF]">
            Release notes, technical essays, architecture retrospectives, and announcements across all projects.
          </p>
        </div>

        <BlogExplorer posts={serialized} categories={categories} />
      </div>
    </PublicShell>
  );
}
