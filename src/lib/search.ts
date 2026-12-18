import { data } from "./data";
import type { BhuvanData } from "./types";

export interface SearchItem {
  id: string;
  type: string;
  title: string;
  subtitle: string;
  meta?: string;
  badge?: string;
  href: string;
}

export interface SearchGroup {
  label: string;
  items: SearchItem[];
}

export interface SearchResponse {
  query: string;
  groups: SearchGroup[];
  total: number;
}

const REPORTS: Array<{ id: string; title: string; subtitle: string; href: string }> = [
  { id: "report-india", title: "India Housing Market Report", subtitle: "National prices, regions, rental and affordability", href: "/research?type=india" },
  { id: "report-state", title: "State Housing Market Report", subtitle: "Choose a state or UT profile", href: "/research?type=state&state=maharashtra" },
  { id: "report-city", title: "City Housing Market Report", subtitle: "Choose a city profile", href: "/research?type=city&city=pune" },
  { id: "report-locality", title: "Locality Comparison Report", subtitle: "Compare up to four demonstration localities", href: "/research?type=locality&city=pune" },
  { id: "report-affordability", title: "Housing Affordability Report", subtitle: "Price-to-income and EMI scenarios", href: "/research?type=affordability" },
  { id: "report-rental", title: "Rental Market Report", subtitle: "Asking rents, yields and city comparison", href: "/research?type=rental" },
];

const ANALYSES: Array<{ id: string; title: string; subtitle: string; href: string; keywords: string }> = [
  { id: "an-explore", title: "Explore India map", subtitle: "State, district and city layers across India", href: "/explore", keywords: "map explore layer geographical district" },
  { id: "an-trends", title: "Price Trends workspace", subtitle: "Ten analytical views of price, growth and supply", href: "/trends", keywords: "trend chart analysis index growth momentum distribution correlation" },
  { id: "an-rental", title: "Rental Intelligence", subtitle: "Asking rent growth, gross yields and rental map", href: "/rental", keywords: "rent rental yield lease tenant" },
  { id: "an-afford", title: "Affordability Intelligence", subtitle: "Price-to-income, EMI calculator and rankings", href: "/affordability", keywords: "affordable affordability income emi loan calculator" },
  { id: "an-method", title: "Methodology & Sources", subtitle: "Definitions, source hierarchy, ingestion log and limits", href: "/methodology", keywords: "methodology sources data ingestion log circle rate guidance" },
];

