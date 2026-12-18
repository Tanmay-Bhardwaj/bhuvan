import { notFound } from "next/navigation";
import Link from "next/link";
import { data, getState, getStateSnapshot, resolvePeriod, citiesOfState } from "@/lib/data";
import { stateInsights } from "@/lib/insights";
import { fmtPct, fmtPsf, fmtNumber } from "@/lib/format";
import { Card, SectionTitle, TagPill, EmptyState, DataTable } from "@/components/ui";
import { BarChartCard } from "@/components/charts";

export default async function StatePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ period?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const state = getState(slug);
  if (!state) notFound();
  const period = resolvePeriod(sp);
  const snap = getStateSnapshot(state, period);
  const cities = citiesOfState(state);
  const insights = stateInsights(data, state, period);

  const chartData = cities.filter((c) => c.coverage.rbi).map((c) => {
    const m = c.snapshots[period]?.rbi;
    return { name: c.name, yoy: m?.yoy ?? 0 };
  });

  return (
    <div className="space-y-6">
      <div>
        <div className="label text-muted mb-1">{state.type} · {state.region}</div>
        <h1 className="font-serif text-display-md">{state.name}</h1>
        <p className="text-muted mt-1">Capital: {state.capital} · {state.cityCount} cities · {state.officialPriceCityCount} with official price coverage.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <div className="label text-muted">RBI HPI (median of covered cities)</div>
          <div className="font-serif text-3xl tnum mt-1">{fmtPct(snap.rbi?.yoy ?? null)}</div>
          <div className="text-xs text-muted mt-1">{snap.rbi?.cityCount ?? 0} cities · QoQ {fmtPct(snap.rbi?.qoq ?? null)}</div>
          <TagPill tag={snap.rbi?.tag ?? "derived"} />
        </Card>
        <Card>
          <div className="label text-muted">NHB RESIDEX (median)</div>
          <div className="font-serif text-3xl tnum mt-1">{fmtPct(snap.nhb?.yoy ?? null)}</div>
          <div className="text-xs text-muted mt-1">{snap.nhb?.cityCount ?? 0} cities</div>
          <TagPill tag={snap.nhb?.tag ?? "official"} />
        </Card>
        <Card>
          <div className="label text-muted">Price per sq ft (median)</div>
          <div className="font-serif text-3xl tnum mt-1">{fmtPsf(snap.pricePsf?.value ?? null)}</div>
          <div className="text-xs text-muted mt-1">{snap.pricePsf?.cityCount ?? 0} cities · YoY {fmtPct(snap.pricePsf?.yoy ?? null)}</div>
          <TagPill tag={snap.pricePsf?.tag ?? "supplementary"} />
        </Card>
      </div>

      <Card>
        <SectionTitle eyebrow="Cities" title="RBI-covered cities in this state" />
        {chartData.length > 0 ? (
          <BarChartCard data={chartData} xKey="name" series={[{ key: "yoy", name: "YoY %", color: "rgb(23 107 80)" }]} />
        ) : (
          <EmptyState title="No RBI-covered cities" body="RBI publishes city HPI for 18 cities; this state has none in the sample." />
        )}
      </Card>

      <Card>
        <SectionTitle eyebrow="Cities" title="All cities" />
        <DataTable
          headers={["City", "RBI", "NHB", "Price/sq ft", "Rental"]}
          rows={cities.map((c) => [
            <Link key={c.id} href={`/cities/${c.slug}`} className="text-accent hover:underline">{c.name}</Link>,
            c.coverage.rbi ? "Yes" : "—",
            c.coverage.nhb ? "Yes" : "—",
            fmtPsf(c.snapshots[period]?.pricePsf?.value ?? null),
            c.coverage.rental ? "Yes" : "—",
          ])}
        />
      </Card>

      {snap.demo && (
        <Card className="demo-only">
          <SectionTitle eyebrow="Demo" title="Demonstration aggregates" subtitle="Synthetic values tagged DEMO." />
          <div className="grid md:grid-cols-4 gap-3 text-sm">
            <div><div className="text-muted text-xs">Price-to-income</div><div className="tnum font-medium">{fmtNumber(snap.demo.priceToIncome, 2)}</div></div>
            <div><div className="text-muted text-xs">Registrations</div><div className="tnum font-medium">{fmtNumber(snap.demo.registrations, 0)}</div></div>
            <div><div className="text-muted text-xs">New launches</div><div className="tnum font-medium">{fmtNumber(snap.demo.newLaunches, 0)}</div></div>
            <div><div className="text-muted text-xs">Supply (months)</div><div className="tnum font-medium">{fmtNumber(snap.demo.supplyMonths, 1)}</div></div>
          </div>
        </Card>
      )}

      {insights.length > 0 && (
        <div className="space-y-3">
          <SectionTitle eyebrow="Insights" title="Observations" />
          {insights.map((ins) => (
            <Card key={ins.id}>
              <div className="flex items-center gap-2 mb-1"><TagPill tag={ins.tag} /><span className="text-xs text-muted">{ins.period}</span></div>
              <div className="font-serif">{ins.observation}</div>
              <p className="text-sm text-muted mt-1">{ins.detail}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
