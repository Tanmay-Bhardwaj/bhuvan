import type { BhuvanData, City, Insight, State } from "./types";
import { cityById, cityBySlug } from "./lookup";

function shiftDate(date: string, quarters: number): string {
  const [y, m] = date.split("-").map(Number);
  const total = y * 12 + (m - 1) + quarters * 3;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${String(ny).padStart(4, "0")}-${String(nm).padStart(2, "0")}-01`;
}

function pct(v: number, digits = 1): string {
  const abs = Math.abs(v).toFixed(digits);
  return v > 0 ? `+${abs}%` : v < 0 ? `−${abs}%` : `${abs}%`;
}

function median(values: number[]): number | null {
  const vals = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (!vals.length) return null;
  const mid = Math.floor(vals.length / 2);
  return vals.length % 2 ? vals[mid] : (vals[mid - 1] + vals[mid]) / 2;
}

function periodLabel(period: string): string {
  const p = (globalThis as unknown as { __bhuvanPeriods?: Array<{ value: string; label: string }> }).__bhuvanPeriods;
  return p?.find((x) => x.value === period)?.label ?? period;
}

function labelFor(data: BhuvanData, period: string): string {
  return data.meta.periods.find((p) => p.value === period)?.label ?? period;
}

function yoyFromSeries(series: Array<{ date: string; value: number }>, date: string): number | null {
  const map = new Map(series.map((s) => [s.date, s.value]));
  const current = map.get(date);
  const previous = map.get(shiftDate(date, -4));
  if (current === undefined || previous === undefined || previous === 0) return null;
  return (current / previous - 1) * 100;
}

function cityMetrics(city: City, period: string) {
  return city.snapshots[period] ?? city.snapshots["2026-04-01"];
}

/** Insights derived only from observations actually present in the dataset. */
export function nationalInsights(data: BhuvanData, period: string): Insight[] {
  const out: Insight[] = [];
  const label = labelFor(data, period);
  const rbi = data.cities.filter((c) => c.coverage.rbi && cityMetrics(c, period).rbi?.value !== null);
  const withYoy = rbi
    .map((c) => ({ city: c, yoy: cityMetrics(c, period).rbi?.yoy ?? null }))
    .filter((x): x is { city: City; yoy: number } => x.yoy !== null)
    .sort((a, b) => b.yoy - a.yoy);
  const latest = data.national.rbiLatest;

  if (withYoy.length >= 2) {
    const top = withYoy[0];
    const bottom = withYoy[withYoy.length - 1];
    const med = median(withYoy.map((x) => x.yoy));
    out.push({
      id: "city-spread",
      observation: `${top.city.name} led annual price growth among RBI-covered cities, while ${bottom.city.name} recorded the weakest reading.`,
      detail: `Across ${withYoy.length} cities with a year-on-year comparison in ${label}, annual growth ranged from ${pct(top.yoy)} in ${top.city.name} to ${pct(bottom.yoy)} in ${bottom.city.name}; the median was ${pct(med ?? 0)}. A single city's reading reflects the mix of homes registered that quarter, so the spread is a signal, not a league table of fundamentals.`,
      period: label,
      comparison: `Year-on-year change in RBI HPI, ${label}`,
      sourceIds: ["rbi-hpi"],
      tag: "official",
      scope: "national",
      evidence: [
        { label: "Strongest", value: `${top.city.name} ${pct(top.yoy)}` },
        { label: "Weakest", value: `${bottom.city.name} ${pct(bottom.yoy)}` },
        { label: "Median", value: pct(med ?? 0) },
        { label: "Cities", value: String(withYoy.length) },
      ],
    });
  }

  if (latest) {
    const direction = latest.yoy > latest.prevYoy ? "accelerated" : latest.yoy < latest.prevYoy ? "eased" : "held steady";
    out.push({
      id: "national-momentum",
      observation: `National annual price growth ${direction} to ${latest.yoy.toFixed(1)}% in ${latest.period}.`,
      detail: `RBI's All-India HPI rose ${latest.qoq.toFixed(1)}% on the quarter and ${latest.yoy.toFixed(1)}% on the year in ${latest.periodShort}. Annual growth was ${latest.prevYoy.toFixed(1)}% in the previous quarter. The index stood at ${latest.index.toFixed(2)} against a 2022-23 base of 100.`,
      period: latest.period,
      comparison: `All-India HPI, ${latest.period} vs ${latest.prevQuarter}`,
      sourceIds: ["rbi-hpi-release-q2", "rbi-hpi-release-q1"],
      tag: "official",
      scope: "national",
      evidence: [
        { label: "Index", value: latest.index.toFixed(2) },
        { label: "YoY", value: pct(latest.yoy) },
        { label: "QoQ", value: pct(latest.qoq) },
        { label: "Previous YoY", value: pct(latest.prevYoy) },
      ],
    });
  }

  const nhb = data.national.nhbLatest;
  if (nhb && latest) {
    out.push({
      id: "two-rulers",
      observation: "NHB's assessment-price index is rising faster than RBI's transaction-price index.",
      detail: `In Q2 FY 2026-27, NHB's 50-city HPI at assessment prices rose ${nhb.yoy.toFixed(1)}% year-on-year, compared with ${latest.yoy.toFixed(1)}% in RBI's 18-city transaction-based index. NHB measures values used by lenders; RBI measures prices recorded at registration. The gap is a difference in what is being measured, not a contradiction.`,
      period: "Q2 FY 2026-27",
      comparison: "NHB RESIDEX (50 cities) vs RBI HPI (18 cities), annual growth",
      sourceIds: ["nhb-residex", "rbi-hpi-release-q2"],
      tag: "official",
      scope: "national",
      evidence: [
        { label: "NHB RESIDEX", value: pct(nhb.yoy) },
        { label: "RBI HPI", value: pct(latest.yoy) },
        { label: "NHB QoQ", value: pct(nhb.qoq) },
        { label: "Base years", value: "2024-25 vs 2022-23" },
      ],
    });
  }

  // Rental vs price, aligned to Jan–Mar 2026 (Q4 FY 2025-26 for RBI)
  const alignedPeriod = "2026-01-01";
  const alignedLabel = labelFor(data, alignedPeriod);
  const pairs = data.cities
    .filter((c) => c.rental && c.coverage.rbi)
    .map((c) => ({
      city: c,
      rent: c.rental!.rentYoy,
      price: cityMetrics(c, alignedPeriod).rbi?.yoy ?? null,
      pricePeriod: alignedLabel,
    }))
    .filter((x): x is { city: City; rent: number; price: number; pricePeriod: string } => x.price !== null);
  if (pairs.length >= 3) {
    const faster = pairs.filter((p) => p.rent > p.price);
    const top = [...pairs].sort((a, b) => b.rent - b.price - (a.rent - a.price))[0];
    const medRent = median(pairs.map((p) => p.rent)) ?? 0;
    const medPrice = median(pairs.map((p) => p.price)) ?? 0;
    out.push({
      id: "rent-vs-price",
      observation: `Advertised rents rose faster than the RBI price index in ${faster.length} of ${pairs.length} matched cities in the same quarter.`,
      detail: `Comparing Magicbricks' listing-based rent growth with RBI's registered-transaction index for Jan–Mar 2026, the median city rent change was ${pct(medRent)} and the median RBI price change was ${pct(medPrice)}. ${top.city.name} showed the widest gap: rents ${pct(top.rent)} against prices ${pct(top.price)}. The two series use different samples and should be read side by side, not combined.`,
      period: "Jan–Mar 2026",
      comparison: `Magicbricks rent YoY (JFM'26) vs RBI HPI YoY (${alignedLabel})`,
      sourceIds: ["mb-rental", "rbi-hpi"],
      tag: "supplementary",
      scope: "national",
      evidence: [
        { label: "Rent > price", value: `${faster.length} of ${pairs.length}` },
        { label: "Median rent YoY", value: pct(medRent) },
        { label: "Median RBI YoY", value: pct(medPrice) },
        { label: "Widest gap", value: top.city.name },
      ],
    });
  }

  // Regional breadth (RBI cities)
  if (withYoy.length >= 4) {
    const byRegion = new Map<string, number[]>();
    for (const row of withYoy) {
      const arr = byRegion.get(row.city.region) ?? [];
      arr.push(row.yoy);
      byRegion.set(row.city.region, arr);
    }
    const regional = Array.from(byRegion.entries())
      .map(([region, vals]) => ({ region, median: median(vals) ?? 0, n: vals.length }))
      .filter((r) => r.n >= 2)
      .sort((a, b) => b.median - a.median);
    if (regional.length >= 2) {
      const high = regional[0];
      const low = regional[regional.length - 1];
      out.push({
        id: "regional-breadth",
        observation: `${high.region} had the strongest median annual price growth among regions with at least two RBI-covered cities.`,
        detail: `Across regions with two or more covered cities, the median annual change was ${pct(high.median)} in ${high.region} (${high.n} cities) and ${pct(low.median)} in ${low.region} (${low.n} cities) in ${label}. Regional medians describe only the cities in RBI's sample and are not official regional indices.`,
        period: label,
        comparison: `Median annual growth across RBI-covered cities by region, ${label}`,
        sourceIds: ["rbi-hpi"],
        tag: "derived",
        scope: "national",
        evidence: [
          { label: "Strongest region", value: `${high.region} ${pct(high.median)}` },
          { label: "Weakest region", value: `${low.region} ${pct(low.median)}` },
          { label: "Cities compared", value: String(withYoy.length) },
          { label: "Regions", value: String(regional.length) },
        ],
      });
    }
  }

  return out;
}

