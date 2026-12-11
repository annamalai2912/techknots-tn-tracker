"use client";

import { useMemo, useState } from "react";
import { Download, SlidersHorizontal, ArrowUpRight, Loader2, Printer } from "lucide-react";
import type {
  District,
  ExpansionTarget,
  FollowUp,
  Institution,
  Profile,
  UserRole,
} from "@/types/database";
import { DISTRICT_STATUS_META } from "@/lib/constants/districts";
import { buildCsv, formatInr } from "@/lib/utils/format";
import {
  computeCoordinatorLeaderboard,
  computeDistrictPerformance,
} from "@/lib/utils/kpi";
import type { TargetInput } from "@/lib/validators/institution";

interface PerformanceViewProps {
  districts: District[];
  institutions: Institution[];
  profiles?: Profile[];
  followUps?: FollowUp[];
  target: ExpansionTarget | null;
  userRole: UserRole;
  onOpenDistrict: (districtId: string) => void;
  onSaveTarget: (input: TargetInput) => Promise<{ ok: boolean; error?: string }>;
}

export function PerformanceView({
  districts,
  institutions,
  profiles = [],
  followUps = [],
  target,
  userRole,
  onOpenDistrict,
  onSaveTarget,
}: PerformanceViewProps) {
  const [editingTargets, setEditingTargets] = useState(false);
  const [targetDistricts, setTargetDistricts] = useState(
    String(target?.target_districts ?? 38)
  );
  const [targetMous, setTargetMous] = useState(
    String(target?.target_mous ?? 50)
  );
  const [targetCoes, setTargetCoes] = useState(
    String(target?.target_coes ?? 2)
  );
  const [targetValue, setTargetValue] = useState(
    String(target?.target_value_inr ?? 5000000)
  );
  const [saving, setSaving] = useState(false);

  const isAdmin = userRole === "admin";
  const rows = useMemo(
    () => computeDistrictPerformance(districts, institutions),
    [districts, institutions]
  );

  const maturityBars = useMemo(() => {
    const p4 = institutions.filter((i) => i.pipeline_stage === 1).length;
    const p3 = institutions.filter(
      (i) => i.pipeline_stage >= 2 && i.pipeline_stage <= 3
    ).length;
    const p2 = institutions.filter(
      (i) => i.pipeline_stage >= 4 && i.pipeline_stage <= 6
    ).length;
    const p1 = institutions.filter((i) => i.pipeline_stage >= 7).length;
    const max = Math.max(1, p4, p3, p2, p1);
    return [
      { label: "P4 (Early Outreach)", count: p4, color: "bg-slate-400", pct: Math.round((p4 / max) * 100) },
      { label: "P3 (Nurturing)", count: p3, color: "bg-sky-600", pct: Math.round((p3 / max) * 100) },
      { label: "P2 (Warm Discussion)", count: p2, color: "bg-amber-600", pct: Math.round((p2 / max) * 100) },
      { label: "P1 (MoU Signed / Active)", count: p1, color: "bg-emerald-800", pct: Math.round((p1 / max) * 100) },
    ];
  }, [institutions]);

  const staffPerf = useMemo(
    () => computeCoordinatorLeaderboard(profiles, institutions, followUps),
    [profiles, institutions, followUps]
  );

  function handleExportCsv() {
    const headers = [
      "#",
      "District",
      "Region",
      "District Status",
      "Institutions",
      "Signed MoUs",
      "Ongoing Discussions",
      "CoEs",
      "Est. Value (INR)",
    ];
    const data = rows.map((r, idx) => [
      idx + 1,
      r.district.name,
      r.district.region,
      DISTRICT_STATUS_META[r.district.status].label,
      r.institutionCount,
      r.signedMous,
      r.ongoingDiscussions,
      r.coes,
      r.estValueInr,
    ]);
    const csv = buildCsv(headers, data);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `techknots-district-performance-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleTargetSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!target) return;
    setSaving(true);
    try {
      const res = await onSaveTarget({
        id: target.id,
        target_districts: Number(targetDistricts) || 38,
        target_mous: Number(targetMous) || 50,
        target_coes: Number(targetCoes) || 2,
        target_value_inr: Number(targetValue) || 0,
      });
      if (res.ok) setEditingTargets(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            District-Wise Expansion Performance ({target?.fiscal_year ?? "FY 2026-27"})
          </h2>
          <p className="text-xs text-slate-500">
            Aggregated institutional counts, MoUs, Centres of Excellence, and estimated value across all 38 districts
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin && target && (
            <button
              type="button"
              onClick={() => setEditingTargets((v) => !v)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Configure Targets
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-900 px-3 text-xs font-medium text-white hover:bg-emerald-800"
          >
            <Download className="h-3.5 w-3.5" />
            Download Report (CSV)
          </button>
        </div>
      </div>

      {editingTargets && isAdmin && target && (
        <form
          onSubmit={handleTargetSubmit}
          className="grid grid-cols-1 gap-3 rounded-lg border border-emerald-200 bg-emerald-50/40 p-4 sm:grid-cols-5"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Target Districts
            </label>
            <input
              type="number"
              min={1}
              max={38}
              value={targetDistricts}
              onChange={(e) => setTargetDistricts(e.target.value)}
              className="h-8 w-full rounded border border-slate-300 bg-white px-2.5 text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Target MoUs
            </label>
            <input
              type="number"
              min={1}
              value={targetMous}
              onChange={(e) => setTargetMous(e.target.value)}
              className="h-8 w-full rounded border border-slate-300 bg-white px-2.5 text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Target CoEs
            </label>
            <input
              type="number"
              min={0}
              value={targetCoes}
              onChange={(e) => setTargetCoes(e.target.value)}
              className="h-8 w-full rounded border border-slate-300 bg-white px-2.5 text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Target Value (₹ INR)
            </label>
            <input
              type="number"
              min={0}
              step={50000}
              value={targetValue}
              onChange={(e) => setTargetValue(e.target.value)}
              className="h-8 w-full rounded border border-slate-300 bg-white px-2.5 text-xs tabular-nums"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded bg-emerald-900 px-3 text-xs font-medium text-white hover:bg-emerald-800"
            >
              {saving && <Loader2 className="h-3 w-3 animate-spin" />}
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditingTargets(false)}
              className="h-8 rounded border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Executive Analytics: Maturity Funnel + Staff Performance */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="tk-glass-card rounded-xl p-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Pipeline Maturity Funnel
          </h3>
          <p className="text-[11px] text-slate-500">
            Progression from Early Outreach (P4) to Signed Partnerships (P1)
          </p>
          <div className="mt-3 space-y-2.5">
            {maturityBars.map((b) => (
              <div key={b.label} className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium text-slate-700">{b.label}</span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {b.count}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                  <div
                    className={`h-full rounded-full ${b.color}`}
                    style={{ width: `${b.count > 0 ? Math.max(6, b.pct) : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="tk-glass-card rounded-xl p-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Business Development Staff Performance
          </h3>
          <p className="text-[11px] text-slate-500">
            Assigned colleges, MoU conversions, and pending follow-ups per team member
          </p>
          <div className="mt-3 space-y-2">
            {staffPerf.slice(0, 4).map((s) => (
              <div
                key={s.profile.id}
                className="flex items-center justify-between rounded-lg border border-slate-200/70 bg-white/70 px-3 py-2 text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-900">
                    {s.profile.full_name}
                  </div>
                  <div className="text-[10px] capitalize text-slate-500">
                    {s.profile.role}
                  </div>
                </div>
                <div className="flex items-center gap-4 text-right tabular-nums">
                  <div>
                    <div className="text-[10px] text-slate-500">Assigned</div>
                    <div className="font-bold text-slate-900">
                      {s.assignedInstitutions}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">MoUs</div>
                    <div className="font-bold text-emerald-800">
                      {s.signedMous}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-2.5 md:hidden">
        {rows.map((row, idx) => {
          const meta = DISTRICT_STATUS_META[row.district.status];
          return (
            <div
              key={row.district.id}
              className="tk-glass-card rounded-xl p-3.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="mr-1.5 text-slate-400 tabular-nums">
                    #{idx + 1}
                  </span>
                  <span className="font-semibold text-slate-900">
                    {row.district.name}
                  </span>
                  <span className="ml-1.5 text-[11px] text-slate-500">
                    ({row.district.region})
                  </span>
                </div>
                <span
                  className={`rounded px-2 py-0.5 text-[11px] font-medium ${meta.badgeBg} ${meta.badgeText}`}
                >
                  {meta.label}
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-4 gap-2 rounded-lg bg-slate-50 p-2 text-center text-[11px] tabular-nums">
                <div>
                  <div className="text-slate-500">Inst.</div>
                  <div className="font-semibold text-slate-900">
                    {row.institutionCount}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">MoUs</div>
                  <div className="font-semibold text-emerald-800">
                    {row.signedMous}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">CoEs</div>
                  <div className="font-semibold text-slate-900">{row.coes}</div>
                </div>
                <div>
                  <div className="text-slate-500">Value</div>
                  <div className="truncate font-semibold text-slate-900">
                    {formatInr(row.estValueInr)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenDistrict(row.district.id)}
                className="mt-2.5 flex h-8 w-full items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
              >
                Open District
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto rounded-lg border border-slate-200 bg-white md:block">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-2.5 w-10">#</th>
              <th className="px-4 py-2.5">District</th>
              <th className="px-4 py-2.5">Region</th>
              <th className="px-4 py-2.5">MoU Status</th>
              <th className="px-4 py-2.5 text-right">Institutions</th>
              <th className="px-4 py-2.5 text-right">Signed MoUs</th>
              <th className="px-4 py-2.5 text-right">Discussions</th>
              <th className="px-4 py-2.5 text-right">CoEs</th>
              <th className="px-4 py-2.5 text-right">Est. Value (INR)</th>
              <th className="px-4 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, idx) => {
              const meta = DISTRICT_STATUS_META[row.district.status];
              return (
                <tr key={row.district.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 tabular-nums text-slate-400">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-slate-900">
                    {row.district.name}
                  </td>
                  <td className="px-4 py-2.5 text-slate-500">
                    {row.district.region}
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] font-medium ${meta.badgeBg} ${meta.badgeText}`}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: meta.fillColor }}
                      />
                      {meta.label}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                    {row.institutionCount}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums font-medium text-emerald-900">
                    {row.signedMous}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                    {row.ongoingDiscussions}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                    {row.coes}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums font-medium text-slate-800">
                    {formatInr(row.estValueInr)}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenDistrict(row.district.id)}
                      className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Open
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
