import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { Prose } from "@/components/prose";
import { POSTS, formatDate, getPost } from "@/content/blog";

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { type: "article", title: post.title, description: post.description, publishedTime: post.date },
  };
}

export default async function BlogPost({ params }: PageProps<"/blog/[slug]">) {
  const post = getPost((await params).slug);
  if (!post) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    author: { "@type": "Organization", name: "Closed Testing Circle" },
  };
  const others = POSTS.filter((p) => p.slug !== post.slug).slice(0, 2);

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12 md:py-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Link href="/blog" className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-3.5" aria-hidden /> Blog
      </Link>
      <article className="mt-6">
        <h1 className="font-display text-4xl font-extrabold leading-[1.02] text-balance md:text-6xl">
          {post.title}
        </h1>
        <p className="mt-5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <time dateTime={post.date} className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">{formatDate(post.date)}</time>
          <span>{post.minutes} min read</span>
        </p>
        <div className="mt-10">
          <Prose blocks={post.body} />
        </div>
      </article>

      <aside className="mt-16 flex flex-col items-start gap-4 rounded-2xl bg-panel p-6 text-panel-foreground sm:flex-row sm:items-center sm:justify-between">
        <p className="font-display text-2xl font-bold text-panel-foreground">Need testers for your closed test?</p>
        <GoogleSignInButton variant="panel" className="w-full sm:w-fit" />
      </aside>

      <nav aria-label="More posts" className="mt-12 grid gap-4 sm:grid-cols-2">
        {others.map((p) => (
          <Link key={p.slug} href={`/blog/${p.slug}`} className="group rounded-2xl border bg-card p-5 transition-colors hover:border-primary/40">
            <p className="font-display text-lg font-semibold leading-snug group-hover:text-primary">{p.title}</p>
            <p className="mt-1 text-xs text-muted-foreground">{p.minutes} min read</p>
          </Link>
        ))}
      </nav>
    </main>
  );
}
