import type { Metadata } from "next";
import Link from "next/link";
import { POSTS, formatDate } from "@/content/blog";

export const metadata: Metadata = {
  title: "Blog",
  description: "Guides on Google Play closed testing, tester recruitment and giving useful app feedback.",
  alternates: { canonical: "/blog" },
};

export default function BlogIndex() {
  const [lead, ...rest] = POSTS;
  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-12 md:py-20">
      <h1 className="font-display text-5xl font-extrabold md:text-7xl">Blog</h1>
      <p className="mt-3 max-w-[55ch] text-muted-foreground md:text-lg">
        Practical guides for Android developers running a Google Play closed test.
      </p>
      {lead && (
        <Link
          href={`/blog/${lead.slug}`}
          className="group relative mt-10 block overflow-hidden rounded-[1.75rem] bg-panel p-6 text-panel-foreground md:p-10"
        >
          <div className="dot-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden />
          <span className="relative inline-flex rounded-full bg-signal px-2.5 py-0.5 text-xs font-semibold text-signal-foreground">
            Latest
          </span>
          <h2 className="relative mt-4 max-w-[24ch] font-display text-3xl font-bold leading-[1.05] text-panel-foreground md:text-5xl">
            {lead.title}
          </h2>
          <p className="relative mt-3 max-w-[60ch] text-panel-foreground/80">{lead.description}</p>
          <p className="relative mt-6 text-sm text-panel-foreground/80">
            <time dateTime={lead.date}>{formatDate(lead.date)}</time>, {lead.minutes} min read
          </p>
        </Link>
      )}
      <ul className="mt-5 grid gap-4 md:grid-cols-2">
        {rest.map((p) => (
          <li key={p.slug}>
            <Link
              href={`/blog/${p.slug}`}
              className="group flex h-full flex-col gap-2 rounded-2xl border bg-card p-5 transition-colors hover:border-primary/40 md:p-6"
            >
              <h2 className="font-display text-2xl font-semibold leading-tight group-hover:text-primary">{p.title}</h2>
              <p className="text-sm text-muted-foreground">{p.description}</p>
              <p className="mt-auto pt-3 text-xs font-medium text-muted-foreground">
                <time dateTime={p.date}>{formatDate(p.date)}</time>, {p.minutes} min read
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
