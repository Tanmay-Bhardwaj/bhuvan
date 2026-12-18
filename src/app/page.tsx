import { data, defaultPeriod } from "@/lib/data";
import { nationalInsights } from "@/lib/insights";
import { fmtIndex, fmtPct, fmtPsf } from "@/lib/format";
import { Card, SectionTitle, KpiCard, TagPill, DemoBanner } from "@/components/ui";
import { LineChartCard } from "@/components/charts";

export default function OverviewPage() {
  const period = defaultPeriod;
  const kpis = data.national.kpis;
  const rbi = data.national.rbiLatest;
  const nhb = data.national.nhbLatest;
  const insights = nationalInsights(data, period);
  const trend = data.national.longTrend.map((p) => ({ date: p.date.slice(0, 7), index: p.value, real: p.real }));

  return (
    <div className="space-y-8">
      <section>
        <div className="label text-muted mb-2">BHUVAN · India Residential Property Intelligence</div>
        <h1 className="font-serif text-display-lg text-balance max-w-4xl">
          Official price indices, transparently labelled.
        </h1>
        <p className="text-muted mt-3 max-w-2xl">
          RBI transaction-based HPI, NHB assessment-price RESIDEX, BIS long-run trend and supplementary Magicbricks rental data — with a clearly tagged demonstration sample for locality prices, rents, guidance values, activity and income.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <TagPill tag="official" /> <TagPill tag="supplementary" /> <TagPill tag="demo" /> <TagPill tag="derived" />
        </div>
      </section>

      <DemoBanner />

      <section>
        <SectionTitle eyebrow="National" title="Headline indicators" subtitle="Official national readings. Demonstration values are tagged separately." />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {kpis.slice(0, 4).map((k) => (
            <KpiCard key={k.id} label={k.label} value={k.display} change={k.change} changeLabel={k.changeUnit} tag={k.tag} secondary={k.secondary} />
          ))}
        </div>
      </section>

      <section className="grid md:grid-cols-2 gap-4">
        <Card>
          <SectionTitle eyebrow="RBI" title="All-India HPI" subtitle={`${rbi.period} · base ${rbi.baseYear}`} />
          <div className="flex items-baseline gap-3">
            <div className="font-serif text-4xl tnum">{fmtIndex(rbi.index)}</div>
            <div className="text-sm text-pos">{fmtPct(rbi.yoy)} YoY</div>
            <div className="text-sm text-muted">{fmtPct(rbi.qoq)} QoQ</div>
          </div>
          <div className="text-xs text-muted mt-2">{rbi.coverage}</div>
        </Card>
        <Card>
          <SectionTitle eyebrow="NHB" title="RESIDEX (50 cities)" subtitle={`${nhb.period} · base ${nhb.baseYear}`} />
          <div className="flex items-baseline gap-3">
            <div className="font-serif text-4xl tnum">{fmtIndex(nhb.index)}</div>
            <div className="text-sm text-pos">{fmtPct(nhb.yoy)} YoY</div>
            <div className="text-sm text-muted">{fmtPct(nhb.qoq)} QoQ</div>
          </div>
          <div className="text-xs text-muted mt-2">{nhb.coverage} · {nhb.note}</div>
        </Card>
      </section>

      <section>
        <SectionTitle eyebrow="Long run" title="BIS property price trend" subtitle="Nominal and real indices, India, 2010–2025." />
        <Card>
          <LineChartCard data={trend} xKey="date" series={[
            { key: "index", name: "Nominal", color: "rgb(23 107 80)" },
            { key: "real", name: "Real", color: "rgb(164 86 74)" },
          ]} />
        </Card>
      </section>

      <section>
        <SectionTitle eyebrow="Regions" title="Regional summary" subtitle="Median annual change across RBI-covered cities by region." />
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line/10">
                  <th className="text-left py-2 px-3 label text-muted">Region</th>
                  <th className="text-right py-2 px-3 label text-muted">States</th>
                  <th className="text-right py-2 px-3 label text-muted">RBI cities</th>
                  <th className="text-right py-2 px-3 label text-muted">Median YoY</th>
                </tr>
              </thead>
              <tbody>
                {data.national.regional.map((r) => (
                  <tr key={r.region} className="border-b border-line/5">
                    <td className="py-2.5 px-3 font-medium">{r.region}</td>
                    <td className="py-2.5 px-3 text-right tnum">{r.stateCount}</td>
                    <td className="py-2.5 px-3 text-right tnum">{r.rbiCityCount}</td>
                    <td className="py-2.5 px-3 text-right tnum">{fmtPct(r.medianYoy)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      <section>
        <SectionTitle eyebrow="Insights" title="What the data shows" subtitle="Derived observations, each labelled by source and tag." />
        <div className="grid md:grid-cols-2 gap-4">
          {insights.map((ins) => (
            <Card key={ins.id}>
              <div className="flex items-center gap-2 mb-2">
                <TagPill tag={ins.tag} />
                <span className="text-[10px] text-muted">{ins.period}</span>
              </div>
              <div className="font-serif text-lg leading-snug">{ins.observation}</div>
              <p className="text-sm text-muted mt-2">{ins.detail}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {ins.evidence.map((e) => (
                  <div key={e.label} className="text-xs">
                    <div className="text-muted">{e.label}</div>
                    <div className="tnum font-medium">{e.value}</div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
