"use client";

import { useState } from "react";
import { data } from "@/lib/data";
import { fmtPct, fmtNumber } from "@/lib/format";
import { Card, SectionTitle, TagPill } from "@/components/ui";
import { BarChartCard } from "@/components/charts";

export default function RentalPage() {
  const [citySlug, setCitySlug] = useState(data.rental.cities[0]?.slug ?? "");
  const city = data.cities.find((c) => c.slug === citySlug);
  const r = data.rental;
  const chartData = r.cities.map((c) => ({ name: c.name, rent: c.rental?.rentYoy ?? 0, demand: c.rental?.demandYoy ?? 0, yield: c.rental?.grossYield ?? 0 }));

  return (
    <div className="space-y-6">
      <SectionTitle eyebrow="Rental" title="Rental Intelligence" subtitle="Asking rents, demand, supply and gross yields. Supplementary Magicbricks data, JFM'26." />
      <div className="flex items-center gap-2"><TagPill tag="supplementary" /></div>

      <div className="grid md:grid-cols-4 gap-4">
        <Card><div className="label text-muted">India rent QoQ</div><div className="font-serif text-2xl tnum mt-1">{fmtPct(r.india.rentQoQ)}</div></Card>
        <Card><div className="label text-muted">India rent YoY</div><div className="font-serif text-2xl tnum mt-1">{fmtPct(r.india.rentYoy)}</div></Card>
        <Card><div className="label text-muted">Demand YoY</div><div className="font-serif text-2xl tnum mt-1">{fmtPct(r.india.demandYoy)}</div></Card>
        <Card><div className="label text-muted">Gross yield</div><div className="font-serif text-2xl tnum mt-1">{r.india.yield.toFixed(2)}%</div></Card>
      </div>

      <Card>
        <SectionTitle eyebrow="Cities" title="Rent growth by city" />
        <BarChartCard data={chartData} xKey="name" series={[{ key: "rent", name: "Rent YoY %", color: "rgb(23 107 80)" }]} height={360} />
      </Card>

      <Card>
        <SectionTitle eyebrow="Cities" title="Gross yield by city" />
        <BarChartCard data={chartData} xKey="name" series={[{ key: "yield", name: "Gross yield %", color: "rgb(155 105 34)" }]} height={360} />
      </Card>

      <Card>
        <SectionTitle eyebrow="City detail" title="Select a city" />
        <div className="flex flex-wrap gap-1.5 mb-3">
          {r.cities.map((c) => (
            <button key={c.slug} onClick={() => setCitySlug(c.slug)}
              className={`px-2 py-1 rounded text-xs border ${citySlug === c.slug ? "bg-accent-soft text-accent border-accent/30" : "bg-surface border-line/10 text-muted"}`}>
              {c.name}
            </button>
          ))}
        </div>
        {city?.rental && (
          <div className="grid md:grid-cols-4 gap-3 text-sm">
            <div><div className="text-muted text-xs">Rent QoQ</div><div className="tnum font-medium">{fmtPct(city.rental.rentQoQ)}</div></div>
            <div><div className="text-muted text-xs">Rent YoY</div><div className="tnum font-medium">{fmtPct(city.rental.rentYoy)}</div></div>
            <div><div className="text-muted text-xs">Demand QoQ/YoY</div><div className="tnum font-medium">{fmtPct(city.rental.demandQoQ)} / {fmtPct(city.rental.demandYoy)}</div></div>
            <div><div className="text-muted text-xs">Supply QoQ/YoY</div><div className="tnum font-medium">{fmtPct(city.rental.supplyQoQ)} / {fmtPct(city.rental.supplyYoy)}</div></div>
            <div><div className="text-muted text-xs">Gross yield</div><div className="tnum font-medium">{city.rental.grossYield.toFixed(2)}%</div></div>
            <div><div className="text-muted text-xs">India yield</div><div className="tnum font-medium">{city.rental.indiaYield.toFixed(2)}%</div></div>
            <div><div className="text-muted text-xs">Measure</div><div className="font-medium">{city.rental.measure}</div></div>
            <div><div className="text-muted text-xs">Period</div><div className="font-medium">{city.rental.label}</div></div>
          </div>
        )}
      </Card>
    </div>
  );
}
