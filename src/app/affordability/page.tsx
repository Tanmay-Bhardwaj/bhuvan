"use client";

import { useState, useMemo } from "react";
import { data } from "@/lib/data";
import { fmtINR, fmtPsf, fmtNumber } from "@/lib/format";
import { Card, SectionTitle, TagPill } from "@/components/ui";

export default function AffordabilityPage() {
  const [price, setPrice] = useState(5000000);
  const [down, setDown] = useState(20);
  const [rate, setRate] = useState(8.5);
  const [tenure, setTenure] = useState(20);
  const [income, setIncome] = useState(100000);

  const emi = useMemo(() => {
    const principal = price * (1 - down / 100);
    const r = rate / 12 / 100;
    const n = tenure * 12;
    if (r === 0) return principal / n;
    return (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  }, [price, down, rate, tenure]);

  const totalInterest = emi * tenure * 12 - price * (1 - down / 100);
  const ratio = (emi / income) * 100;

  const demoCities = data.cities.filter((c) => c.coverage.demo).map((c) => {
    const snap = c.snapshots[data.meta.defaultPeriod];
    return { name: c.name, pti: snap?.demo?.priceToIncome ?? null, income: snap?.demo?.householdIncome ?? null, pricePsf: snap?.demo?.pricePsfUsed ?? null };
  });

  return (
    <div className="space-y-6">
      <SectionTitle eyebrow="Affordability" title="Affordability Intelligence" subtitle="Price-to-income ratios and an EMI calculator. Demonstration values tagged DEMO." />
      <TagPill tag="demo" />

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <SectionTitle eyebrow="EMI calculator" title="Monthly payment" />
          <div className="space-y-3">
            <label className="block text-xs text-muted">Property price (₹)
              <input type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} className="mt-1 w-full px-3 py-2 rounded-lg bg-raised border border-line/10 text-sm" />
            </label>
            <label className="block text-xs text-muted">Down payment (%)
              <input type="number" value={down} onChange={(e) => setDown(Number(e.target.value))} className="mt-1 w-full px-3 py-2 rounded-lg bg-raised border border-line/10 text-sm" />
            </label>
            <label className="block text-xs text-muted">Interest rate (% p.a.)
              <input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="mt-1 w-full px-3 py-2 rounded-lg bg-raised border border-line/10 text-sm" />
            </label>
            <label className="block text-xs text-muted">Tenure (years)
              <input type="number" value={tenure} onChange={(e) => setTenure(Number(e.target.value))} className="mt-1 w-full px-3 py-2 rounded-lg bg-raised border border-line/10 text-sm" />
            </label>
            <label className="block text-xs text-muted">Monthly household income (₹)
              <input type="number" value={income} onChange={(e) => setIncome(Number(e.target.value))} className="mt-1 w-full px-3 py-2 rounded-lg bg-raised border border-line/10 text-sm" />
            </label>
          </div>
        </Card>
        <Card>
          <SectionTitle eyebrow="Result" title="Payment summary" />
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-muted">Monthly EMI</span><span className="tnum font-medium text-lg">{fmtINR(Math.round(emi))}</span></div>
            <div className="flex justify-between"><span className="text-muted">Total interest</span><span className="tnum font-medium">{fmtINR(Math.round(totalInterest))}</span></div>
            <div className="flex justify-between"><span className="text-muted">Loan amount</span><span className="tnum font-medium">{fmtINR(Math.round(price * (1 - down / 100)))}</span></div>
            <div className="flex justify-between"><span className="text-muted">EMI / income</span><span className={`tnum font-medium ${ratio > 40 ? "text-neg" : ratio > 30 ? "text-warn" : "text-pos"}`}>{ratio.toFixed(1)}%</span></div>
            <div className="text-xs text-muted mt-2">Rule of thumb: EMI should stay below 30-40% of monthly household income.</div>
          </div>
        </Card>
      </div>

      <Card>
        <SectionTitle eyebrow="Demo" title="Price-to-income by city" subtitle="Demonstration household income and price-to-income ratios." />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line/10">
              <th className="text-left py-2 px-3 label text-muted">City</th>
              <th className="text-right py-2 px-3 label text-muted">Price-to-income</th>
              <th className="text-right py-2 px-3 label text-muted">Household income (₹/mo)</th>
              <th className="text-right py-2 px-3 label text-muted">Price used (₹/sq ft)</th>
            </tr></thead>
            <tbody>
              {demoCities.map((c) => (
                <tr key={c.name} className="border-b border-line/5">
                  <td className="py-2.5 px-3">{c.name}</td>
                  <td className="py-2.5 px-3 text-right tnum">{c.pti !== null ? c.pti.toFixed(2) : "—"}</td>
                  <td className="py-2.5 px-3 text-right tnum">{c.income !== null ? fmtNumber(c.income, 0) : "—"}</td>
                  <td className="py-2.5 px-3 text-right tnum">{c.pricePsf !== null ? fmtPsf(c.pricePsf) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