function norm(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function score(text: string, q: string): number {
  const t = norm(text);
  if (!q) return 0;
  if (t === q) return 100;
  if (t.startsWith(q)) return 80;
  if (t.includes(` ${q}`) || t.includes(`${q} `)) return 62;
  if (t.includes(q)) return 50;
  const tokens = q.split(" ").filter((x) => x.length > 1);
  if (!tokens.length) return 0;
  const hits = tokens.filter((tok) => t.includes(tok)).length;
  return hits ? Math.round((hits / tokens.length) * 40) : 0;
}

function findMentionedCities(q: string, d: BhuvanData) {
  const tokens = norm(q);
  const found: Array<{ city: (typeof d.cities)[number]; pos: number }> = [];
  for (const city of d.cities) {
    const names = [city.name, ...city.aliases, city.nhbName].map(norm);
    let best = -1;
    for (const n of names) {
      if (!n) continue;
      const re = new RegExp(`(^|\\s)${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\s|$)`);
      const m = tokens.match(re);
      if (m && m.index !== undefined) {
        best = best === -1 ? m.index : Math.min(best, m.index);
      }
    }
    if (best >= 0) found.push({ city, pos: best });
  }
  found.sort((a, b) => a.pos - b.pos);
  return found.map((f) => f.city);
}

export function searchBhuvan(rawQuery: string, d: BhuvanData = data): SearchResponse {
  const q = norm(rawQuery);
  const groups: SearchGroup[] = [];
  if (!q) {
    return {
      query: rawQuery,
      total: 0,
      groups: [
        {
          label: "Start here",
          items: [
            { id: "s1", type: "Analysis", title: "Pune residential price trends", subtitle: "City profile · prices, rents and localities", href: "/cities/pune", badge: "Official + demo" },
            { id: "s2", type: "Analysis", title: "Compare Pune and Bengaluru", subtitle: "Indexed price comparison in the Trends workspace", href: "/trends?chart=indexed&cities=pune,bengaluru", badge: "Official" },
            { id: "s3", type: "Analysis", title: "Rental trends in Hyderabad", subtitle: "Rental Intelligence · asking rents and yield", href: "/rental?city=hyderabad", badge: "Supplementary" },
            { id: "s4", type: "Analysis", title: "Government guidance values in Mumbai", subtitle: "Demonstration guidance benchmarks; official circle rates not yet ingested", href: "/cities/mumbai#localities", badge: "Demo" },
          ],
        },
      ],
    };
  }

  const mentioned = findMentionedCities(rawQuery, d);
  const actions: SearchItem[] = [];
  const isCompare = /\b(compare|vs|versus)\b/.test(q);
  if (isCompare && mentioned.length >= 2) {
    const [a, b] = mentioned;
    actions.push({
      id: "action-compare",
      type: "Action",
      title: `Compare ${a.name} and ${b.name}`,
      subtitle: "Open an indexed price comparison with a common starting quarter",
      href: `/trends?chart=indexed&cities=${a.slug},${b.slug}`,
      badge: "Workspace",
    });
  }
  const isRental = /\b(rent|rental|rents|yield|lease|tenant)\b/.test(q);
  const isGuidance = /\b(guidance|circle|stamp|registration|circle rate|guidance value)\b/.test(q);
  if (isRental && mentioned.length >= 1) {
    const c = mentioned[0];
    actions.push({
      id: "action-rental",
      type: "Action",
      title: `Rental trends in ${c.name}`,
      subtitle: c.rental ? `Asking rent ${c.rental.rentYoy >= 0 ? "+" : ""}${c.rental.rentYoy}% YoY · gross yield ${c.rental.grossYield}% (Magicbricks, JFM'26)` : `No listing-based rental observation ingested for ${c.name} yet`,
      href: c.rental ? `/rental?city=${c.slug}` : `/cities/${c.slug}`,
      badge: "Rental",
    });
  }
  if (isGuidance && mentioned.length >= 1) {
    const c = mentioned[0];
    actions.push({
      id: "action-guidance",
      type: "Action",
      title: `Guidance values in ${c.name}`,
      subtitle: c.hasLocalities ? "Open locality explorer · guidance values are clearly labelled demonstration data" : "Official guidance values are not yet ingested for this city",
      href: c.hasLocalities ? `/cities/${c.slug}#localities` : `/cities/${c.slug}#government-valuation`,
      badge: "Demo",
    });
  }
  if (/\b(price|prices|trend|trends|house|housing)\b/.test(q) && mentioned.length === 1 && !isRental) {
    const c = mentioned[0];
    actions.push({
      id: "action-price",
      type: "Action",
      title: `Residential price trends in ${c.name}`,
      subtitle: "Open the city intelligence profile",
      href: `/cities/${c.slug}`,
      badge: "Official",
    });
  }
  if (actions.length) groups.push({ label: "Suggested action", items: actions });

  const queryTokens = q.split(" ").filter(Boolean);
  // Places
  const places: Array<SearchItem & { s: number }> = [];
  for (const state of d.states) {
    const s = Math.max(score(state.name, q), ...queryTokens.map((t) => (norm(state.name).includes(t) && t.length > 2 ? 24 : 0)));
    if (s > 0) {
      places.push({
        id: `state-${state.id}`, type: state.type, title: state.name,
        subtitle: `${state.region} India · ${state.officialPriceCityCount} cities with official price coverage`,
        meta: state.rbiCityIds.length ? `RBI HPI covers ${state.rbiCityIds.length} ${state.rbiCityIds.length === 1 ? "city" : "cities"}` : state.nhbCityIds.length ? `NHB RESIDEX covers ${state.nhbCityIds.length}` : "No official city price series ingested",
        badge: state.rbiCityIds.length ? "Official" : state.nhbCityIds.length ? "NHB only" : "Unavailable",
        href: `/states/${state.slug}`, s: s + 6,
      });
    }
  }
  for (const city of d.cities) {
    const names = [city.name, city.nhbName, ...city.aliases].join(" ");
    const s = score(names, q);
    if (s > 0) {
      const badges = [city.coverage.rbi ? "RBI HPI" : null, city.coverage.nhb ? "NHB" : null].filter(Boolean).join(" · ");
      places.push({
        id: `city-${city.id}`, type: "City", title: city.name,
        subtitle: `${city.stateName} · ${badges || "No official price series"}`,
        meta: city.rental ? `Rents +${city.rental.rentYoy}% YoY · yield ${city.rental.grossYield}%` : city.coverage.rbi ? "City intelligence profile" : "NHB RESIDEX profile",
        badge: badges || "Unavailable", href: `/cities/${city.slug}`, s,
      });
    }
  }
  for (const loc of d.localities) {
    const s = Math.max(score(loc.name, q), score(`${loc.name} ${loc.cityName}`, q));
    if (s > 0) {
      places.push({
        id: `loc-${loc.id}`, type: "Locality", title: `${loc.name}, ${loc.cityName}`,
        subtitle: "Demonstration locality sample · synthetic price and rent illustration",
        meta: `Price ₹${loc.pricePsf.toLocaleString("en-IN")}/sq ft · rent ₹${loc.rentPsfMonth}/sq ft/mo`,
        badge: "DEMO", href: `/cities/${loc.citySlug}?locality=${encodeURIComponent(loc.slug)}#localities`, s: s - 2,
      });
    }
  }
  places.sort((a, b) => b.s - a.s);
  if (places.length) groups.push({ label: "Places", items: places.slice(0, 6).map(({ s: _s, ...rest }) => rest) });

  // Analysis shortcuts
  const analyses = ANALYSES.map((a) => ({ a, s: Math.max(score(a.title, q), score(a.keywords, q), ...queryTokens.map((t) => (t.length > 2 && norm(a.keywords).includes(t) ? 20 : 0))) }))
    .filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 3)
    .map(({ a }) => ({ id: a.id, type: "Analysis", title: a.title, subtitle: a.subtitle, href: a.href }));
  if (analyses.length) groups.push({ label: "Analysis", items: analyses });

  // Indicators
  const indicators: Array<SearchItem & { s: number }> = [];
  for (const k of d.national.kpis) {
    const s = Math.max(score(k.label, q), score(`${k.label} ${k.meaning}`, q) - 8);
    if (s > 0) {
      indicators.push({
        id: `ind-${k.id}`, type: "Indicator", title: k.label,
        subtitle: `${k.display} · ${k.period} · ${k.coverage}`, badge: k.tag === "supplementary" ? "Supplementary" : "Official",
        href: "/methodology#indicators", s,
      });
    }
  }
  for (const g of d.meta.glossary) {
    const s = Math.max(score(g.term, q), score(g.definition, q) - 20);
    if (s > 20) {
      indicators.push({
        id: `term-${g.term}`, type: "Definition", title: g.term,
        subtitle: g.definition.slice(0, 120) + (g.definition.length > 120 ? "…" : ""),
        href: `/methodology#glossary`, badge: "Methodology", s,
      });
    }
  }
  indicators.sort((a, b) => b.s - a.s);
  if (indicators.length) groups.push({ label: "Indicators", items: indicators.slice(0, 4).map(({ s: _s, ...rest }) => rest) });

  // Datasets
  const datasets = d.meta.sources
    .map((src) => ({ src, s: Math.max(score(src.name, q), score(src.dataset, q), score(src.organisation, q) - 5) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, 3)
    .map(({ src }) => ({
      id: `src-${src.id}`, type: "Dataset", title: src.shortName,
      subtitle: `${src.organisation} · ${src.coverage}`,
      badge: src.tag === "demo" ? "DEMO" : src.tag === "official" ? "Official" : "Supplementary",
      href: `/methodology#source-${src.id}`,
    }));
  if (datasets.length) groups.push({ label: "Datasets", items: datasets });

  // Reports
  const reports = REPORTS.map((r) => ({ r, s: Math.max(score(r.title, q), score(r.subtitle, q)) }))
    .filter((x) => x.s > 22 || /\breport|pdf|download\b/.test(q))
    .sort((a, b) => b.s - a.s).slice(0, 3)
    .map(({ r }) => ({ id: r.id, type: "Report", title: r.title, subtitle: r.subtitle, href: r.href, badge: "PDF + data" }));
  if (reports.length) groups.push({ label: "Reports", items: reports });

  return { query: rawQuery, groups, total: groups.reduce((n, g) => n + g.items.length, 0) };
}
