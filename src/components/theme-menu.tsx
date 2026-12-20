"use client";

import { Palette } from "lucide-react";
import { useTheme } from "next-themes";
import { Fragment } from "react";
import {
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import { DEFAULT_THEME, THEMES } from "@/lib/themes";
import { cn } from "@/lib/utils";

/**
 * Three-stripe preview of a theme: background, primary, highlight.
 * It renders inside its own [data-theme], so the colours come straight from globals.css.
 */
export function ThemeSwatch({ id, className }: { id: string; className?: string }) {
  return (
    <span
      data-theme={id}
      aria-hidden
      className={cn("flex h-4 w-9 shrink-0 overflow-hidden rounded-full ring-1 ring-border", className)}
    >
      <span className="flex-1 bg-background" />
      <span className="flex-1 bg-primary" />
      <span className="flex-1 bg-panel" />
      <span className="flex-1 bg-signal" />
    </span>
  );
}

/** "Theme" submenu for the account dropdown. */
export function ThemeSubmenu() {
  const { theme = DEFAULT_THEME, setTheme } = useTheme();
  const current = THEMES.find((t) => t.id === theme) ?? THEMES[0];
  const groups = [...new Set(THEMES.map((t) => t.group))];

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <Palette /> Theme
        <span className="ml-auto pl-3 text-xs text-muted-foreground">{current.label}</span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="max-h-[min(28rem,var(--available-height))] min-w-48 overflow-y-auto">
        {groups.map((group, i) => (
          <Fragment key={group}>
            {i > 0 && <DropdownMenuSeparator />}
            <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(String(v))}>
              <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">{group}</DropdownMenuLabel>
              {THEMES.filter((t) => t.group === group).map((t) => (
                <DropdownMenuRadioItem key={t.id} value={t.id} closeOnClick={false}>
                  <ThemeSwatch id={t.id} />
                  {t.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </Fragment>
        ))}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}
