"use client";

import { useMemo, useState } from "react";
import { Plus, GripVertical, Calendar, ArrowLeft, ArrowRight, Trophy, Search } from "lucide-react";
import type { District, Institution, UserRole } from "@/types/database";
import { PIPELINE_STAGES } from "@/lib/constants/districts";
import { formatDateShort, formatInr } from "@/lib/utils/format";

interface KanbanBoardProps {
  districts: District[];
  institutions: Institution[];
  currentUserId?: string;
  userRole: UserRole;
  onAddInstitution: () => void;
  onEditInstitution: (institution: Institution) => void;
  onMoveStage: (institutionId: string, newStage: number) => Promise<void>;
}

export function KanbanBoard({
  districts,
  institutions,
  currentUserId,
  userRole,
  onAddInstitution,
  onEditInstitution,
  onMoveStage,
}: KanbanBoardProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<number | null>(null);
  const [tierFilter, setTierFilter] = useState<"all" | "p1" | "p2" | "p3" | "p4">("all");
  const [onlyMine, setOnlyMine] = useState(false);
  const [search, setSearch] = useState("");

  const canEdit = userRole === "admin" || userRole === "coordinator";
  const districtMap = useMemo(
    () => new Map(districts.map((d) => [d.id, d.name])),
    [districts]
  );

  const tierCounts = useMemo(() => {
    let p1 = 0, p2 = 0, p3 = 0, p4 = 0;
    for (const i of institutions) {
      if (i.pipeline_stage >= 7) p1++;
      else if (i.pipeline_stage >= 4) p2++;
      else if (i.pipeline_stage >= 2) p3++;
      else p4++;
    }
    return { p1, p2, p3, p4 };
  }, [institutions]);

  const filteredInstitutions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return institutions.filter((inst) => {
      if (onlyMine && currentUserId && inst.assigned_to !== currentUserId) return false;
      if (tierFilter === "p1" && inst.pipeline_stage < 7) return false;
      if (tierFilter === "p2" && (inst.pipeline_stage < 4 || inst.pipeline_stage > 6)) return false;
      if (tierFilter === "p3" && (inst.pipeline_stage < 2 || inst.pipeline_stage > 3)) return false;
      if (tierFilter === "p4" && inst.pipeline_stage !== 1) return false;
      if (q) {
        const dName = districtMap.get(inst.district_id)?.toLowerCase() ?? "";
        if (
          !inst.name.toLowerCase().includes(q) &&
          !inst.contact_person.toLowerCase().includes(q) &&
          !dName.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [institutions, onlyMine, currentUserId, tierFilter, search, districtMap]);

  const grouped = useMemo(() => {
    const map = new Map<number, Institution[]>();
    for (const s of PIPELINE_STAGES) map.set(s.stage, []);
    for (const inst of filteredInstitutions) {
      const list = map.get(inst.pipeline_stage) ?? [];
      list.push(inst);
      map.set(inst.pipeline_stage, list);
    }
    return map;
  }, [filteredInstitutions]);

  async function handleDrop(stage: number) {
    setDragOverStage(null);
    if (!canEdit || !draggingId) return;
    const inst = institutions.find((i) => i.id === draggingId);
    setDraggingId(null);
    if (!inst || inst.pipeline_stage === stage) return;
    await onMoveStage(inst.id, stage);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Institutional Partnership Pipeline
          </h2>
          <p className="text-xs text-slate-500">
            Drag cards or use the stage selector. Moving to Stage 7+ automatically updates district MoU coverage.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={onAddInstitution}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-900 px-3 text-xs font-medium text-white hover:bg-emerald-800"
          >
            <Plus className="h-3.5 w-3.5" />
            New Partnership Lead
          </button>
        )}
      </div>

      {/* 4 Maturity Tier Cards (P1 - P4) */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {[
          { id: "p1" as const, title: "P1 — MoU & Active (7–9)", count: tierCounts.p1, desc: "Signed MoUs & active delivery" },
          { id: "p2" as const, title: "P2 — Warm Discussion (4–6)", count: tierCounts.p2, desc: "Proposals & approval pending" },
          { id: "p3" as const, title: "P3 — Nurturing (2–3)", count: tierCounts.p3, desc: "Contacted & meeting scheduled" },
          { id: "p4" as const, title: "P4 — Early Outreach (1)", count: tierCounts.p4, desc: "Identified colleges pending outreach" },
        ].map((tier) => {
          const active = tierFilter === tier.id;
          return (
            <button
              key={tier.id}
              type="button"
              onClick={() => setTierFilter(active ? "all" : tier.id)}
              className={`tk-glass-card rounded-xl p-3 text-left transition-all ${
                active ? "ring-2 ring-emerald-900" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  {tier.title}
                </span>
                <span className="rounded-full bg-emerald-900/10 px-2 py-0.5 text-[11px] font-bold tabular-nums text-emerald-900">
                  {tier.count}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">{tier.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Pipeline Search Bar + My Assigned Toggle */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pipeline colleges or districts..."
            className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs"
          />
        </div>
        {currentUserId && (
          <button
            type="button"
            onClick={() => setOnlyMine((v) => !v)}
            className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors ${
              onlyMine
                ? "bg-emerald-900 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {onlyMine ? "My Assigned Only" : "All Team Leads"}
          </button>
        )}
      </div>

      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3 sm:snap-none">
        {PIPELINE_STAGES.map((stageMeta) => {
          const cards = grouped.get(stageMeta.stage) ?? [];
          const isOver = dragOverStage === stageMeta.stage;

          return (
            <div
              key={stageMeta.stage}
              onDragOver={(e) => {
                if (!canEdit) return;
                e.preventDefault();
                setDragOverStage(stageMeta.stage);
              }}
              onDragLeave={() => setDragOverStage(null)}
              onDrop={() => handleDrop(stageMeta.stage)}
              className={`flex w-[82vw] shrink-0 snap-center flex-col rounded-lg border border-t-4 bg-slate-100/70 sm:w-68 ${
                stageMeta.accentClass
              } ${
                isOver
                  ? "border-emerald-700 bg-emerald-50/40"
                  : "border-slate-200"
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-200 bg-white px-3 py-2.5">
                <span className="truncate text-xs font-semibold text-slate-800">
                  {stageMeta.stage}. {stageMeta.shortLabel}
                </span>
                <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600">
                  {cards.length}
                </span>
              </div>

              <div className="flex-1 space-y-2 p-2 min-h-[320px]">
                {cards.length === 0 ? (
                  <div className="flex h-24 items-center justify-center rounded border border-dashed border-slate-300 text-[11px] text-slate-400">
                    No institutions
                  </div>
                ) : (
                  cards.map((inst) => (
                    <div
                      key={inst.id}
                      draggable={canEdit}
                      onDragStart={() => setDraggingId(inst.id)}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDragOverStage(null);
                      }}
                      className="tk-spatial-card rounded-md border border-slate-200 bg-white p-2.5 shadow-2xs hover:border-slate-300"
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditInstitution(inst)}
                          className="text-left text-xs font-semibold text-slate-900 hover:text-emerald-900"
                        >
                          {inst.name}
                        </button>
                        {canEdit && (
                          <GripVertical className="h-3.5 w-3.5 shrink-0 cursor-grab text-slate-300" />
                        )}
                      </div>

                      <div className="mt-1 text-[11px] text-slate-500">
                        {districtMap.get(inst.district_id) ?? inst.district_id} •{" "}
                        {inst.contact_person}
                      </div>

                      <div className="mt-2 flex items-center justify-between text-[11px] tabular-nums">
                        <span className="font-medium text-slate-700">
                          {formatInr(inst.est_value_inr)}
                        </span>
                        {inst.next_followup_date && (
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Calendar className="h-3 w-3" />
                            {formatDateShort(inst.next_followup_date)}
                          </span>
                        )}
                      </div>

                      {canEdit && (
                        <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-2">
                          <div className="flex items-center justify-between gap-1">
                            <button
                              type="button"
                              disabled={inst.pipeline_stage <= 1}
                              onClick={() => onMoveStage(inst.id, inst.pipeline_stage - 1)}
                              aria-label="Previous stage"
                              className="rounded border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                            >
                              <ArrowLeft className="h-3 w-3" />
                            </button>
                            {inst.pipeline_stage < 7 && (
                              <button
                                type="button"
                                onClick={() => onMoveStage(inst.id, 7)}
                                className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-900 hover:bg-emerald-100"
                              >
                                <Trophy className="h-3 w-3" />
                                Won (MoU)
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={inst.pipeline_stage >= 9}
                              onClick={() => onMoveStage(inst.id, inst.pipeline_stage + 1)}
                              aria-label="Next stage"
                              className="rounded border border-slate-200 p-1 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                            >
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </div>
                          <select
                            aria-label={`Move ${inst.name} stage`}
                            value={inst.pipeline_stage}
                            onChange={(e) =>
                              onMoveStage(inst.id, Number(e.target.value))
                            }
                            className="h-7 w-full rounded border border-slate-200 bg-slate-50 px-1.5 text-[11px] text-slate-700 focus:border-emerald-800 focus:outline-none"
                          >
                            {PIPELINE_STAGES.map((s) => (
                              <option key={s.stage} value={s.stage}>
                                {s.stage}. {s.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
