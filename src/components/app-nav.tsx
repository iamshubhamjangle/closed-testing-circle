"use client";

import { FlaskConical, LayoutGrid, RefreshCw, Smartphone } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/dashboard", label: "Home", icon: LayoutGrid },
  { href: "/my-apps", label: "My Apps", icon: Smartphone },
  { href: "/testing", label: "Testing", icon: FlaskConical },
  { href: "/replacements", label: "Replacements", icon: RefreshCw },
] as const;

/** Pill tabs on desktop, bottom tab bar on mobile. */
export function AppNav({ variant }: { variant: "top" | "bottom" }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className={cn(
        variant === "top" && "hidden items-center gap-0.5 rounded-xl bg-muted p-1 md:flex",
        variant === "bottom" &&
          "fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden",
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
              "group text-sm transition-colors",
              variant === "top" &&
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium text-muted-foreground hover:text-foreground aria-[current=page]:bg-card aria-[current=page]:text-foreground aria-[current=page]:shadow-[0_1px_2px_color-mix(in_oklab,var(--foreground)_12%,transparent)]",
              variant === "bottom" &&
                "flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-muted-foreground aria-[current=page]:text-foreground",
            )}
          >
            <Icon
              className={cn(
                variant === "top" && "size-4 group-aria-[current=page]:text-primary",
                variant === "bottom" &&
                  "h-7 w-12 rounded-full px-3 py-1 transition-colors group-aria-[current=page]:bg-signal group-aria-[current=page]:text-signal-foreground",
              )}
              aria-hidden
            />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
