"use client";

import { useMemo, useState } from "react";
import { Calendar as CalendarIcon, CheckCircle2, GraduationCap, Clock } from "lucide-react";
import type { District, FollowUp, Institution, Programme, UserRole } from "@/types/database";
import { formatDateShort, isOverdue } from "@/lib/utils/format";

interface CalendarViewProps {
  followUps: FollowUp[];
  programmes: Programme[];
  institutions: Institution[];
  districts: District[];
  userRole: UserRole;
  onCompleteFollowUp: (id: string) => Promise<void>;
}

type RangeMode = "agenda" | "week" | "month";
type StatusFilter = "all" | "pending" | "completed" | "overdue";

export function CalendarView({
  followUps,
  programmes,
  institutions,
  districts,
  userRole,
  onCompleteFollowUp,
}: CalendarViewProps) {
  const [rangeMode, setRangeMode] = useState<RangeMode>("agenda");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const canEdit = userRole === "admin" || userRole === "coordinator";

  const instMap = useMemo(
    () => new Map(institutions.map((i) => [i.id, i])),
    [institutions]
  );
  const distMap = useMemo(
    () => new Map(districts.map((d) => [d.id, d.name])),
    [districts]
  );

  const items = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekEnd = new Date(today);
    weekEnd.setDate(weekEnd.getDate() + 7);
    const monthEnd = new Date(today);
    monthEnd.setDate(monthEnd.getDate() + 30);

    const fuItems = followUps.map((f) => ({
      id: f.id,
      kind: "followup" as const,
      date: f.scheduled_date,
      title: instMap.get(f.institution_id)?.name ?? "Institution",
      subtitle: f.notes,
      district: distMap.get(f.district_id) ?? f.district_id,
      status: f.status,
      overdue: f.status === "pending" && isOverdue(f.scheduled_date),
    }));

    const progItems = programmes.map((p) => ({
      id: p.id,
      kind: "programme" as const,
      date: p.start_date,
      title: `${p.category}: ${p.title}`,
      subtitle: `${instMap.get(p.institution_id)?.name ?? "Institution"} • ${p.students_count} students`,
      district: distMap.get(p.district_id) ?? p.district_id,
      status: p.status === "completed" ? ("completed" as const) : ("pending" as const),
      overdue: false,
    }));

    return [...fuItems, ...progItems]
      .filter((item) => {
        if (statusFilter === "pending" && item.status !== "pending") return false;
        if (statusFilter === "completed" && item.status !== "completed") return false;
        if (statusFilter === "overdue" && !item.overdue) return false;

        if (rangeMode !== "agenda") {
          const d = new Date(item.date);
          d.setHours(0, 0, 0, 0);
          if (rangeMode === "week" && (d < today || d > weekEnd)) return false;
          if (rangeMode === "month" && (d < today || d > monthEnd)) return false;
        }
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [followUps, programmes, instMap, distMap, rangeMode, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Timeline &amp; Calendar
          </h1>
          <p className="text-xs text-slate-500">
            Unified schedule of outreach follow-ups, campus visits, and training batches
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
            {(
              [
                { id: "agenda", label: "Agenda" },
                { id: "week", label: "7 Days" },
                { id: "month", label: "30 Days" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setRangeMode(m.id)}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  rangeMode === m.id
                    ? "bg-emerald-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter calendar status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending / Scheduled</option>
            <option value="overdue">Overdue</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="tk-glass-card rounded-xl p-10 text-center text-xs text-slate-500">
          <CalendarIcon className="mx-auto mb-2 h-6 w-6 text-slate-300" />
          No scheduled follow-ups or programmes in this range.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div
              key={`${item.kind}-${item.id}`}
              className="tk-glass-card flex flex-col justify-between gap-3 rounded-xl p-3.5 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    item.kind === "programme"
                      ? "bg-emerald-900/10 text-emerald-900"
                      : item.overdue
                      ? "bg-red-50 text-red-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {item.kind === "programme" ? (
                    <GraduationCap className="h-4 w-4" />
                  ) : (
                    <Clock className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </div>
                  <div className="text-xs text-slate-600">{item.subtitle}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-medium tabular-nums text-slate-700">
                      {formatDateShort(item.date)}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-500">{item.district}</span>
                    {item.overdue && (
                      <span className="rounded bg-red-100 px-1.5 py-0.5 font-medium text-red-800">
                        Overdue
                      </span>
                    )}
                    {item.status === "completed" && (
                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-800">
                        Completed
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {canEdit && item.kind === "followup" && item.status === "pending" && (
                <button
                  type="button"
                  onClick={() => onCompleteFollowUp(item.id)}
                  className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-900"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark Done
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
