"use client";

import { useState } from "react";
import { data } from "@/lib/data";
import { downloadFile, toCsv } from "@/lib/format";
import { Card, SectionTitle } from "@/components/ui";
import * as XLSX from "xlsx";

const REPORTS = [
  { id: "india", title: "India Housing Market Report", desc: "National KPIs, regions, rental and affordability." },
  { id: "state", title: "State Housing Market Report", desc: "State snapshot with city table." },
  { id: "city", title: "City Housing Market Report", desc: "City price series, rental and demonstration data." },
  { id: "locality", title: "Locality Comparison Report", desc: "Compare up to four demonstration localities." },
  { id: "affordability", title: "Housing Affordability Report", desc: "Price-to-income and EMI scenarios." },
  { id: "rental", title: "Rental Market Report", desc: "Asking rents, yields and city comparison." },
];

export default function ResearchPage() {
  const [type, setType] = useState("india");
  const [stateSlug, setStateSlug] = useState("maharashtra");
  const [citySlug, setCitySlug] = useState("pune");
  const [localities, setLocalities] = useState<string[]>([]);

  const exportCsv = () => {
    if (type === "india") {
      const rows = data.national.kpis.map((k) => ({ id: k.id, label: k.label, value: k.display, period: k.period, tag: k.tag, source: k.sourceId }));
      downloadFile("bhuvan-india-kpis.csv", toCsv(rows));
    } else if (type === "state") {
      const st = data.states.find((s) => s.slug === stateSlug);
      const rows = (st?.cities ?? []).map((id) => {
        const c = data.cities.find((x) => x.id === id)!;
        const snap = c.snapshots[data.meta.defaultPeriod];
        return { city: c.name, rbi: snap?.rbi?.value ?? "", nhb: snap?.nhb?.value ?? "", pricePsf: snap?.pricePsf?.value ?? "", rental: c.rental?.rentYoy ?? "" };
      });
      downloadFile(`bhuvan-${stateSlug}.csv`, toCsv(rows));
    } else if (type === "city") {
      const c = data.cities.find((x) => x.slug === citySlug)!;
      const rows = c.rbiSeries.map((p) => ({ date: p.date, rbi: p.value }));
      downloadFile(`bhuvan-${citySlug}-rbi.csv`, toCsv(rows));
    } else if (type === "rental") {
      const rows = data.rental.cities.map((c) => ({ city: c.name, rentYoy: c.rental?.rentYoy, rentQoQ: c.rental?.rentQoQ, yield: c.rental?.grossYield }));
      downloadFile("bhuvan-rental.csv", toCsv(rows));
    } else if (type === "affordability") {
      const rows = data.cities.filter((c) => c.coverage.demo).map((c) => {
        const s = c.snapshots[data.meta.defaultPeriod]?.demo;
        return { city: c.name, priceToIncome: s?.priceToIncome, householdIncome: s?.householdIncome, guidancePsf: s?.guidancePsf };
      });
      downloadFile("bhuvan-affordability.csv", toCsv(rows));
    } else if (type === "locality") {
      const rows = data.localities.filter((l) => l.citySlug === citySlug).map((l) => ({ locality: l.name, pricePsf: l.pricePsf, rentPsfMonth: l.rentPsfMonth, yield: l.grossYield, priceYoy: l.priceYoy }));
      downloadFile(`bhuvan-${citySlug}-localities.csv`, toCsv(rows));
    }
  };

  const exportXlsx = () => {
    const wb = XLSX.utils.book_new();
    if (type === "india") {
      const ws = XLSX.utils.json_to_sheet(data.national.kpis.map((k) => ({ id: k.id, label: k.label, value: k.display, period: k.period, tag: k.tag })));
      XLSX.utils.book_append_sheet(wb, ws, "KPIs");
    } else if (type === "state") {
      const st = data.states.find((s) => s.slug === stateSlug);
      const rows = (st?.cities ?? []).map((id) => {
        const c = data.cities.find((x) => x.id === id)!;
        const snap = c.snapshots[data.meta.defaultPeriod];
        return { city: c.name, rbi: snap?.rbi?.value, nhb: snap?.nhb?.value, pricePsf: snap?.pricePsf?.value };
      });
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, "Cities");
    } else if (type === "rental") {
      const ws = XLSX.utils.json_to_sheet(data.rental.cities.map((c) => ({ city: c.name, rentYoy: c.rental?.rentYoy, yield: c.rental?.grossYield })));
      XLSX.utils.book_append_sheet(wb, ws, "Rental");
    }
    XLSX.writeFile(wb, `bhuvan-${type}.xlsx`);
  };

  const printReport = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <SectionTitle eyebrow="Research" title="Reports & downloads" subtitle="Generate, preview and export reports. PDF via browser print." />

      <Card>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-muted block mb-1">Report type</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-raised border border-line/10 text-sm">
              {REPORTS.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
            </select>
            <p className="text-xs text-muted mt-2">{REPORTS.find((r) => r.id === type)?.desc}</p>
          </div>
          {(type === "state" || type === "locality") && (
            <div>
              <label className="text-xs text-muted block mb-1">State / City</label>
              {type === "state" ? (
                <select value={stateSlug} onChange={(e) => setStateSlug(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-raised border border-line/10 text-sm">
                  {data.states.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
                </select>
              ) : (
                <select value={citySlug} onChange={(e) => setCitySlug(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-raised border border-line/10 text-sm">
                  {data.cities.filter((c) => c.hasLocalities).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </select>
              )}
            </div>
          )}
          {type === "city" && (
            <div>
              <label className="text-xs text-muted block mb-1">City</label>
              <select value={citySlug} onChange={(e) => setCitySlug(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-raised border border-line/10 text-sm">
                {data.cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
              </select>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 mt-4">
          <button onClick={exportCsv} className="px-4 py-2 rounded-lg bg-accent text-charcoal-ink text-sm font-medium">Download CSV</button>
          <button onClick={exportXlsx} className="px-4 py-2 rounded-lg bg-surface border border-line/10 text-sm font-medium">Download Excel</button>
          <button onClick={printReport} className="px-4 py-2 rounded-lg bg-surface border border-line/10 text-sm font-medium">Print / PDF</button>
        </div>
      </Card>

      <Card>
        <SectionTitle eyebrow="Preview" title="Report preview" />
        <div className="text-sm text-muted">
          {type === "india" && (
            <div>
              <p>National KPIs: {data.national.kpis.length} indicators. Regions: {data.national.regional.length}. Rental cities: {data.rental.cities.length}.</p>
            </div>
          )}
          {type === "state" && (() => {
            const st = data.states.find((s) => s.slug === stateSlug);
            return <p>{st?.name}: {st?.cityCount} cities, {st?.officialPriceCityCount} with official prices. RBI YoY {st?.latest.rbi?.yoy?.toFixed(1)}%.</p>;
          })()}
          {type === "city" && (() => {
            const c = data.cities.find((x) => x.slug === citySlug);
            return <p>{c?.name}: {c?.coverage.rbi ? "RBI HPI" : "no RBI"} · {c?.coverage.nhb ? "NHB" : "no NHB"} · {c?.localities.length} localities.</p>;
          })()}
          {type === "rental" && <p>{data.rental.cities.length} rental cities. India rent YoY {data.rental.india.rentYoy}%.</p>}
          {type === "affordability" && <p>{data.cities.filter((c) => c.coverage.demo).length} demo cities with price-to-income.</p>}
          {type === "locality" && <p>{data.localities.filter((l) => l.citySlug === citySlug).length} demonstration localities.</p>}
        </div>
      </Card>
    </div>
  );
}
