import Link from "next/link";
import { data } from "@/lib/data";
import { fmtPct } from "@/lib/format";
import { Card, SectionTitle, Badge } from "@/components/ui";

export default function CitiesIndex() {
  return (
    <div className="space-y-6">
      <SectionTitle eyebrow="Cities" title="City profiles" subtitle={`${data.cities.length} cities with varying official and demonstration coverage.`} />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {data.cities.map((c) => (
          <Link key={c.id} href={`/cities/${c.slug}`}>
            <Card className="hover:shadow-lift transition">
              <div className="flex items-center justify-between">
                <div className="font-medium">{c.name}</div>
                <Badge tone={c.coverage.rbi ? "official" : c.coverage.nhb ? "supp" : "default"}>{c.coverage.rbi ? "RBI+NHB" : c.coverage.nhb ? "NHB" : "No index"}</Badge>
              </div>
              <div className="text-xs text-muted mt-1">{c.stateName} · {c.region}</div>
              <div className="text-xs mt-2 tnum">
                {c.coverage.rbi && c.snapshots[data.meta.defaultPeriod]?.rbi?.yoy !== null && c.snapshots[data.meta.defaultPeriod]?.rbi?.yoy !== undefined
                  ? `RBI YoY ${fmtPct(c.snapshots[data.meta.defaultPeriod].rbi!.yoy)}`
                  : c.coverage.nhb ? "NHB only" : "No official series"}
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
