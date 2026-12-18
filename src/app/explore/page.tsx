"use client";

import { useState, useMemo } from "react";
import { data } from "@/lib/data";
import { fmtPct } from "@/lib/format";
import { Card, SectionTitle } from "@/components/ui";
import MapView from "@/components/map";

type Layer = "rbi" | "nhb" | "price" | "rental" | "demo";

export default function ExplorePage() {
  const [layer, setLayer] = useState<Layer>("rbi");
  const [selected, setSelected] = useState<any>(null);

  const colorScale = (v: number) => {
    // simple green scale
    const t = Math.max(0, Math.min(1, (v + 5) / 15));
    const r = Math.round(230 - t * 200);
    const g = Math.round(240 - t * 60);
    const b = Math.round(230 - t * 180);
    return `rgb(${r},${g},${b})`;
  };

  const dataBySlug = useMemo(() => {
    const m: Record<string, number> = {};
    if (layer === "rbi") {
      for (const s of data.states) {
        const v = s.latest.rbi?.yoy;
        if (v !== null && v !== undefined) m[s.slug] = v;
      }
    } else if (layer === "nhb") {
      for (const s of data.states) {
        const v = s.latest.nhb?.yoy;
        if (v !== null && v !== undefined) m[s.slug] = v;
      }
    } else if (layer === "price") {
      for (const s of data.states) {
        const v = s.latest.pricePsf?.yoy;
        if (v !== null && v !== undefined) m[s.slug] = v;
      }
    }
    return m;
  }, [layer]);

  const geoUrl = "/geo/india-states.geojson";

  return (
    <div className="space-y-6">
      <SectionTitle eyebrow="Explore" title="India map" subtitle="State-level layers. District boundaries available as a file; city markers on city pages." />
      <div className="flex flex-wrap gap-2">
        {(["rbi", "nhb", "price", "rental", "demo"] as Layer[]).map((l) => (
          <button key={l} onClick={() => setLayer(l)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${layer === l ? "bg-accent text-charcoal-ink border-accent" : "bg-surface border-line/10 text-muted"}`}>
            {l.toUpperCase()}
          </button>
        ))}
      </div>
      <MapView geojsonUrl={geoUrl} dataBySlug={dataBySlug} colorScale={colorScale} onFeatureClick={setSelected} height="600px" />
      {selected && (
        <Card>
          <div className="font-serif text-lg">{selected.name}</div>
          <div className="text-sm text-muted mt-1">{selected.type} · {selected.region}</div>
          <div className="mt-2 text-xs">
            <a href={`/states/${selected.slug}`} className="text-accent underline">Open state profile →</a>
          </div>
        </Card>
      )}
      {layer === "rental" && <Card><p className="text-sm text-muted">Rental layer shows 13 cities; open Rental page for city detail.</p></Card>}
      {layer === "demo" && <Card><p className="text-sm text-muted">Demonstration localities are shown on city pages.</p></Card>}
    </div>
  );
}
