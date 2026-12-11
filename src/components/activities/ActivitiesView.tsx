"use client";

import { useMemo, useState } from "react";
import { Send, Search, Building2, MessageSquare } from "lucide-react";
import type {
  ActivityLog,
  CommChannel,
  CommOutcome,
  CommunicationLog,
  District,
  Institution,
  UserRole,
} from "@/types/database";
import type { CommunicationInput } from "@/lib/validators/institution";
import { formatDateShort } from "@/lib/utils/format";

interface ActivitiesViewProps {
  logs: ActivityLog[];
  commLogs: CommunicationLog[];
  institutions: Institution[];
  districts: District[];
  userRole: UserRole;
  onLogCommunication: (input: CommunicationInput) => Promise<void>;
}

export function ActivitiesView({
  logs,
  commLogs,
  institutions,
  districts,
  userRole,
  onLogCommunication,
}: ActivitiesViewProps) {
  const [instId, setInstId] = useState(institutions[0]?.id ?? "");
  const [channel, setChannel] = useState<CommChannel>("Call");
  const [outcome, setOutcome] = useState<CommOutcome>("Interested");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CommChannel | "all">("all");

  const canEdit = userRole === "admin" || userRole === "coordinator";

  const instMap = useMemo(
    () => new Map(institutions.map((i) => [i.id, i])),
    [institutions]
  );
  const distMap = useMemo(
    () => new Map(districts.map((d) => [d.id, d.name])),
    [districts]
  );

  const filteredComms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return commLogs.filter((c) => {
      if (categoryFilter !== "all" && c.channel !== categoryFilter) return false;
      if (q) {
        const instName = instMap.get(c.institution_id)?.name.toLowerCase() ?? "";
        const distName = distMap.get(c.district_id)?.toLowerCase() ?? "";
        if (
          !c.notes.toLowerCase().includes(q) &&
          !instName.includes(q) &&
          !distName.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [commLogs, categoryFilter, search, instMap, distMap]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const target = instMap.get(instId || institutions[0]?.id || "");
    if (!target || !notes.trim()) return;
    setSaving(true);
    try {
      await onLogCommunication({
        institution_id: target.id,
        district_id: target.district_id,
        channel,
        outcome,
        notes: notes.trim(),
      });
      setNotes("");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Activities &amp; Communication Notes
        </h1>
        <p className="text-xs text-slate-500">
          Chronological audit log of faculty calls, campus visits, WhatsApp chats, demos, and system events
        </p>
      </div>

      {/* Inline Post Communication Note / Call Log */}
      {canEdit && institutions.length > 0 && (
        <form
          onSubmit={handleSubmit}
          className="tk-glass-card space-y-3 rounded-xl p-4 text-xs"
        >
          <div className="text-xs font-semibold text-slate-900">
            Post Communication Note / Call Log
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-medium text-slate-700">
                Associated College *
              </label>
              <select
                value={instId || institutions[0]?.id || ""}
                onChange={(e) => setInstId(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
              >
                {institutions.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({distMap.get(i.district_id) ?? i.district_id})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700">
                Channel
              </label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value as CommChannel)}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
              >
                <option value="Call">Call</option>
                <option value="Campus Visit">Campus Visit</option>
                <option value="Email">Email</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Online Demo">Online Demo</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700">
                Outcome
              </label>
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as CommOutcome)}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
              >
                <option value="Interested">Interested</option>
                <option value="Callback">Callback</option>
                <option value="Proposal Requested">Proposal Requested</option>
                <option value="Not Reachable">Not Reachable</option>
                <option value="Declined">Declined</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-medium text-slate-700">
              Conversation Summary *
            </label>
            <textarea
              required
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Spoke with HOD regarding IoT workshop proposal..."
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-900 px-4 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save Communication Note"}
            </button>
          </div>
        </form>
      )}

      {/* Search & Category Filter */}
      <div className="tk-glass-card flex flex-wrap items-center justify-between gap-2 rounded-xl p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search communication logs..."
            className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900"
          />
        </div>
        <select
          aria-label="Filter communication category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as CommChannel | "all")}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
        >
          <option value="all">All Channels</option>
          <option value="Call">Call</option>
          <option value="Campus Visit">Campus Visit</option>
          <option value="Email">Email</option>
          <option value="WhatsApp">WhatsApp</option>
          <option value="Online Demo">Online Demo</option>
        </select>
      </div>

      {/* Communication Notes Feed */}
      <div className="space-y-2.5">
        {filteredComms.length === 0 ? (
          <div className="tk-glass-card rounded-xl p-6 text-center text-xs text-slate-500">
            <MessageSquare className="mx-auto mb-2 h-5 w-5 text-slate-300" />
            No communication notes logged yet.
          </div>
        ) : (
          filteredComms.map((c) => {
            const inst = instMap.get(c.institution_id);
            return (
              <div key={c.id} className="tk-glass-card rounded-xl p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-emerald-900/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-900">
                      {c.channel}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                      {c.outcome}
                    </span>
                  </div>
                  <span className="tabular-nums text-[11px] text-slate-400">
                    {formatDateShort(c.created_at)}
                  </span>
                </div>
                <p className="mt-2 text-slate-800">{c.notes}</p>
                <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>{inst?.name ?? "College"}</span>
                  <span>•</span>
                  <span>{distMap.get(c.district_id) ?? c.district_id}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* System Audit Trail */}
      <div className="tk-glass-card rounded-xl p-4">
        <h2 className="text-sm font-semibold text-slate-900">
          System Activity Audit Trail ({logs.length})
        </h2>
        {logs.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">No system events recorded yet.</p>
        ) : (
          <ul className="mt-3 space-y-2.5 border-l border-slate-200 pl-3.5">
            {logs.slice(0, 25).map((log) => (
              <li key={log.id} className="text-xs">
                <div className="font-medium text-slate-800">{log.summary}</div>
                <div className="text-[11px] tabular-nums text-slate-400">
                  {distMap.get(log.district_id) ?? log.district_id} •{" "}
                  {formatDateShort(log.created_at)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
