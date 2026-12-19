import type { Metadata } from "next";
import { Prose } from "@/components/prose";
import { LEGAL } from "@/content/legal";
import { formatDate } from "@/content/blog";

const doc = LEGAL["community-guidelines"];

export const metadata: Metadata = {
  title: doc.title,
  description: doc.description,
  alternates: { canonical: "/community-guidelines" },
};

export default function GuidelinesPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12 md:py-20">
      <h1 className="font-display text-4xl font-medium tracking-tight md:text-5xl">{doc.title}</h1>
      <p className="mt-3 text-sm text-muted-foreground">Last updated {formatDate(doc.updated)}</p>
      <div className="mt-10">
        <Prose blocks={doc.body} />
      </div>
    </main>
  );
}
