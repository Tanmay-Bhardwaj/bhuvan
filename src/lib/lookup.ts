import type { BhuvanData, City } from "./types";

export function cityById(data: BhuvanData, id: string): City | undefined {
  return data.cities.find((c) => c.id === id);
}

export function cityBySlug(data: BhuvanData, slug: string): City | undefined {
  return data.cities.find((c) => c.slug === slug);
}

export function citiesByIds(data: BhuvanData, ids: string[]): City[] {
  return ids.map((id) => cityById(data, id)).filter((c): c is City => Boolean(c));
}

/** Year-on-year change from a series at a date; used by client workspaces. */
export function yoyAt(series: Array<{ date: string; value: number }>, date: string): number | null {
  const map = new Map(series.map((p) => [p.date, p.value]));
  const y = shiftQuarter(date, -4);
  const a = map.get(date);
  const b = map.get(y);
  if (a === undefined || b === undefined || b === 0) return null;
  return (a / b - 1) * 100;
}

export function qoqAt(series: Array<{ date: string; value: number }>, date: string): number | null {
  const map = new Map(series.map((p) => [p.date, p.value]));
  const q = shiftQuarter(date, -1);
  const a = map.get(date);
  const b = map.get(q);
  if (a === undefined || b === undefined || b === 0) return null;
  return (a / b - 1) * 100;
}

export function shiftQuarter(date: string, quarters: number): string {
  const [y, m] = date.split("-").map(Number);
  const total = y * 12 + (m - 1) + quarters * 3;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${String(ny).padStart(4, "0")}-${String(nm).padStart(2, "0")}-01`;
}
