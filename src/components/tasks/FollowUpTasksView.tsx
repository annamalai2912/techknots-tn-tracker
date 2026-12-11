"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Plus, AlertCircle, Clock, Calendar, CheckSquare, X } from "lucide-react";
import type {
  District,
  FollowUp,
  Institution,
  InternalTask,
  Profile,
  TaskPriority,
  UserRole,
} from "@/types/database";
import { formatDateShort, isOverdue } from "@/lib/utils/format";
import type { InternalTaskInput } from "@/lib/validators/institution";

interface FollowUpTasksViewProps {
  followUps: FollowUp[];
  tasks: InternalTask[];
  institutions: Institution[];
  districts: District[];
  profiles: Profile[];
  userRole: UserRole;
  onCompleteFollowUp: (id: string) => Promise<void>;
  onCreateTask: (input: InternalTaskInput) => Promise<{ ok: boolean; error?: string }>;
  onToggleTask: (id: string, completed: boolean) => Promise<void>;
}

type TaskBucket = "overdue" | "today" | "upcoming" | "internal";

export function FollowUpTasksView({
  followUps,
  tasks,
  institutions,
  districts,
  profiles,
  userRole,
  onCompleteFollowUp,
  onCreateTask,
  onToggleTask,
}: FollowUpTasksViewProps) {
  const [bucket, setBucket] = useState<TaskBucket>("overdue");
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [assignedTo, setAssignedTo] = useState(profiles[0]?.id ?? "");

  const canEdit = userRole === "admin" || userRole === "coordinator";
  const todayStr = new Date().toISOString().slice(0, 10);

  const instMap = useMemo(
    () => new Map(institutions.map((i) => [i.id, i])),
    [institutions]
  );
  const distMap = useMemo(
    () => new Map(districts.map((d) => [d.id, d.name])),
    [districts]
  );
  const profileMap = useMemo(
    () => new Map(profiles.map((p) => [p.id, p.full_name])),
    [profiles]
  );

  const pendingFollowUps = useMemo(
    () => followUps.filter((f) => f.status === "pending"),
    [followUps]
  );

  const overdueList = useMemo(
    () => pendingFollowUps.filter((f) => isOverdue(f.scheduled_date)),
    [pendingFollowUps]
  );
  const todayList = useMemo(
    () => pendingFollowUps.filter((f) => f.scheduled_date === todayStr),
    [pendingFollowUps, todayStr]
  );
  const upcomingList = useMemo(
    () => pendingFollowUps.filter((f) => f.scheduled_date > todayStr),
    [pendingFollowUps, todayStr]
  );
  const openTasks = useMemo(
    () => tasks.filter((t) => !t.completed),
    [tasks]
  );

  const activeFollowUps =
    bucket === "overdue"
      ? overdueList
      : bucket === "today"
      ? todayList
      : upcomingList;

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    const res = await onCreateTask({
      title,
      description: description || null,
      due_date: dueDate,
      priority,
      assigned_to: assignedTo || null,
    });
    if (res.ok) {
      setTitle("");
      setDescription("");
      setModalOpen(false);
      setBucket("internal");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Follow-up Tasks &amp; Reminders
          </h1>
          <p className="text-xs text-slate-500">
            Resolve overdue college follow-ups and manage internal BD team tasks
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-900 px-3.5 text-xs font-medium text-white hover:bg-emerald-800"
          >
            <Plus className="h-3.5 w-3.5" />
            New Internal Task
          </button>
        )}
      </div>

      {/* 4 Category Filter Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            id: "overdue" as const,
            label: "Overdue Tasks",
            count: overdueList.length,
            Icon: AlertCircle,
            color: "text-red-700",
          },
          {
            id: "today" as const,
            label: "Today's Follow-ups",
            count: todayList.length,
            Icon: Clock,
            color: "text-amber-700",
          },
          {
            id: "upcoming" as const,
            label: "Upcoming Schedule",
            count: upcomingList.length,
            Icon: Calendar,
            color: "text-emerald-800",
          },
          {
            id: "internal" as const,
            label: "Internal BD Tasks",
            count: openTasks.length,
            Icon: CheckSquare,
            color: "text-slate-700",
          },
        ].map((card) => {
          const Icon = card.Icon;
          const active = bucket === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setBucket(card.id)}
              className={`tk-glass-card rounded-xl p-3.5 text-left transition-all ${
                active ? "ring-2 ring-emerald-900" : ""
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                <span>{card.label}</span>
                <Icon className={`h-3.5 w-3.5 ${card.color}`} />
              </div>
              <div className={`mt-1 text-xl font-bold tabular-nums ${card.color}`}>
                {card.count}
              </div>
            </button>
          );
        })}
      </div>

      {/* List */}
      {bucket === "internal" ? (
        <div className="space-y-2.5">
          {tasks.length === 0 ? (
            <div className="tk-glass-card rounded-xl p-8 text-center text-xs text-slate-500">
              No internal BD tasks yet.
            </div>
          ) : (
            tasks.map((t) => (
              <div
                key={t.id}
                className="tk-glass-card flex items-start justify-between gap-3 rounded-xl p-3.5 text-xs"
              >
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={t.completed}
                    onChange={(e) => onToggleTask(t.id, e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300"
                  />
                  <div>
                    <div
                      className={`font-semibold ${
                        t.completed
                          ? "line-through text-slate-400"
                          : "text-slate-900"
                      }`}
                    >
                      {t.title}
                    </div>
                    {t.description && (
                      <div className="mt-0.5 text-slate-600">{t.description}</div>
                    )}
                    <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                      Due {formatDateShort(t.due_date)} •{" "}
                      {t.assigned_to ? profileMap.get(t.assigned_to) ?? "Staff" : "Unassigned"}
                    </div>
                  </div>
                </label>
                <span
                  className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                    t.priority === "high"
                      ? "bg-red-50 text-red-700"
                      : t.priority === "medium"
                      ? "bg-amber-50 text-amber-800"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {t.priority}
                </span>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {activeFollowUps.length === 0 ? (
            <div className="tk-glass-card rounded-xl p-8 text-center text-xs text-slate-500">
              No {bucket} follow-ups right now.
            </div>
          ) : (
            activeFollowUps.map((fu) => {
              const inst = instMap.get(fu.institution_id);
              return (
                <div
                  key={fu.id}
                  className="tk-glass-card flex flex-col justify-between gap-3 rounded-xl p-3.5 text-xs sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900">
                      {inst?.name ?? "Institution"}
                    </div>
                    <div className="text-slate-600">{fu.notes}</div>
                    <div className="mt-1 text-[11px] tabular-nums text-slate-500">
                      {distMap.get(fu.district_id) ?? fu.district_id} •{" "}
                      {formatDateShort(fu.scheduled_date)}
                    </div>
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => onCompleteFollowUp(fu.id)}
                      className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-emerald-900 px-3 text-xs font-medium text-white hover:bg-emerald-800"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Resolve Now
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* New Internal Task Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-3"
          role="dialog"
          aria-modal="true"
          aria-label="New Internal Task"
        >
          <form
            onSubmit={handleAddTask}
            className="tk-glass-strong tk-animate-modal flex w-full max-w-md flex-col overflow-hidden rounded-xl"
          >
            <div className="flex items-center justify-between border-b border-white/60 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">
                New Internal BD Task
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-slate-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 p-5 text-xs">
              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  Task Title *
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Prepare IoT CoE proposal deck"
                  className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">
                    Due Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  Assign To
                </label>
                <select
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
                >
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-white/60 bg-white/50 px-5 py-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-9 rounded-lg bg-emerald-900 px-4 text-xs font-medium text-white hover:bg-emerald-800"
              >
                Save Task
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
