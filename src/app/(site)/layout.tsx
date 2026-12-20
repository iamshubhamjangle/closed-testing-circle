import Link from "next/link";
import { AuthCta } from "@/components/auth-cta";
import { GitHubMark, REPO_URL } from "@/components/github-mark";
import { Logo, LogoMark } from "@/components/logo";

const FOOTER_LINKS = [
  { href: "/blog", label: "Blog" },
  { href: "/community-guidelines", label: "Community guidelines" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-5">
          <Logo />
          <nav aria-label="Site" className="ml-auto flex items-center gap-1 sm:gap-2">
            <Link href="/#how" className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground md:block">
              How it works
            </Link>
            <Link href="/blog" className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground sm:block">
              Blog
            </Link>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Closed Testing Circle on GitHub"
              title="View the source on GitHub"
              className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <GitHubMark className="size-5" />
            </a>
            <AuthCta />
          </nav>
        </div>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="bg-inverse text-inverse-foreground">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-12 md:grid-cols-[1fr_auto]">
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2.5">
              <LogoMark className="rounded-[9px] ring-1 ring-inverse-foreground/15" />
              <span className="font-display text-[1.05rem] font-bold">Closed Testing Circle</span>
            </Link>
            <p className="max-w-md text-sm text-inverse-foreground/65">
              An independent community. Not affiliated with or endorsed by Google. We can&apos;t
              certify Google Play opt-in status or guarantee production access.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-6 gap-y-2 text-sm">
            {FOOTER_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="text-inverse-foreground/70 hover:text-signal">
                {l.label}
              </Link>
            ))}
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-inverse-foreground/70 hover:text-signal"
            >
              <GitHubMark className="size-3.5" /> GitHub
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
