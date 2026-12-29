export type SiteTheme =
    | "default"
    | "winter"
    | "autumn"
    | "sakura"
    | "halloween"
    | "monsoon";

export interface SiteThemeOption {
    id: SiteTheme;
    label: string;
    subtitle: string;
    accentColor: string;
}

export const SITE_THEMES: readonly SiteThemeOption[] = [
    {
        id: "default",
        label: "Default",
        subtitle: "Midnight Cinema & Gold",
        accentColor: "#D4AF37",
    },
    {
        id: "winter",
        label: "Winter",
        subtitle: "Snowfall, Aurora & Lights",
        accentColor: "#38BDF8",
    },
    {
        id: "autumn",
        label: "Autumn",
        subtitle: "Falling Leaves & Amber Glow",
        accentColor: "#F97316",
    },
    {
        id: "sakura",
        label: "Sakura",
        subtitle: "Cherry Blossom Petals",
        accentColor: "#F472B6",
    },
    {
        id: "halloween",
        label: "Halloween",
        subtitle: "Embers, Bats & Spooky Lights",
        accentColor: "#A855F7",
    },
    {
        id: "monsoon",
        label: "Monsoon",
        subtitle: "Night Rain & Cool Mist",
        accentColor: "#2DD4BF",
    },
] as const;

export const SITE_THEME_STORAGE_KEY = "rb-theme";
export const SITE_THEME_SCROLL_TOP_KEY = "rb-theme-scroll-top";

const VALID_THEMES = new Set<string>(SITE_THEMES.map((t) => t.id));

export function readStoredSiteTheme(): SiteTheme {
    if (typeof window === "undefined") return "default";
    try {
        const stored = window.localStorage.getItem(SITE_THEME_STORAGE_KEY);
        if (stored && VALID_THEMES.has(stored)) {
            return stored as SiteTheme;
        }
        return "default";
    } catch {
        return "default";
    }
}

export function applyAndReloadSiteTheme(theme: SiteTheme): void {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(SITE_THEME_STORAGE_KEY, theme);
        window.sessionStorage.setItem(SITE_THEME_SCROLL_TOP_KEY, "1");
    } catch {
        // Ignore storage quota / privacy mode errors
    }
    try {
        if ("scrollRestoration" in window.history) {
            window.history.scrollRestoration = "manual";
        }
        window.scrollTo(0, 0);
    } catch {
        // Ignore
    }
    window.location.reload();
}
