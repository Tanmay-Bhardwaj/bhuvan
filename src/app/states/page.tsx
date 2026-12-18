import Link from "next/link";
import { data } from "@/lib/data";
import { fmtPct } from "@/lib/format";
import { Card, SectionTitle, Badge } from "@/components/ui";

export default function StatesIndex() {
  return (
    <div className="space-y-6">
      <SectionTitle eyebrow="States & UTs" title="State profiles" subtitle="36 states and union territories with available coverage." />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {data.states.map((s) => (
          <Link key={s.id} href={`/states/${s.slug}`}>
            <Card className="hover:shadow-lift transition">
              <div className="flex items-center justify-between">
                <div className="font-medium">{s.name}</div>
                <Badge tone={s.type === "Union Territory" ? "supp" : "default"}>{s.type === "Union Territory" ? "UT" : "State"}</Badge>
              </div>
              <div className="text-xs text-muted mt-1">{s.region} · {s.cityCount} cities · {s.officialPriceCityCount} with official prices</div>
              <div className="text-xs mt-2 tnum">
                RBI YoY {fmtPct(s.latest.rbi?.yoy ?? null)} · NHB YoY {fmtPct(s.latest.nhb?.yoy ?? null)}
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