export function stateInsights(data: BhuvanData, state: State, period: string): Insight[] {
  const out: Insight[] = [];
  const label = labelFor(data, period);
  const snap = state.snapshots[period] ?? state.latest;
  const cities = state.rbiCityIds
    .map((id) => cityById(data, id))
    .filter((c): c is City => Boolean(c))
    .map((c) => ({ city: c, metrics: cityMetrics(c, period).rbi }))
    .filter((x): x is { city: City; metrics: NonNullable<typeof x.metrics> } => Boolean(x.metrics && x.metrics.value !== null));

  if (!cities.length) return out;

  const withYoy = cities
    .filter((x) => x.metrics.yoy !== null)
    .sort((a, b) => (b.metrics.yoy as number) - (a.metrics.yoy as number));
  if (withYoy.length >= 2) {
    const top = withYoy[0];
    const bottom = withYoy[withYoy.length - 1];
    out.push({
      id: "state-city-leaders",
      observation: `${top.city.name} recorded the strongest annual price growth among ${state.name}'s RBI-covered cities in ${label}.`,
      detail: `${top.city.name} rose ${pct(top.metrics.yoy as number)} year-on-year, compared with ${pct(bottom.metrics.yoy as number)} in ${bottom.city.name}. The state median across ${withYoy.length} covered cities was ${pct(snap.rbi.yoy ?? 0)}. These are city indices shown together; RBI does not publish an official state index.`,
      period: label,
      comparison: `RBI HPI annual change across covered cities in ${state.name}`,
      sourceIds: ["rbi-hpi"],
      tag: "derived",
      scope: "state",
      evidence: [
        { label: "Strongest", value: `${top.city.name} ${pct(top.metrics.yoy as number)}` },
        { label: "Weakest", value: `${bottom.city.name} ${pct(bottom.metrics.yoy as number)}` },
        { label: "State median", value: pct(snap.rbi.yoy ?? 0) },
        { label: "Covered cities", value: String(cities.length) },
      ],
    });
  } else if (withYoy.length === 1) {
    const only = withYoy[0];
    out.push({
      id: "state-single-city",
      observation: `${only.city.name} is the only RBI-covered city in ${state.name}, so the state view reflects one city's price movement.`,
      detail: `The RBI HPI for ${only.city.name} changed ${pct(only.metrics.yoy as number)} over the year and ${pct(only.metrics.qoq as number)} over the quarter in ${label}. With one city, this is not a state-wide measure.`,
      period: label,
      comparison: `RBI HPI, ${only.city.name}, annual and quarterly change`,
      sourceIds: ["rbi-hpi"],
      tag: "official",
      scope: "state",
      evidence: [
        { label: "City", value: only.city.name },
        { label: "YoY", value: pct(only.metrics.yoy as number) },
        { label: "QoQ", value: pct(only.metrics.qoq as number) },
      ],
    });
  }

  const quarterly = cities.filter((x) => x.metrics.qoq !== null);
  if (quarterly.length >= 2) {
    const up = quarterly.filter((x) => (x.metrics.qoq as number) > 0).length;
    const down = quarterly.filter((x) => (x.metrics.qoq as number) < 0).length;
    out.push({
      id: "state-quarterly-breadth",
      observation: `${up} of ${quarterly.length} covered cities in ${state.name} recorded a quarterly price increase in ${label}.`,
      detail: `${down} recorded a quarterly decline and ${quarterly.length - up - down} were unchanged, based on RBI's city HPI. The median quarterly change across the covered cities was ${pct(snap.rbi.qoq ?? 0)}.`,
      period: label,
      comparison: `Quarter-on-quarter change in RBI city HPI, ${label}`,
      sourceIds: ["rbi-hpi"],
      tag: "derived",
      scope: "state",
      evidence: [
        { label: "Rose", value: String(up) },
        { label: "Fell", value: String(down) },
        { label: "Median QoQ", value: pct(snap.rbi.qoq ?? 0) },
      ],
    });
  }

  // Rental vs price at the aligned JFM'26 / Q4 FY26 window
  const aligned = "2026-01-01";
  const rentalRows = state.rentalCityIds
    .map((id) => cityById(data, id))
    .filter((c): c is City => Boolean(c?.rental))
    .map((c) => ({ city: c, rent: c.rental!.rentYoy, price: cityMetrics(c, aligned).rbi?.yoy ?? null }))
    .filter((x): x is { city: City; rent: number; price: number } => x.price !== null);
  if (rentalRows.length) {
    const r = median(rentalRows.map((x) => x.rent)) ?? 0;
    const p = median(rentalRows.map((x) => x.price)) ?? 0;
    out.push({
      id: "state-rent-vs-price",
      observation: `In ${state.name}'s matched cities, advertised rents ${r > p ? "rose faster than" : r < p ? "lagged" : "matched"} the RBI price index over the same quarter.`,
      detail: `Median annual rent growth was ${pct(r)} across ${rentalRows.length} Magicbricks-covered ${rentalRows.length === 1 ? "city" : "cities"} in Jan–Mar 2026, against a median RBI annual price change of ${pct(p)} in the same quarter. Rental figures are listing-based asking rents; RBI figures are transaction-registration based.`,
      period: "Jan–Mar 2026",
      comparison: `Magicbricks rent YoY vs RBI HPI YoY, ${labelFor(data, aligned)}`,
      sourceIds: ["mb-rental", "rbi-hpi"],
      tag: "supplementary",
      scope: "state",
      evidence: [
        { label: "Median rent YoY", value: pct(r) },
        { label: "Median RBI YoY", value: pct(p) },
        { label: "Matched cities", value: String(rentalRows.length) },
      ],
    });
  }

  return out;
}

