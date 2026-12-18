import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const inr0 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const inr1 = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const inr2 = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function fmtNumber(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  if (digits === 0) return inr0.format(value);
  if (digits === 1) return inr1.format(value);
  return inr2.format(value);
}

/** Percent with typographic minus and optional explicit plus sign. */
export function fmtPct(value: number | null | undefined, opts: { sign?: boolean; digits?: number } = {}): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const { sign = true, digits = 1 } = opts;
  const abs = Math.abs(value).toFixed(digits);
  if (value > 0) return `${sign ? "+" : ""}${abs}%`;
  if (value < 0) return `−${abs}%`;
  return `${abs}%`;
}

export function fmtPp(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const abs = Math.abs(value).toFixed(digits);
  if (value > 0) return `+${abs} pp`;
  if (value < 0) return `−${abs} pp`;
  return `${abs} pp`;
}

export function fmtIndex(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return fmtNumber(value, 2);
}

export function fmtINR(value: number | null | undefined, opts: { compact?: boolean } = {}): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const abs = Math.abs(value);
  const sign = value < 0 ? "−" : "";
  if (opts.compact) {
    if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(abs >= 1e8 ? 1 : 2)} cr`;
    if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(abs >= 1e6 ? 1 : 2)} L`;
    if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(abs >= 1e4 ? 0 : 1)}k`;
    return `${sign}₹${inr0.format(abs)}`;
  }
  return `${sign}₹${inr0.format(Math.round(abs))}`;
}

export function fmtPsf(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return `₹${inr0.format(Math.round(value))}`;
}

export function fmtCount(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return inr0.format(value);
}

export function fmtSignedCount(value: number): string {
  return value > 0 ? `+${inr0.format(value)}` : value < 0 ? `−${inr0.format(Math.abs(value))}` : "0";
}

export function toneOf(value: number | null | undefined): "pos" | "neg" | "flat" {
  if (value === null || value === undefined || Number.isNaN(value) || Math.abs(value) < 0.005) return "flat";
  return value > 0 ? "pos" : "neg";
}

export function toneClass(value: number | null | undefined): string {
  const tone = toneOf(value);
  if (tone === "pos") return "text-pos";
  if (tone === "neg") return "text-neg";
  return "text-muted";
}

/** Parse a quarter-start ISO date to a friendly label. */
export function quarterOf(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + 1;
  const fy = m >= 4 ? y : y - 1;
  const q = m >= 4 && m <= 6 ? 1 : m >= 7 && m <= 9 ? 2 : m >= 10 ? 3 : 4;
  return `Q${q} FY ${fy}-${String(fy + 1).slice(-2)}`;
}

export function shortQuarter(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const months = ["Mar", "Jun", "Sep", "Dec"];
  const idx = Math.floor(d.getUTCMonth() / 3);
  return `${months[idx]} ${String(d.getUTCFullYear()).slice(-2)}`;
}

export function longQuarter(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const m = d.getUTCMonth() + 1;
  const y = d.getUTCFullYear();
  const ranges: Record<number, string> = {
    1: `Jan–Mar ${y}`,
    4: `Apr–Jun ${y}`,
    7: `Jul–Sep ${y}`,
    10: `Oct–Dec ${y}`,
  };
  return ranges[m] ?? `${m}/${y}`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "Not yet available";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function dateToHuman(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** Aggregate quarterly points to annual averages (calendar financial years, Apr–Mar). */
export function annualise<T extends { date: string }>(rows: T[]): Array<T & { label: string; count: number }> {
  const buckets = new Map<string, T[]>();
  for (const row of rows) {
    const d = new Date(`${row.date}T00:00:00Z`);
    const m = d.getUTCMonth() + 1;
    const y = d.getUTCFullYear();
    const fy = m >= 4 ? y : y - 1;
    const key = `FY ${fy}-${String(fy + 1).slice(-2)}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(row);
  }
  return Array.from(buckets.entries()).map(([label, group]) => ({
    ...group[0],
    label,
    count: group.length,
  }));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function downloadFile(filename: string, content: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function toCsv(rows: Array<Record<string, string | number | null | undefined>>): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const escape = (v: string | number | null | undefined) => {
    if (v === null || v === undefined) return "";
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => escape(r[h])).join(","))].join("\n");
}
