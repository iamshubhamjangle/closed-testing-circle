import type { Block } from "@/content/blog";

export function Prose({ blocks }: { blocks: Block[] }) {
  return (
    <div className="max-w-[68ch] space-y-5 text-[1.0625rem] leading-relaxed text-foreground/90">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "h2":
            return (
              <h2 key={i} className="!mt-10 font-display text-2xl font-semibold tracking-tight text-foreground">
                {b.text}
              </h2>
            );
          case "p":
            return <p key={i}>{b.text}</p>;
          case "ul":
            return (
              <ul key={i} className="list-disc space-y-2 pl-5 marker:text-signal">
                {b.items.map((t) => <li key={t}>{t}</li>)}
              </ul>
            );
          case "ol":
            return (
              <ol key={i} className="list-decimal space-y-2 pl-5 marker:text-muted-foreground">
                {b.items.map((t) => <li key={t}>{t}</li>)}
              </ol>
            );
        }
      })}
    </div>
  );
}
