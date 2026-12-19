import type { Metadata } from "next";
import Link from "next/link";
import { POSTS, formatDate } from "@/content/blog";

export const metadata: Metadata = {
  title: "Blog",
  description: "Guides on Google Play closed testing, tester recruitment and giving useful app feedback.",
  alternates: { canonical: "/blog" },
};

export default function BlogIndex() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12 md:py-20">
      <h1 className="font-display text-4xl font-medium tracking-tight md:text-5xl">Blog</h1>
      <p className="mt-3 max-w-[55ch] text-muted-foreground">
        Practical guides for Android developers running a Google Play closed test.
      </p>
      <ul className="mt-10 divide-y border-y">
        {POSTS.map((p) => (
          <li key={p.slug}>
            <Link href={`/blog/${p.slug}`} className="group block space-y-1.5 py-6">
              <h2 className="font-display text-2xl font-medium tracking-tight group-hover:underline group-hover:underline-offset-4">
                {p.title}
              </h2>
              <p className="text-muted-foreground">{p.description}</p>
              <p className="text-xs text-muted-foreground">
                <time dateTime={p.date}>{formatDate(p.date)}</time> · {p.minutes} min read
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