export function cityInsights(data: BhuvanData, city: City, period: string): Insight[] {
  const out: Insight[] = [];
  const label = labelFor(data, period);
  const snap = city.snapshots[period] ?? city.snapshots["2026-04-01"];
  const rbi = snap.rbi;
  const nhb = snap.nhb;

  if (rbi && rbi.value !== null && rbi.yoy !== null) {
    const priorYoy = yoyFromSeries(city.rbiSeries, shiftDate(period, -4));
    if (priorYoy !== null) {
      const gap = rbi.yoy - priorYoy;
      const direction = gap > 0.25 ? "accelerated" : gap < -0.25 ? "decelerated" : "held broadly steady";
      out.push({
        id: "city-momentum",
        observation: `Annual price growth in ${city.name} ${direction} over 2025-26.`,
        detail: `RBI's HPI for ${city.name} rose ${pct(rbi.yoy)} year-on-year in ${label}, compared with ${pct(priorYoy)} in the same quarter a year earlier. On the quarter, the index moved ${pct(rbi.qoq ?? 0)}. A single quarter's registrations can be volatile.`,
        period: label,
        comparison: `RBI HPI annual growth, ${label} vs four quarters earlier`,
        sourceIds: ["rbi-hpi"],
        tag: "official",
        scope: "city",
        evidence: [
          { label: "YoY now", value: pct(rbi.yoy) },
          { label: "YoY a year earlier", value: pct(priorYoy) },
          { label: "Change", value: `${gap > 0 ? "+" : gap < 0 ? "−" : ""}${Math.abs(gap).toFixed(1)} pp` },
          { label: "QoQ", value: pct(rbi.qoq ?? 0) },
        ],
      });
    }
  }

  if (rbi?.yoy !== null && rbi?.yoy !== undefined && nhb?.yoy !== null && nhb?.yoy !== undefined) {
    const gap = nhb.yoy - rbi.yoy;
    out.push({
      id: "city-two-measures",
      observation: `RBI and NHB price measures for ${city.name} diverged by ${Math.abs(gap).toFixed(1)} percentage points in ${label}.`,
      detail: `The RBI transaction index changed ${pct(rbi.yoy)} year-on-year while NHB's lender-assessment index changed ${pct(nhb.yoy)}. RBI tracks prices recorded at registration; NHB tracks valuations used by banks and housing finance companies. The two indices also have different base years (2022-23 and 2024-25) and should not be averaged together.`,
      period: label,
      comparison: "RBI HPI YoY vs NHB RESIDEX HPI @ Assessment Prices YoY",
      sourceIds: ["rbi-hpi", "nhb-residex"],
      tag: "official",
      scope: "city",
      evidence: [
        { label: "RBI HPI YoY", value: pct(rbi.yoy) },
        { label: "NHB RESIDEX YoY", value: pct(nhb.yoy) },
        { label: "Difference", value: `${gap > 0 ? "+" : "−"}${Math.abs(gap).toFixed(1)} pp` },
      ],
    });
  } else if (nhb?.yoy !== null && nhb?.yoy !== undefined && !rbi) {
    out.push({
      id: "city-nhb-only",
      observation: `${city.name} is covered by NHB RESIDEX but not by RBI's 18-city HPI.`,
      detail: `NHB's assessment-price index for ${city.name} changed ${pct(nhb.yoy)} year-on-year and ${pct(nhb.qoq ?? 0)} on the quarter in ${label}. RBI does not publish a city HPI for ${city.name}, so BHUVAN does not show one.`,
      period: label,
      comparison: "NHB RESIDEX HPI @ Assessment Prices, annual change",
      sourceIds: ["nhb-residex"],
      tag: "official",
      scope: "city",
      evidence: [
        { label: "NHB index", value: nhb.value !== null ? nhb.value.toFixed(1) : "—" },
        { label: "YoY", value: pct(nhb.yoy) },
        { label: "QoQ", value: pct(nhb.qoq ?? 0) },
      ],
    });
  }

  // Rent vs price, aligned to Jan–Mar 2026
  const aligned = "2026-01-01";
  const alignedRbi = city.snapshots[aligned]?.rbi?.yoy ?? null;
  if (city.rental && alignedRbi !== null) {
    const gap = city.rental.rentYoy - alignedRbi;
    const relation = gap > 0.25 ? "faster than" : gap < -0.25 ? "slower than" : "in line with";
    out.push({
      id: "city-rent-vs-price",
      observation: `Advertised rents in ${city.name} grew ${relation} the RBI transaction price index in early 2026.`,
      detail: `Magicbricks' listing-based rent index rose ${pct(city.rental.rentYoy)} year-on-year in Jan–Mar 2026, while RBI's HPI for the same quarter rose ${pct(alignedRbi)}. Gross rental yield was ${city.rental.grossYield.toFixed(2)}% as published by Magicbricks. Asking rents and registered sale prices come from different samples.`,
      period: "Jan–Mar 2026",
      comparison: `Magicbricks rent YoY vs RBI HPI YoY, ${labelFor(data, aligned)}`,
      sourceIds: ["mb-rental", "rbi-hpi"],
      tag: "supplementary",
      scope: "city",
      evidence: [
        { label: "Rent YoY", value: pct(city.rental.rentYoy) },
        { label: "RBI HPI YoY", value: pct(alignedRbi) },
        { label: "Gross yield", value: `${city.rental.grossYield.toFixed(2)}%` },
      ],
    });
  }

  return out;
}

// Keep helper exports referenced for other modules if needed.
export { shiftDate, cityBySlug };
