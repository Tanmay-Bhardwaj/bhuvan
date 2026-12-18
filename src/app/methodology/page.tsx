import { data } from "@/lib/data";
import { Card, SectionTitle, TagPill } from "@/components/ui";

export default function MethodologyPage() {
  return (
    <div className="space-y-6">
      <SectionTitle eyebrow="Methodology" title="Sources, definitions and limits" subtitle="How BHUVAN assembles and labels its data." />

      <Card>
        <SectionTitle eyebrow="Sources" title="Source registry" />
        <div className="space-y-3">
          {data.meta.sources.map((s) => (
            <div key={s.id} id={`source-${s.id}`} className="border-b border-line/5 pb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium">{s.shortName}</span>
                <TagPill tag={s.tag} />
                <span className="text-xs text-muted">Tier {s.tier}</span>
              </div>
              <div className="text-xs text-muted mt-1">{s.organisation} · {s.coverage}</div>
              <p className="text-sm mt-1">{s.methodology}</p>
              <a href={s.url} target="_blank" rel="noreferrer" className="text-xs text-accent hover:underline">{s.url}</a>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <SectionTitle eyebrow="Ingestion" title="Ingestion log" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line/10">
              <th className="text-left py-2 px-3 label text-muted">Source</th>
              <th className="text-left py-2 px-3 label text-muted">Status</th>
              <th className="text-right py-2 px-3 label text-muted">Records</th>
              <th className="text-left py-2 px-3 label text-muted">Coverage</th>
            </tr></thead>
            <tbody>
              {data.meta.ingestLog.map((r, i) => (
                <tr key={i} className="border-b border-line/5">
                  <td className="py-2.5 px-3">{r.source}</td>
                  <td className="py-2.5 px-3">{r.status}</td>
                  <td className="py-2.5 px-3 text-right tnum">{r.records ?? "—"}</td>
                  <td className="py-2.5 px-3 text-xs text-muted">{r.coverage}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <SectionTitle eyebrow="Glossary" title="Definitions" />
        <div className="space-y-2">
          {data.meta.glossary.map((g) => (
            <div key={g.term} id="glossary" className="border-b border-line/5 pb-2">
              <div className="font-medium text-sm">{g.term}</div>
              <p className="text-xs text-muted mt-0.5">{g.definition}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <SectionTitle eyebrow="Boundaries" title="Boundary note" />
        <p className="text-sm text-muted">{data.meta.boundaryNote}</p>
      </Card>

      <Card>
        <SectionTitle eyebrow="Monitored" title="Monitored sources" />
        <div className="space-y-2">
          {data.meta.monitoredSources.map((m, i) => (
            <div key={i} className="text-sm">
              <a href={m.url} target="_blank" rel="noreferrer" className="text-accent hover:underline">{m.name}</a>
              <div className="text-xs text-muted">{m.use} · {m.status}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <SectionTitle eyebrow="KPIs" title="National indicators" />
        <div className="space-y-2">
          {data.national.kpis.map((k) => (
            <div key={k.id} id="indicators" className="border-b border-line/5 pb-2">
              <div className="flex items-center gap-2">
                <span className="font-medium text-sm">{k.label}</span>
                <TagPill tag={k.tag} />
              </div>
              <div className="text-xs text-muted">{k.meaning}</div>
              <div className="text-xs text-muted">{k.tooltip}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
