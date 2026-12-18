import { notFound } from "next/navigation";
import Link from "next/link";
import { data, getCity, getSnapshot, resolvePeriod, localitiesOfCity } from "@/lib/data";
import { cityInsights } from "@/lib/insights";
import { fmtPct, fmtPsf, fmtIndex, fmtNumber } from "@/lib/format";
import { Card, SectionTitle, TagPill, EmptyState, DemoBanner, DataTable } from "@/components/ui";
import { LineChartCard, BarChartCard } from "@/components/charts";
import MapView from "@/components/map";

export default async function CityPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ period?: string; locality?: string }> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const city = getCity(slug);
  if (!city) notFound();
  const period = resolvePeriod(sp);
  const snap = getSnapshot(city, period);
  const locs = localitiesOfCity(city.id);
  const insights = cityInsights(data, city, period);

  const rbiSeries = city.rbiSeries.map((p) => ({ date: p.date.slice(0, 7), value: p.value }));
  const nhbSeries = city.nhb2025Series.map((p) => ({ date: p.date.slice(0, 7), value: p.value }));

  return (
    <div className="space-y-6">
      <div>
        <div className="label text-muted mb-1">{city.stateName} · {city.region}</div>
        <h1 className="font-serif text-display-md">{city.name}</h1>
        <div className="flex flex-wrap gap-2 mt-2">
          {city.coverage.rbi && <TagPill tag="official" />}
          {city.coverage.nhb && <TagPill tag="official" />}
          {city.coverage.rental && <TagPill tag="supplementary" />}
          {city.coverage.demo && <TagPill tag="demo" />}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <div className="label text-muted">RBI HPI</div>
          <div className="font-serif text-2xl tnum mt-1">{snap.rbi ? fmtIndex(snap.rbi.value) : "—"}</div>
          <div className="text-xs mt-1">{snap.rbi ? `${fmtPct(snap.rbi.yoy)} YoY · ${fmtPct(snap.rbi.qoq)} QoQ` : "No RBI series"}</div>
          <TagPill tag="official" />
        </Card>
        <Card>
          <div className="label text-muted">NHB RESIDEX</div>
          <div className="font-serif text-2xl tnum mt-1">{snap.nhb ? fmtIndex(snap.nhb.value) : "—"}</div>
          <div className="text-xs mt-1">{snap.nhb ? `${fmtPct(snap.nhb.yoy)} YoY · ${fmtPct(snap.nhb.qoq)} QoQ` : "No NHB series"}</div>
          <TagPill tag="official" />
        </Card>
        <Card>
          <div className="label text-muted">Price / sq ft</div>
          <div className="font-serif text-2xl tnum mt-1">{fmtPsf(snap.pricePsf.value)}</div>
          <div className="text-xs mt-1">{snap.pricePsf.date ?? "No date"}</div>
          <TagPill tag={snap.pricePsf.tag} />
        </Card>
        <Card>
          <div className="label text-muted">Gross yield</div>
          <div className="font-serif text-2xl tnum mt-1">{city.rental ? `${city.rental.grossYield.toFixed(2)}%` : "—"}</div>
          <div className="text-xs mt-1">{city.rental ? "Magicbricks JFM'26" : "No rental data"}</div>
          {city.rental && <TagPill tag="supplementary" />}
        </Card>
      </div>

      {/* Price series */}
      {rbiSeries.length > 0 && (
        <Card>
          <SectionTitle eyebrow="RBI" title="Transaction price index" subtitle="Base 2022-23 = 100." />
          <LineChartCard data={rbiSeries} xKey="date" series={[{ key: "value", name: "RBI HPI", color: "rgb(23 107 80)" }]} />
        </Card>
      )}
      {nhbSeries.length > 0 && (
        <Card>
          <SectionTitle eyebrow="NHB" title="Assessment price index" subtitle="Base 2024-25 = 100." />
          <LineChartCard data={nhbSeries} xKey="date" series={[{ key: "value", name: "NHB RESIDEX", color: "rgb(155 105 34)" }]} />
        </Card>
      )}

      {/* Rental */}
      {city.rental && (
        <Card>
          <SectionTitle eyebrow="Rental" title="Asking rent intelligence" subtitle="Magicbricks listing-based, supplementary." />
          <div className="grid md:grid-cols-4 gap-3 text-sm">
            <div><div className="text-muted text-xs">Rent QoQ</div><div className="tnum font-medium">{fmtPct(city.rental.rentQoQ)}</div></div>
            <div><div className="text-muted text-xs">Rent YoY</div><div className="tnum font-medium">{fmtPct(city.rental.rentYoy)}</div></div>
            <div><div className="text-muted text-xs">Demand YoY</div><div className="tnum font-medium">{fmtPct(city.rental.demandYoy)}</div></div>
            <div><div className="text-muted text-xs">Supply YoY</div><div className="tnum font-medium">{fmtPct(city.rental.supplyYoy)}</div></div>
          </div>
        </Card>
      )}

      {/* Demo snapshot */}
      {snap.demo && (
        <Card className="demo-only">
          <SectionTitle eyebrow="Demo" title="Demonstration market activity" subtitle="Synthetic values tagged DEMO." />
          <DemoBanner />
          <div className="grid md:grid-cols-4 gap-3 text-sm mt-3">
            <div><div className="text-muted text-xs">Registrations</div><div className="tnum font-medium">{fmtNumber(snap.demo.registrations, 0)}</div></div>
            <div><div className="text-muted text-xs">New launches</div><div className="tnum font-medium">{fmtNumber(snap.demo.newLaunches, 0)}</div></div>
            <div><div className="text-muted text-xs">Construction YoY</div><div className="tnum font-medium">{fmtPct(snap.demo.constructionYoy)}</div></div>
            <div><div className="text-muted text-xs">Supply (months)</div><div className="tnum font-medium">{fmtNumber(snap.demo.supplyMonths, 1)}</div></div>
            <div><div className="text-muted text-xs">Household income</div><div className="tnum font-medium">₹{fmtNumber(snap.demo.householdIncome, 0)}/mo</div></div>
            <div><div className="text-muted text-xs">Price-to-income</div><div className="tnum font-medium">{fmtNumber(snap.demo.priceToIncome, 2)}</div></div>
            <div><div className="text-muted text-xs">Guidance value</div><div className="tnum font-medium">{fmtPsf(snap.demo.guidancePsf)}</div></div>
            <div><div className="text-muted text-xs">Guidance date</div><div className="font-medium">{snap.demo.guidanceDate}</div></div>
          </div>
        </Card>
      )}

      {/* Localities */}
      {locs.length > 0 && (
        <Card id="localities">
          <SectionTitle eyebrow="Demo" title="Demonstration localities" subtitle="Synthetic locality prices, rents and guidance values tagged DEMO." />
          <DemoBanner />
          <DataTable
            headers={["Locality", "Price/sq ft", "Rent/sq ft/mo", "Gross yield", "Price YoY"]}
            rows={locs.map((l) => [
              l.name,
              fmtPsf(l.pricePsf),
              `₹${l.rentPsfMonth}`,
              `${l.grossYield.toFixed(2)}%`,
              fmtPct(l.priceYoy),
            ])}
          />
        </Card>
      )}

      {/* Insights */}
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
