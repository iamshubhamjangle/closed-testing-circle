// Colour themes. Palettes live in app/globals.css as [data-theme="<id>"] blocks.

export const THEMES = [
  { id: "indigo", label: "Indigo", group: "Classic" },
  { id: "forest", label: "Forest", group: "Classic" },
  { id: "plum", label: "Plum", group: "Classic" },
  { id: "lavender", label: "Lavender", group: "Pastel" },
  { id: "mint", label: "Mint", group: "Pastel" },
  { id: "peach", label: "Peach", group: "Pastel" },
  { id: "sky", label: "Sky", group: "Pastel" },
  { id: "blush", label: "Blush", group: "Pastel" },
  { id: "midnight", label: "Midnight", group: "Dark" },
  { id: "graphite", label: "Graphite", group: "Dark" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];

export const DEFAULT_THEME: ThemeId = "indigo";
export const THEME_IDS = THEMES.map((t) => t.id) as ThemeId[];

/** Keep in sync with the `dark` custom variant in globals.css. */
export const DARK_THEMES: readonly string[] = ["midnight", "graphite"];
