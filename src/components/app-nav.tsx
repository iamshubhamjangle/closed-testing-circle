"use client";

import { FlaskConical, RefreshCw, Smartphone } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/my-apps", label: "My Apps", icon: Smartphone },
  { href: "/testing", label: "Testing", icon: FlaskConical },
  { href: "/replacements", label: "Replacements", icon: RefreshCw },
] as const;

/** Top tabs on desktop, bottom tab bar on mobile. */
export function AppNav({ variant }: { variant: "top" | "bottom" }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className={cn(
        variant === "top" && "hidden gap-1 md:flex",
        variant === "bottom" &&
          "fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden",
      )}
    >
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "text-sm transition-colors",
              variant === "top" &&
                "rounded-md px-3 py-1.5 text-muted-foreground hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:font-medium aria-[current=page]:text-foreground",
              variant === "bottom" &&
                "flex flex-col items-center gap-0.5 py-2 text-[11px] text-muted-foreground aria-[current=page]:text-foreground",
            )}
          >
            {variant === "bottom" && <Icon className="size-5" aria-hidden />}
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
