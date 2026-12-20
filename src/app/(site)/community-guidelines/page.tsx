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
      <header className="border-b pb-8">
        <h1 className="font-display text-4xl font-extrabold md:text-6xl">{doc.title}</h1>
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
          Last updated {formatDate(doc.updated)}
        </p>
      </header>
      <div className="mt-10">
        <Prose blocks={doc.body} />
      </div>
    </main>
  );
}
