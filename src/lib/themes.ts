import words from "../data/profile.json";

/**
 * The site's looks. Every page is built once; the theme is an attribute on <html>
 * (data-theme), set before the first paint from the visitor's choice (localStorage)
 * or, failing that, from the default chosen in the backoffice (profile.json, "theme").
 */
export const THEMES = ["sobre", "goth"] as const;
export type Theme = (typeof THEMES)[number];

export const STORAGE_KEY = "sandes-theme";

export const defaultTheme: Theme = (THEMES as readonly string[]).includes(words.theme ?? "") ? (words.theme as Theme) : "sobre";

/** Background colour of each theme, for the browser's theme-color. */
export const themeColor: Record<Theme, string> = { sobre: "#000000", goth: "#070707" };
