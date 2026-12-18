import raw from "@/data/bhuvan.json";
import type {
  BhuvanData,
  City,
  CitySnapshot,
  Kpi,
  PeriodInfo,
  SourceInfo,
  State,
  StateSnapshot,
} from "./types";

export const data = raw as unknown as BhuvanData;

export const periods: PeriodInfo[] = data.meta.periods;
export const defaultPeriod: string = data.meta.defaultPeriod;

export type SearchParams = Record<string, string | string[] | undefined>;

export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function resolvePeriod(searchParams?: SearchParams): string {
  const candidate = firstParam(searchParams?.period);
  return candidate && periods.some((p) => p.value === candidate) ? candidate : defaultPeriod;
}

export function periodInfo(value: string): PeriodInfo {
  return periods.find((p) => p.value === value) ?? periods[0];
}

export function getSource(id: string): SourceInfo {
  return data.meta.sources.find((s) => s.id === id) ?? data.meta.sources[0];
}

export function getCity(idOrSlug: string): City | undefined {
  return data.cities.find((c) => c.id === idOrSlug || c.slug === idOrSlug);
}

export function getState(idOrSlug: string): State | undefined {
  return data.states.find((s) => s.id === idOrSlug || s.slug === idOrSlug);
}

export function getSnapshot(city: City, period: string): CitySnapshot {
  return city.snapshots[period] ?? city.snapshots[defaultPeriod];
}

export function getStateSnapshot(state: State, period: string): StateSnapshot {
  return state.snapshots[period] ?? state.snapshots[defaultPeriod];
}

export function getKpi(id: string): Kpi | undefined {
  return data.national.kpis.find((k) => k.id === id);
}

export function citiesOfState(state: State): City[] {
  return state.cities.map((id) => getCity(id)).filter((c): c is City => Boolean(c));
}

export function rbiCities(): City[] {
  return data.cities.filter((c) => c.coverage.rbi);
}

export function rentalCities(): City[] {
  return data.cities.filter((c) => c.rental);
}

export function localitiesOfCity(cityId: string) {
  return data.localities.filter((l) => l.cityId === cityId);
}

export function sourceName(id: string): string {
  return getSource(id).shortName;
}

export function periodsWithLatest(): PeriodInfo[] {
  return periods;
}

/** Official city price coverage count for a given layer at a period. */
export function coverageForPeriod(period: string) {
  const rbi = data.cities.filter((c) => c.snapshots[period]?.rbi?.value !== null && c.coverage.rbi).length;
  const nhb = data.cities.filter((c) => c.snapshots[period]?.nhb?.value !== null && c.coverage.nhb).length;
  return { rbi, nhb };
}
