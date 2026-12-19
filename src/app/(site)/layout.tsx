import Link from "next/link";
import { AuthCta } from "@/components/auth-cta";
import { Logo } from "@/components/logo";

const FOOTER_LINKS = [
  { href: "/blog", label: "Blog" },
  { href: "/community-guidelines", label: "Community guidelines" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-6 px-5">
          <Logo />
          <nav aria-label="Site" className="ml-auto flex items-center gap-1 sm:gap-2">
            <Link href="/blog" className="hidden rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground sm:block">
              Blog
            </Link>
            <AuthCta />
          </nav>
        </div>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="border-t">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-10 md:grid-cols-[1fr_auto]">
          <div className="space-y-3">
            <Logo />
            <p className="max-w-md text-sm text-muted-foreground">
              An independent community. Not affiliated with or endorsed by Google. We can&apos;t
              certify Google Play opt-in status or guarantee production access.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap content-start gap-x-6 gap-y-2 text-sm">
            {FOOTER_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="text-muted-foreground hover:text-foreground">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </footer>
    </div>
  );
}
