"use client";

import { cn } from "@/lib/format";
import { Tag } from "lucide-react";

export function Card({ children, className = "", id }: { children: React.ReactNode; className?: string; id?: string }) {
  return <div id={id} className={`surface-card p-5 ${className}`}>{children}</div>;
}

export function SectionTitle({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <div className="mb-5">
      {eyebrow && <div className="label text-muted mb-1">{eyebrow}</div>}
      <h2 className="font-serif text-display-sm text-balance">{title}</h2>
      {subtitle && <p className="text-sm text-muted mt-1.5 max-w-3xl">{subtitle}</p>}
    </div>
  );
}

export function Badge({ children, tone = "default" }: { children: React.ReactNode; tone?: "default" | "demo" | "official" | "supp" | "accent" | "warn" }) {
  const cls = {
    default: "bg-raised text-muted",
    demo: "bg-warn/10 text-warn border border-warn/20",
    official: "bg-accent-soft text-accent",
    supp: "bg-charcoal/5 text-charcoal",
    accent: "bg-accent text-charcoal-ink",
    warn: "bg-warn/10 text-warn",
  }[tone];
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wide ${cls}`}>{children}</span>;
}

export function TagPill({ tag }: { tag: string }) {
  const t = tag.toLowerCase();
  const tone = t === "demo" ? "demo" : t === "official" ? "official" : t === "supplementary" ? "supp" : "default";
  const label = t === "demo" ? "DEMO" : t === "supplementary" ? "SUPPLEMENTARY" : t.toUpperCase();
  return <Badge tone={tone as any}>{label}</Badge>;
}

export function KpiCard({ label, value, change, changeLabel, tag, secondary }: { label: string; value: string; change?: number | null; changeLabel?: string; tag?: string; secondary?: string }) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-2">
        <div className="label text-muted">{label}</div>
        {tag && <TagPill tag={tag} />}
      </div>
      <div className="mt-2 font-serif text-3xl tnum">{value}</div>
      {change !== undefined && change !== null && (
        <div className={`text-sm mt-1 ${change > 0 ? "text-pos" : change < 0 ? "text-neg" : "text-muted"}`}>
          {change > 0 ? "+" : ""}{change.toFixed(1)}% {changeLabel ?? ""}
        </div>
      )}
      {secondary && <div className="text-xs text-muted mt-2">{secondary}</div>}
    </Card>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <Card className="text-center py-10">
      <div className="font-serif text-lg">{title}</div>
      <p className="text-sm text-muted mt-2 max-w-md mx-auto">{body}</p>
    </Card>
  );
}

export function Unavailable({ title = "Not available", body }: { title?: string; body: string }) {
  return (
    <div className="border border-dashed border-line/20 rounded-lg p-5 text-center">
      <div className="text-sm font-medium text-muted">{title}</div>
      <p className="text-xs text-muted mt-1">{body}</p>
    </div>
  );
}

export function SourceChip({ sourceId }: { sourceId: string }) {
  // lazy import to avoid circular
  return <span className="text-[10px] text-muted font-mono">{sourceId}</span>;
}

export function DemoBanner() {
  return (
    <div className="demo-only rounded-lg border border-warn/30 bg-warn/5 px-4 py-2.5 text-xs text-warn flex items-center gap-2">
      <Tag size={12} />
      <span>Demonstration data: synthetic sample values tagged <span className="font-mono">DEMO</span>. Not official statistics.</span>
    </div>
  );
}

export function DataTable({ headers, rows }: { headers: string[]; rows: (string | number | React.ReactNode)[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm data-table">
        <thead>
          <tr className="border-b border-line/10">
            {headers.map((h, i) => (
              <th key={i} className="text-left py-2 px-3 label text-muted font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line/5 hover:bg-raised/50">
              {r.map((c, j) => (
                <td key={j} className="py-2.5 px-3">{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
