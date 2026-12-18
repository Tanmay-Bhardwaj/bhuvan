"use client";

import { useApp } from "./providers";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Search, Sun, Moon, Settings as SettingsIcon, ChevronDown, Menu, X,
  LayoutDashboard, Map, Building2, TrendingUp, Home, Wallet, FlaskConical, BookOpen, BarChart3,
} from "lucide-react";
import { cn } from "@/lib/format";
import { periods, defaultPeriod, periodInfo } from "@/lib/data";
import type { SearchResponse } from "@/lib/search";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/explore", label: "Explore", icon: Map },
  { href: "/states", label: "States", icon: Building2 },
  { href: "/cities", label: "Cities", icon: Building2 },
  { href: "/trends", label: "Price Trends", icon: TrendingUp },
  { href: "/rental", label: "Rental", icon: Home },
  { href: "/affordability", label: "Affordability", icon: Wallet },
  { href: "/research", label: "Research", icon: FlaskConical },
  { href: "/methodology", label: "Methodology", icon: BookOpen },
];

export default function Shell({ children }: { children: React.ReactNode }) {
  const { theme, setTheme, searchOpen, setSearchOpen, period, setPeriod } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [periodOpen, setPeriodOpen] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQ("");
      setResults(null);
    }
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setSettingsOpen(false);
        setPeriodOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearchOpen]);

  useEffect(() => {
    if (!q.trim()) { setResults(null); return; }
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        setResults(await res.json());
      } catch {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(t);
  }, [q]);

  const pi = periodInfo(period);

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-surface border-r border-line/10 transform transition-transform duration-200 lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="h-full flex flex-col">
          <div className="px-5 py-5 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-charcoal text-charcoal-ink flex items-center justify-center font-serif text-lg">B</div>
            <div>
              <div className="font-serif text-lg leading-none">BHUVAN</div>
              <div className="text-[10px] tracking-widest uppercase text-muted mt-0.5">Property Intelligence</div>
            </div>
          </div>
          <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || (href !== "/" && pathname?.startsWith(href));
              return (
                <Link key={href} href={href} onClick={() => setMobileOpen(false)}
                  className={cn("flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                    active ? "bg-accent-soft text-accent font-medium" : "text-muted hover:text-ink hover:bg-raised")}>
                  <Icon size={16} />
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="px-5 py-4 border-t border-line/10 text-[10px] text-muted leading-relaxed">
            Data: RBI HPI · NHB RESIDEX · BIS · Magicbricks (supp.)<br />
            Demo values are tagged <span className="font-mono">DEMO</span>.
          </div>
        </div>
      </aside>

      {mobileOpen && <div className="fixed inset-0 z-30 bg-charcoal/30 lg:hidden" onClick={() => setMobileOpen(false)} />}

      {/* Main */}
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        <header className="topbar sticky top-0 z-20 bg-bg/80 backdrop-blur border-b border-line/10">
          <div className="flex items-center gap-3 px-4 md:px-6 h-14">
            <button className="lg:hidden p-2 -ml-2" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <Menu size={18} />
            </button>
            <button onClick={() => setSearchOpen(true)}
              className="flex-1 max-w-md flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface border border-line/10 text-sm text-muted hover:border-line/20 transition">
              <Search size={14} />
              <span className="hidden sm:inline">Search cities, states, indicators…</span>
              <span className="ml-auto text-[10px] font-mono px-1.5 py-0.5 rounded bg-raised">⌘K</span>
            </button>
            <div className="relative">
              <button onClick={() => setPeriodOpen(!periodOpen)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface border border-line/10 text-xs font-medium hover:border-line/20">
                {pi.short} <ChevronDown size={12} />
              </button>
              {periodOpen && (
                <div className="absolute right-0 mt-1 w-44 bg-surface border border-line/10 rounded-lg shadow-lift py-1 z-30">
                  {periods.map((p) => (
                    <button key={p.value} onClick={() => { setPeriod(p.value); setPeriodOpen(false); }}
                      className={cn("w-full text-left px-3 py-1.5 text-xs hover:bg-raised", p.value === period && "text-accent font-medium")}>
                      {p.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="p-2 rounded-lg hover:bg-raised" aria-label="Toggle theme">
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button onClick={() => setSettingsOpen(!settingsOpen)} className="p-2 rounded-lg hover:bg-raised" aria-label="Settings">
              <SettingsIcon size={16} />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 md:px-6 py-6 max-w-[1400px] w-full mx-auto">
          {children}
        </main>

        <footer className="px-4 md:px-6 py-4 text-xs text-muted border-t border-line/10">
          BHUVAN · Demonstration data is synthetic and labelled DEMO · Boundaries are not legal surveys.
        </footer>
      </div>

      {/* Settings panel */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-charcoal/30" onClick={() => setSettingsOpen(false)} />
          <div className="relative w-80 bg-surface h-full p-5 space-y-4 shadow-lift">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg">Settings</h3>
              <button onClick={() => setSettingsOpen(false)}><X size={16} /></button>
            </div>
            <SettingsToggles />
          </div>
        </div>
      )}

      {/* Search modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
          <div className="absolute inset-0 bg-charcoal/40" onClick={() => setSearchOpen(false)} />
          <div className="relative w-full max-w-2xl bg-surface rounded-xl shadow-lift border border-line/10 overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-line/10">
              <Search size={16} className="text-muted" />
              <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)}
                placeholder="Search cities, states, indicators, datasets…"
                className="flex-1 bg-transparent outline-none text-sm" />
              {loading && <span className="text-xs text-muted">…</span>}
              <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-raised">Esc</kbd>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-2">
              {!q.trim() && (
                <div className="p-6 text-center text-sm text-muted">Type to search across places, indicators, datasets and reports.</div>
              )}
              {results && results.groups.map((g) => (
                <div key={g.label} className="mb-2">
                  <div className="px-3 py-1.5 text-[10px] uppercase tracking-widest text-muted font-medium">{g.label}</div>
                  {g.items.map((it) => (
                    <Link key={it.id} href={it.href} onClick={() => setSearchOpen(false)}
                      className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-raised">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{it.title}</div>
                        <div className="text-xs text-muted truncate">{it.subtitle}</div>
                      </div>
                      {it.badge && <span className="text-[10px] px-1.5 py-0.5 rounded bg-raised text-muted">{it.badge}</span>}
                    </Link>
                  ))}
                </div>
              ))}
              {results && results.total === 0 && q.trim() && (
                <div className="p-6 text-center text-sm text-muted">No results for "{q}".</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SettingsToggles() {
  const { settings, updateSettings } = useApp();
  const items: { key: keyof typeof settings; label: string; desc: string }[] = [
    { key: "hideDemo", label: "Hide demonstration data", desc: "Hides all DEMO-tagged values and sections." },
    { key: "compact", label: "Compact tables", desc: "Reduces row padding in data tables." },
    { key: "reduceMotion", label: "Reduce motion", desc: "Disables animations and transitions." },
  ];
  return (
    <div className="space-y-3">
      {items.map((it) => (
        <label key={it.key} className="flex items-start gap-3 cursor-pointer">
          <input type="checkbox" checked={settings[it.key]} onChange={(e) => updateSettings({ [it.key]: e.target.checked })}
            className="mt-1" />
          <div>
            <div className="text-sm font-medium">{it.label}</div>
            <div className="text-xs text-muted">{it.desc}</div>
          </div>
        </label>
      ))}
    </div>
  );
}
