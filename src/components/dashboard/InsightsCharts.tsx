"use client";

import { useMemo } from "react";
import type { District, Institution, Programme } from "@/types/database";
import { formatInr } from "@/lib/utils/format";
import {
  computeMonthlyRevenueTrend,
  computeRegionSummaries,
} from "@/lib/utils/kpi";

interface InsightsChartsProps {
  districts: District[];
  institutions: Institution[];
  programmes: Programme[];
}

export function InsightsCharts({
  districts,
  institutions,
  programmes,
}: InsightsChartsProps) {
  // 1. Top 8 Districts by Institution Count
  const topDistricts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const i of institutions) {
      counts.set(i.district_id, (counts.get(i.district_id) ?? 0) + 1);
    }
    return districts
      .map((d) => ({ name: d.name, count: counts.get(d.id) ?? 0 }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [districts, institutions]);

  const maxDistCount = Math.max(1, ...topDistricts.map((d) => d.count));

  // 2. Pipeline Maturity Donut Segments
  const donutSegments = useMemo(() => {
    const notContacted = institutions.filter((i) => i.pipeline_stage === 1).length;
    const contacted = institutions.filter((i) => i.pipeline_stage === 2).length;
    const discussion = institutions.filter(
      (i) => i.pipeline_stage >= 3 && i.pipeline_stage <= 6
    ).length;
    const mouSigned = institutions.filter(
      (i) => i.pipeline_stage >= 7 || i.mou_status === "signed"
    ).length;

    const raw = [
      { label: "Not Contacted", count: notContacted, color: "#94A3B8" },
      { label: "Contacted", count: contacted, color: "#0284C7" },
      { label: "In Discussion", count: discussion, color: "#D97706" },
      { label: "MoU Signed / Active", count: mouSigned, color: "#14532D" },
    ];
    const total = Math.max(1, institutions.length);
    let offset = 0;
    const circumference = 2 * Math.PI * 42;

    return {
      total: institutions.length,
      circumference,
      arcs: raw.map((seg) => {
        const pct = seg.count / total;
        const dash = pct * circumference;
        const currentOffset = offset;
        offset += dash;
        return {
          ...seg,
          pct: Math.round(pct * 100),
          dash,
          offset: -currentOffset,
        };
      }),
    };
  }, [institutions]);

  // 3. Regional Summaries
  const regions = useMemo(
    () => computeRegionSummaries(districts, institutions, programmes),
    [districts, institutions, programmes]
  );
  const maxRegInst = Math.max(1, ...regions.map((r) => r.institutions));

  // 4. Programmes by Category
  const categoryStats = useMemo(() => {
    const categories = [
      "Workshop",
      "Bootcamp",
      "FDP",
      "CoE Lab",
      "Hackathon",
      "Internship",
    ] as const;
    return categories.map((cat) => {
      const matching = programmes.filter(
        (p) => p.category === cat && p.status !== "cancelled"
      );
      return {
        category: cat,
        count: matching.length,
        students: matching.reduce((s, p) => s + p.students_count, 0),
        revenue: matching.reduce((s, p) => s + Number(p.invoiced_inr || 0), 0),
      };
    });
  }, [programmes]);

  const maxCatCount = Math.max(1, ...categoryStats.map((c) => c.count));

  // 5. 6-Month Invoiced vs Collected Revenue Trend
  const monthlyTrend = useMemo(
    () => computeMonthlyRevenueTrend(programmes),
    [programmes]
  );
  const maxMonthRev = Math.max(
    1,
    ...monthlyTrend.map((m) => Math.max(m.invoicedInr, m.collectedInr))
  );

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Chart 1: Top Districts Bar Chart */}
      <div className="tk-glass-card rounded-xl p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            District-Wise Institutional Distribution
          </h2>
          <span className="text-[11px] text-slate-500">Top 8 hubs</span>
        </div>
        <div className="mt-3 space-y-2.5">
          {topDistricts.map((d) => {
            const widthPct = Math.round((d.count / maxDistCount) * 100);
            return (
              <div key={d.name} className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium text-slate-700">{d.name}</span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {d.count} colleges
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/70">
                  <div
                    className="h-full rounded-full bg-emerald-800 transition-all duration-500"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Chart 2: Pipeline Progression Donut Chart */}
      <div className="tk-glass-card rounded-xl p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Pipeline Maturity Breakdown
          </h2>
          <span className="text-[11px] tabular-nums text-slate-500">
            {donutSegments.total} total colleges
          </span>
        </div>

        <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
          <div className="relative h-36 w-36 shrink-0">
            <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
              <circle
                cx="55"
                cy="55"
                r="42"
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="14"
              />
              {donutSegments.arcs.map(
                (arc) =>
                  arc.count > 0 && (
                    <circle
                      key={arc.label}
                      cx="55"
                      cy="55"
                      r="42"
                      fill="none"
                      stroke={arc.color}
                      strokeWidth="14"
                      strokeDasharray={`${arc.dash} ${donutSegments.circumference}`}
                      strokeDashoffset={arc.offset}
                    />
                  )
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xl font-bold tabular-nums text-slate-900">
                {donutSegments.total}
              </span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Colleges
              </span>
            </div>
          </div>

          <div className="w-full flex-1 space-y-2 text-xs">
            {donutSegments.arcs.map((arc) => (
              <div
                key={arc.label}
                className="flex items-center justify-between rounded-lg bg-white/60 px-2.5 py-1.5"
              >
                <span className="flex items-center gap-2 font-medium text-slate-700">
                  <span
                    className="h-2.5 w-2.5 rounded-xs"
                    style={{ backgroundColor: arc.color }}
                  />
                  {arc.label}
                </span>
                <span className="font-semibold tabular-nums text-slate-900">
                  {arc.count} ({arc.pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Chart 3: Regional Coverage & Colleges Bar Graph */}
      <div className="tk-glass-card rounded-xl p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Regional Expansion Graph
          </h2>
          <span className="text-[11px] text-slate-500">5 TN Zones</span>
        </div>
        <div className="mt-4 grid grid-cols-5 items-end gap-2 h-40 pt-4">
          {regions.map((r) => {
            const barH = Math.max(10, Math.round((r.institutions / maxRegInst) * 100));
            return (
              <div
                key={r.region}
                className="flex h-full flex-col items-center justify-end gap-1.5"
              >
                <span className="text-[11px] font-bold tabular-nums text-slate-800">
                  {r.institutions}
                </span>
                <div className="flex w-full max-w-[36px] flex-1 items-end rounded-md bg-slate-200/60 p-0.5">
                  <div
                    className="w-full rounded bg-emerald-900 transition-all duration-500"
                    style={{ height: `${barH}%` }}
                  />
                </div>
                <span className="text-[10px] font-medium text-slate-600">
                  {r.region}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Chart 4: Programmes & Opportunities by Category */}
      <div className="tk-glass-card rounded-xl p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Programmes &amp; Revenue by Category
          </h2>
          <span className="text-[11px] text-slate-500">Active batches</span>
        </div>
        <div className="mt-3 space-y-2.5">
          {categoryStats.map((cat) => {
            const pct = Math.round((cat.count / maxCatCount) * 100);
            return (
              <div key={cat.category} className="space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">
                    {cat.category}
                  </span>
                  <span className="tabular-nums text-slate-600">
                    <strong className="text-slate-900">{cat.count}</strong> batches •{" "}
                    {cat.students} students •{" "}
                    <strong className="text-emerald-800">
                      {formatInr(cat.revenue)}
                    </strong>
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                  <div
                    className="h-full rounded-full bg-emerald-700 transition-all duration-500"
                    style={{ width: `${cat.count > 0 ? Math.max(8, pct) : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Chart 5: Monthly Invoiced vs Collected Revenue Trend */}
      <div className="tk-glass-card rounded-xl p-4 lg:col-span-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Monthly Revenue &amp; Collection Trend
          </h2>
          <div className="flex items-center gap-3 text-[11px] text-slate-600">
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
              Invoiced
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-800" />
              Collected
            </span>
          </div>
        </div>
        {monthlyTrend.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500">
            Schedule programmes with invoiced/collected amounts to view monthly revenue trends.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-6">
            {monthlyTrend.map((m) => {
              const invH = Math.max(8, Math.round((m.invoicedInr / maxMonthRev) * 100));
              const colH = Math.max(8, Math.round((m.collectedInr / maxMonthRev) * 100));
              return (
                <div key={m.month} className="flex flex-col items-center gap-1.5">
                  <div className="flex h-28 w-full items-end justify-center gap-1.5 rounded-lg bg-slate-100/80 p-2">
                    <div
                      title={`Invoiced: ${formatInr(m.invoicedInr)}`}
                      className="w-4 rounded-t bg-amber-500"
                      style={{ height: `${invH}%` }}
                    />
                    <div
                      title={`Collected: ${formatInr(m.collectedInr)}`}
                      className="w-4 rounded-t bg-emerald-800"
                      style={{ height: `${colH}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-medium tabular-nums text-slate-700">
                    {m.month}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
