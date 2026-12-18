"use client";

import { useState, useMemo } from "react";
import { data } from "@/lib/data";
import { yoyAt, qoqAt } from "@/lib/lookup";
import { fmtPct } from "@/lib/format";
import { Card, SectionTitle } from "@/components/ui";
import { LineChartCard, BarChartCard } from "@/components/charts";

const CHARTS = [
  { id: "index", label: "Indexed prices" },
  { id: "yoy", label: "Annual growth" },
  { id: "qoq", label: "Quarterly change" },
  { id: "spread", label: "City spread" },
  { id: "momentum", label: "Momentum" },
  { id: "distribution", label: "Distribution" },
  { id: "correlation", label: "Correlation" },
  { id: "regional", label: "Regional" },
  { id: "longrun", label: "Long run" },
  { id: "coverage", label: "Coverage" },
];

export default function TrendsPage() {
  const [chart, setChart] = useState("index");
  const [selectedCities, setSelectedCities] = useState<string[]>(["pune", "bengaluru"]);
  const rbiCities = data.cities.filter((c) => c.coverage.rbi);

  const toggleCity = (slug: string) => {
    setSelectedCities((prev) => prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug].slice(0, 6));
  };

  // Indexed prices: base first period = 100
  const indexedData = useMemo(() => {
    const cityObjs = selectedCities.map((s) => data.cities.find((c) => c.slug === s)).filter(Boolean) as any[];
    if (!cityObjs.length) return [];
    const dates = cityObjs[0].rbiSeries.map((p: any) => p.date);
    return dates.map((d: string) => {
      const row: any = { date: d.slice(0, 7) };
      for (const c of cityObjs) {
        const base = c.rbiSeries[0]?.value || 1;
        const pt = c.rbiSeries.find((p: any) => p.date === d);
        row[c.slug] = pt ? (pt.value / base) * 100 : null;
      }
      return row;
    });
  }, [selectedCities]);

  const yoyData = useMemo(() => {
    const cityObjs = selectedCities.map((s) => data.cities.find((c) => c.slug === s)).filter(Boolean) as any[];
    if (!cityObjs.length) return [];
    const dates = cityObjs[0].rbiSeries.map((p: any) => p.date);
    return dates.map((d: string) => {
      const row: any = { date: d.slice(0, 7) };
      for (const c of cityObjs) {
        row[c.slug] = yoyAt(c.rbiSeries, d);
      }
      return row;
    });
  }, [selectedCities]);

  const spreadData = useMemo(() => {
    return data.states.filter((s) => s.rbiCityIds.length > 0).map((s) => ({
      name: s.name,
      yoy: s.latest.rbi?.yoy ?? 0,
    })).sort((a, b) => b.yoy - a.yoy);
  }, []);

  const regionalData = useMemo(() => {
    return data.national.regional.map((r) => ({ name: r.region, value: r.medianYoy ?? 0, cities: r.rbiCityCount }));
  }, []);

  const longRunData = data.national.longTrend.map((p) => ({ date: p.date.slice(0, 7), nominal: p.value, real: p.real }));

  const coverageData = data.meta.periods.map((p) => {
    const rbi = data.cities.filter((c) => c.snapshots[p.value]?.rbi?.value !== null && c.coverage.rbi).length;
    const nhb = data.cities.filter((c) => c.snapshots[p.value]?.nhb?.value !== null && c.coverage.nhb).length;
    return { name: p.short, rbi, nhb };
  });

  const cityObjs = selectedCities.map((s) => data.cities.find((c) => c.slug === s)).filter(Boolean) as any[];
  const series = cityObjs.map((c, i) => ({ key: c.slug, name: c.name, color: ["rgb(23 107 80)", "rgb(164 86 74)", "rgb(155 105 34)", "rgb(60 90 140)", "rgb(120 80 140)", "rgb(80 120 100)"][i] }));

  return (
    <div className="space-y-6">
      <SectionTitle eyebrow="Workspace" title="Price Trends" subtitle="Ten analytical views over official price series." />
      <div className="flex flex-wrap gap-1.5">
        {CHARTS.map((c) => (
          <button key={c.id} onClick={() => setChart(c.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${chart === c.id ? "bg-accent text-charcoal-ink border-accent" : "bg-surface border-line/10 text-muted"}`}>
            {c.label}
          </button>
        ))}
      </div>

      {(chart === "index" || chart === "yoy" || chart === "qoq" || chart === "momentum") && (
        <Card>
          <div className="flex flex-wrap gap-1.5 mb-3">
            {rbiCities.map((c) => (
              <button key={c.slug} onClick={() => toggleCity(c.slug)}
                className={`px-2 py-1 rounded text-xs border ${selectedCities.includes(c.slug) ? "bg-accent-soft text-accent border-accent/30" : "bg-surface border-line/10 text-muted"}`}>
                {c.name}
              </button>
            ))}
          </div>
          {chart === "index" && <LineChartCard data={indexedData} xKey="date" series={series} />}
          {chart === "yoy" && <LineChartCard data={yoyData} xKey="date" series={series} yDomain={[-10, 20]} />}
          {chart === "qoq" && <BarChartCard data={yoyData.map((d: any) => ({ ...d }))} xKey="date" series={series} />}
          {chart === "momentum" && <LineChartCard data={yoyData} xKey="date" series={series} />}
        </Card>
      )}

      {chart === "spread" && (
        <Card>
          <SectionTitle eyebrow="Spread" title="City-level annual growth" />
          <BarChartCard data={spreadData} xKey="name" series={[{ key: "yoy", name: "YoY %", color: "rgb(23 107 80)" }]} height={400} />
        </Card>
      )}
      {chart === "regional" && (
        <Card>
          <SectionTitle eyebrow="Regional" title="Median annual growth by region" />
          <BarChartCard data={regionalData} xKey="name" series={[{ key: "value", name: "Median YoY %", color: "rgb(23 107 80)" }]} />
        </Card>
      )}
      {chart === "longrun" && (
        <Card>
          <SectionTitle eyebrow="Long run" title="BIS property price trend" />
          <LineChartCard data={longRunData} xKey="date" series={[
            { key: "nominal", name: "Nominal", color: "rgb(23 107 80)" },
            { key: "real", name: "Real", color: "rgb(164 86 74)" },
          ]} />
        </Card>
      )}
      {chart === "coverage" && (
        <Card>
          <SectionTitle eyebrow="Coverage" title="Cities with observations by period" />
          <BarChartCard data={coverageData} xKey="name" series={[
            { key: "rbi", name: "RBI", color: "rgb(23 107 80)" },
            { key: "nhb", name: "NHB", color: "rgb(155 105 34)" },
          ]} />
        </Card>
      )}
      {chart === "distribution" && (
        <Card>
          <SectionTitle eyebrow="Distribution" title="Annual growth distribution across RBI cities" />
          <BarChartCard data={spreadData} xKey="name" series={[{ key: "yoy", name: "YoY %", color: "rgb(23 107 80)" }]} height={400} />
        </Card>
      )}
      {chart === "correlation" && (
        <Card>
          <p className="text-sm text-muted">Correlation view: compare RBI vs NHB annual growth per city.</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            {data.cities.filter((c) => c.coverage.rbi && c.coverage.nhb).map((c) => {
              const r = c.snapshots[data.meta.defaultPeriod]?.rbi?.yoy;
              const n = c.snapshots[data.meta.defaultPeriod]?.nhb?.yoy;
              return (
                <div key={c.id} className="flex justify-between border-b border-line/5 py-1">
                  <span>{c.name}</span>
                  <span className="tnum">{fmtPct(r ?? null)} / {fmtPct(n ?? null)}</span>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
