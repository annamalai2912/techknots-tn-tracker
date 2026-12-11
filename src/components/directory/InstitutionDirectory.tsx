"use client";

import { useMemo, useState } from "react";
import { Download, Pencil, Trash2, Search, LayoutGrid, Table2 } from "lucide-react";
import type {
  CoeStatus,
  District,
  Institution,
  MouStatus,
  UserRole,
} from "@/types/database";
import {
  COE_STATUS_LABELS,
  MOU_STATUS_LABELS,
  PIPELINE_STAGES,
} from "@/lib/constants/districts";
import { buildCsv, formatDateShort, formatInr, isOverdue } from "@/lib/utils/format";

interface InstitutionDirectoryProps {
  districts: District[];
  institutions: Institution[];
  userRole: UserRole;
  onEditInstitution: (institution: Institution) => void;
  onDeleteInstitution: (id: string) => Promise<void>;
  onViewProfile?: (institution: Institution) => void;
  onMoveStage?: (id: string, stage: number) => Promise<void>;
}

export function InstitutionDirectory({
  districts,
  institutions,
  userRole,
  onEditInstitution,
  onDeleteInstitution,
  onViewProfile,
  onMoveStage,
}: InstitutionDirectoryProps) {
  const [search, setSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [mouFilter, setMouFilter] = useState<MouStatus | "all">("all");
  const [coeFilter, setCoeFilter] = useState<CoeStatus | "all">("all");
  const [viewMode, setViewMode] = useState<"table" | "cards">("cards");

  const canEdit = userRole === "admin" || userRole === "coordinator";
  const isAdmin = userRole === "admin";

  const districtMap = useMemo(
    () => new Map(districts.map((d) => [d.id, d.name])),
    [districts]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return institutions.filter((inst) => {
      if (districtFilter !== "all" && inst.district_id !== districtFilter)
        return false;
      if (mouFilter !== "all" && inst.mou_status !== mouFilter) return false;
      if (coeFilter !== "all" && inst.coe_status !== coeFilter) return false;
      if (q) {
        const distName = districtMap.get(inst.district_id)?.toLowerCase() ?? "";
        const match =
          inst.name.toLowerCase().includes(q) ||
          inst.contact_person.toLowerCase().includes(q) ||
          distName.includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [institutions, districtFilter, mouFilter, coeFilter, search, districtMap]);

  function handleExportCsv() {
    const headers = [
      "Institution",
      "Type",
      "District",
      "Contact Person",
      "Designation",
      "Mobile",
      "Email",
      "Pipeline Stage",
      "MoU Status",
      "CoE Status",
      "Est. Value (INR)",
      "Next Follow-up",
    ];
    const rows = filtered.map((inst) => [
      inst.name,
      inst.institution_type,
      districtMap.get(inst.district_id) ?? inst.district_id,
      inst.contact_person,
      inst.designation ?? "",
      inst.mobile ?? "",
      inst.email ?? "",
      PIPELINE_STAGES.find((s) => s.stage === inst.pipeline_stage)?.label ??
        inst.pipeline_stage,
      MOU_STATUS_LABELS[inst.mou_status],
      COE_STATUS_LABELS[inst.coe_status],
      inst.est_value_inr,
      inst.next_followup_date ?? "",
    ]);

    const csv = buildCsv(headers, rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `techknots-institutions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter directory..."
              className="h-8 w-52 rounded-md border border-slate-300 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-800 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by district"
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-700 focus:border-emerald-800 focus:outline-none"
          >
            <option value="all">All 38 Districts</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by MoU status"
            value={mouFilter}
            onChange={(e) => setMouFilter(e.target.value as MouStatus | "all")}
            className="h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-700 focus:border-emerald-800 focus:outline-none"
          >
            <option value="all">All MoU Statuses</option>
            {(Object.keys(MOU_STATUS_LABELS) as MouStatus[]).map((k) => (
              <option key={k} value={k}>
                {MOU_STATUS_LABELS[k]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by CoE status"
            value={coeFilter}
            onChange={(e) => setCoeFilter(e.target.value as CoeStatus | "all")}
            className="h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-700 focus:border-emerald-800 focus:outline-none"
          >
            <option value="all">All CoE Statuses</option>
            {(Object.keys(COE_STATUS_LABELS) as CoeStatus[]).map((k) => (
              <option key={k} value={k}>
                {COE_STATUS_LABELS[k]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              aria-label="Card grid view"
              className={`rounded-md p-1.5 ${
                viewMode === "cards"
                  ? "bg-emerald-900 text-white"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-label="Table view"
              className={`rounded-md p-1.5 ${
                viewMode === "table"
                  ? "bg-emerald-900 text-white"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV ({filtered.length})
          </button>
        </div>
      </div>

      {/* Card Grid View (Desktop when cards selected + Always on Mobile) */}
      <div
        className={
          viewMode === "cards"
            ? "grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3"
            : "divide-y divide-slate-100 md:hidden"
        }
      >
        {filtered.length === 0 ? (
          <div className="col-span-full px-4 py-10 text-center text-xs text-slate-500">
            No institutions match the current filters.
          </div>
        ) : (
          filtered.map((inst) => {
            const stageMeta = PIPELINE_STAGES.find(
              (s) => s.stage === inst.pipeline_stage
            );
            return (
              <div
                key={inst.id}
                className="tk-spatial-card flex flex-col justify-between space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 text-xs"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                      {inst.institution_type}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                        inst.mou_status === "signed"
                          ? "bg-emerald-50 text-emerald-900"
                          : inst.mou_status === "in_progress"
                          ? "bg-amber-50 text-amber-900"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {MOU_STATUS_LABELS[inst.mou_status]}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onViewProfile?.(inst)}
                    className="block text-left text-sm font-semibold leading-snug text-slate-900 hover:text-emerald-900"
                  >
                    {inst.name}
                    {inst.mou_expiry_date && isOverdue(inst.mou_expiry_date) && (
                      <span className="ml-1.5 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-800">
                        Expired
                      </span>
                    )}
                  </button>
                  <div className="text-[11px] text-slate-500">
                    {districtMap.get(inst.district_id) ?? inst.district_id} •{" "}
                    {inst.contact_person}
                  </div>
                  {inst.remarks && (
                    <div className="line-clamp-2 rounded-lg bg-slate-50 p-2 text-[11px] text-slate-600">
                      {inst.remarks}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="font-semibold tabular-nums text-slate-900">
                      {formatInr(inst.est_value_inr)}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-600">
                      Stage {inst.pipeline_stage} ({stageMeta?.shortLabel})
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {canEdit && onMoveStage && (
                      <select
                        aria-label={`Stage for ${inst.name}`}
                        value={inst.pipeline_stage}
                        onChange={(e) => onMoveStage(inst.id, Number(e.target.value))}
                        className="h-7 rounded border border-slate-200 bg-slate-50 px-1.5 text-[10px] text-slate-700"
                      >
                        {PIPELINE_STAGES.map((s) => (
                          <option key={s.stage} value={s.stage}>
                            S{s.stage}
                          </option>
                        ))}
                      </select>
                    )}
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => onEditInstitution(inst)}
                        className="rounded border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </button>
                    )}
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => onDeleteInstitution(inst.id)}
                        className="rounded border border-red-200 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table */}
      <div
        className={
          viewMode === "table" ? "hidden overflow-x-auto md:block" : "hidden"
        }
      >
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-2.5">Institution &amp; Type</th>
              <th className="px-4 py-2.5">District</th>
              <th className="px-4 py-2.5">Point of Contact</th>
              <th className="px-4 py-2.5">Pipeline Stage</th>
              <th className="px-4 py-2.5">MoU</th>
              <th className="px-4 py-2.5">CoE</th>
              <th className="px-4 py-2.5 text-right">Value</th>
              <th className="px-4 py-2.5">Next Follow-up</th>
              <th className="px-4 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  className="px-4 py-10 text-center text-xs text-slate-500"
                >
                  No institutions match the current filters.
                </td>
              </tr>
            ) : (
              filtered.map((inst) => {
                const stageMeta = PIPELINE_STAGES.find(
                  (s) => s.stage === inst.pipeline_stage
                );
                return (
                  <tr key={inst.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {inst.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {inst.institution_type}
                        {inst.department ? ` • ${inst.department}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {districtMap.get(inst.district_id) ?? inst.district_id}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800">{inst.contact_person}</div>
                      <div className="text-[11px] text-slate-500">
                        {inst.mobile ?? inst.email ?? "—"}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-block whitespace-nowrap rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {inst.pipeline_stage}. {stageMeta?.shortLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-[11px] font-medium ${
                          inst.mou_status === "signed"
                            ? "bg-emerald-50 text-emerald-900"
                            : inst.mou_status === "in_progress"
                            ? "bg-amber-50 text-amber-900"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {MOU_STATUS_LABELS[inst.mou_status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {COE_STATUS_LABELS[inst.coe_status]}
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-800">
                      {formatInr(inst.est_value_inr)}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-slate-600">
                      {formatDateShort(inst.next_followup_date)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => onEditInstitution(inst)}
                            aria-label={`Edit ${inst.name}`}
                            className="rounded p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => onDeleteInstitution(inst.id)}
                            aria-label={`Delete ${inst.name}`}
                            className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
