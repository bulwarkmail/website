"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { themeCookie, themeFromCookies } from "@/lib/bw-account";

type Theme = "light" | "dark" | "system";
type ResolvedTheme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "system",
  resolvedTheme: "light",
  setTheme: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

/**
 * The stored choice: the bw_theme cookie that every Bulwark site shares
 * first, then this site's own localStorage. The pre-paint script in
 * app/layout.tsx reads them in the same order.
 */
function getStoredTheme(): Theme {
  const shared = themeFromCookies(document.cookie);
  if (shared) return shared;
  try {
    const local = localStorage.getItem("theme");
    if (local === "light" || local === "dark") return local;
  } catch {}
  return "system";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window === "undefined") return "system";
    return getStoredTheme();
  });
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() => {
    if (typeof window === "undefined") return "light";
    return getSystemTheme();
  });

  const resolvedTheme: ResolvedTheme = theme === "system" ? systemTheme : theme;

  // Keep the document class in sync with the resolved theme.
  useEffect(() => {
    document.documentElement.classList.toggle("dark", resolvedTheme === "dark");
  }, [resolvedTheme]);

  // Listen to system preference changes when in "system" mode
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? "dark" : "light");
    };
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const setTheme = (t: Theme) => {
    setThemeState(t);
    try {
      localStorage.setItem("theme", t);
    } catch {}
    // Shared with the other Bulwark sites, so the choice holds on all of them.
    document.cookie = themeCookie(t === "system" ? null : t, window.location.hostname);
    if (t === "system") {
      setSystemTheme(getSystemTheme());
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
