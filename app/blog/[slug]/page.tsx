import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Markdown from 'react-markdown';
import { ArrowLeft } from 'lucide-react';
import { PublicShell } from '@/components/public-shell';
import { SafeImage } from '@/components/safe-image';
import { getBlogPostBySlug } from '@/src/db/queries.ts';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) return { title: 'Article Not Found' };

  return {
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
    openGraph: {
      title: post.seoTitle || post.title,
      description: post.seoDescription || post.excerpt,
      type: 'article',
    },
  };
}

export default async function BlogArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) notFound();

  return (
    <PublicShell>
      <article className="mx-auto max-w-3xl px-4 sm:px-6 py-12 sm:py-16 space-y-8">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] dark:text-[#9CA3AF] hover:text-[#0284C7] dark:hover:text-[#7DD3FC]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Blog
        </Link>

        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569] dark:text-[#9CA3AF]">
            <span className="font-medium text-[#0284C7] dark:text-[#7DD3FC]">{post.contentType}</span>
            {post.categoryName && post.categoryName !== post.contentType ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{post.categoryName}</span>
              </>
            ) : null}
            <span aria-hidden="true">·</span>
            <time>
              {post.publishedAt
                ? new Date(post.publishedAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })
                : ''}
            </time>
            <span aria-hidden="true">·</span>
            <span>By {post.authorName}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {post.title}
          </h1>

          <p className="text-base sm:text-lg leading-relaxed text-[#475569] dark:text-[#9CA3AF]">
            {post.excerpt}
          </p>
        </header>

        {post.coverImageUrl ? (
          <div className="aspect-[16/9] rounded-2xl border border-[#C7DCF2] dark:border-[#343944] overflow-hidden bg-[#E0EEFC] dark:bg-[#22252B]">
            <SafeImage
              src={post.coverImageUrl}
              alt={post.title}
              fallbackLabel={post.categoryName}
              className="w-full h-full object-cover"
            />
          </div>
        ) : null}

        <div className="prose prose-stone dark:prose-invert max-w-none prose-headings:font-bold prose-a:text-[#0284C7] dark:text-[#7DD3FC] prose-a:no-underline hover:prose-a:underline">
          <Markdown>{post.content}</Markdown>
        </div>

        {post.tags.length > 0 ? (
          <div className="pt-8 border-t border-[#C7DCF2] dark:border-[#343944] text-xs text-[#475569] dark:text-[#9CA3AF]">
            Topics: {post.tags.join(' · ')}
          </div>
        ) : null}
      </article>
    </PublicShell>
  );
}
