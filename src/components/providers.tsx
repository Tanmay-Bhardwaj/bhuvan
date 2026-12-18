"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";

type Theme = "light" | "dark";
type Settings = { hideDemo: boolean; compact: boolean; reduceMotion: boolean };

interface Ctx {
  theme: Theme;
  setTheme: (t: Theme) => void;
  settings: Settings;
  updateSettings: (s: Partial<Settings>) => void;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  period: string;
  setPeriod: (v: string) => void;
}

const Ctx = createContext<Ctx | null>(null);

export function Providers({ children, defaultPeriod }: { children: ReactNode; defaultPeriod: string }) {
  const [theme, setThemeState] = useState<Theme>("light");
  const [settings, setSettings] = useState<Settings>({ hideDemo: false, compact: false, reduceMotion: false });
  const [searchOpen, setSearchOpen] = useState(false);
  const [period, setPeriod] = useState(defaultPeriod);

  useEffect(() => {
    try {
      const t = localStorage.getItem("bhuvan-theme") as Theme | null;
      if (t === "light" || t === "dark") setThemeState(t);
      const s = localStorage.getItem("bhuvan-settings");
      if (s) setSettings(JSON.parse(s));
      const p = localStorage.getItem("bhuvan-period");
      if (p) setPeriod(p);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem("bhuvan-theme", theme); } catch {}
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-hide-demo", String(settings.hideDemo));
    document.documentElement.setAttribute("data-compact", String(settings.compact));
    document.documentElement.setAttribute("data-reduce-motion", String(settings.reduceMotion));
    try { localStorage.setItem("bhuvan-settings", JSON.stringify(settings)); } catch {}
  }, [settings]);

  useEffect(() => {
    try { localStorage.setItem("bhuvan-period", period); } catch {}
  }, [period]);

  const setTheme = (t: Theme) => setThemeState(t);
  const updateSettings = (s: Partial<Settings>) => setSettings((prev) => ({ ...prev, ...s }));

  return (
    <Ctx.Provider value={{ theme, setTheme, settings, updateSettings, searchOpen, setSearchOpen, period, setPeriod }}>
      {children}
    </Ctx.Provider>
  );
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp must be used within Providers");
  return c;
}
