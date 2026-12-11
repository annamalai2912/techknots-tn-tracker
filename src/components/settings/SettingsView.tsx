"use client";

import { useState } from "react";
import { Users, GitBranch, Bell, Database, Shield, Check } from "lucide-react";
import type { FollowUp, Institution, Profile, UserRole } from "@/types/database";
import { PIPELINE_STAGES } from "@/lib/constants/districts";

interface SettingsViewProps {
  profiles: Profile[];
  institutions: Institution[];
  followUps: FollowUp[];
  currentUserId: string;
  userRole: UserRole;
  onChangeRole: (profileId: string, role: UserRole) => Promise<void>;
}

type SettingsTab = "roles" | "pipelines" | "notifications" | "system";

export function SettingsView({
  profiles,
  institutions,
  followUps,
  currentUserId,
  userRole,
  onChangeRole,
}: SettingsViewProps) {
  const [tab, setTab] = useState<SettingsTab>("roles");
  const [inAppNotif, setInAppNotif] = useState(true);
  const [overdueAlerts, setOverdueAlerts] = useState(true);
  const [digestNotif, setDigestNotif] = useState(false);
  const [reminderTiming, setReminderTiming] = useState("30m");
  const [savedNotice, setSavedNotice] = useState(false);
  const [healthStatus, setHealthStatus] = useState<"idle" | "ok" | "error">("idle");

  async function checkHealth() {
    try {
      const res = await fetch("/api/health");
      setHealthStatus(res.ok ? "ok" : "error");
    } catch {
      setHealthStatus("error");
    }
  }

  const isAdmin = userRole === "admin";

  function handleSavePrefs() {
    try {
      window.localStorage.setItem(
        "tk_notif_prefs",
        JSON.stringify({ inAppNotif, overdueAlerts, digestNotif, reminderTiming })
      );
    } catch {
      // Ignore storage errors
    }
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          System Settings &amp; Governance
        </h1>
        <p className="text-xs text-slate-500">
          User access control, pipeline stage definitions, notification preferences, and database status
        </p>
      </div>

      {/* 4 Sub-Tabs */}
      <div className="tk-glass-card flex flex-wrap gap-1.5 rounded-xl p-1.5 text-xs">
        {[
          { id: "roles" as const, label: "User Roles & Access", Icon: Users },
          { id: "pipelines" as const, label: "Pipeline Stages", Icon: GitBranch },
          { id: "notifications" as const, label: "Notifications & Reminders", Icon: Bell },
          { id: "system" as const, label: "System & Database Info", Icon: Database },
        ].map((item) => {
          const Icon = item.Icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-medium transition-colors ${
                active
                  ? "bg-emerald-900 text-white"
                  : "text-slate-600 hover:bg-white/70 hover:text-slate-900"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: User Roles & Access */}
      {tab === "roles" && (
        <div className="space-y-4">
          <div className="tk-glass-card overflow-hidden rounded-xl">
            <div className="border-b border-slate-200/70 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900">
                User Management &amp; Permissions ({profiles.length})
              </h2>
              <p className="text-[11px] text-slate-500">
                Roles: Admin (Full access), Coordinator (Colleges, Contacts &amp; Programmes), Viewer (Read-only)
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-2.5">User Name</th>
                    <th className="px-4 py-2.5">Email</th>
                    <th className="px-4 py-2.5">Current Role</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {profiles.map((p) => (
                    <tr key={p.id} className="hover:bg-white/60">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {p.full_name}
                        {p.id === currentUserId ? " (You)" : ""}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{p.email}</td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-900/10 px-2 py-0.5 text-[11px] font-semibold uppercase text-emerald-900">
                          <Shield className="h-3 w-3" />
                          {p.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isAdmin && p.id !== currentUserId ? (
                          <select
                            aria-label={`Change role for ${p.full_name}`}
                            value={p.role}
                            onChange={(e) =>
                              onChangeRole(p.id, e.target.value as UserRole)
                            }
                            className="h-7 rounded border border-slate-300 bg-white px-2 text-xs capitalize"
                          >
                            <option value="admin">Admin</option>
                            <option value="coordinator">Coordinator</option>
                            <option value="viewer">Viewer</option>
                          </select>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {[
              {
                role: "Admin",
                desc: "Full control over settings, user roles, colleges, FY targets, deletions, and executive reporting.",
              },
              {
                role: "Coordinator",
                desc: "Manage colleges & contacts, log calls/visits, upload MoU PDFs, schedule follow-ups, and record payments.",
              },
              {
                role: "Viewer",
                desc: "Read-only access to dashboards, 38-district GIS map, college directory, and analytics.",
              },
            ].map((r) => (
              <div key={r.role} className="tk-glass-card rounded-xl p-3.5 text-xs">
                <div className="font-semibold text-slate-900">{r.role}</div>
                <p className="mt-1 text-slate-600">{r.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Pipeline Stages */}
      {tab === "pipelines" && (
        <div className="tk-glass-card rounded-xl p-4">
          <h2 className="text-sm font-semibold text-slate-900">
            9-Stage Institutional Pipeline &amp; P1–P4 Maturity Tiers
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Stages 7–9 automatically promote the parent district to MoU Signed on the GIS map.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {PIPELINE_STAGES.map((s) => (
              <div
                key={s.stage}
                className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-white/70 px-3 py-2.5 text-xs"
              >
                <span className="font-medium text-slate-900">
                  {s.stage}. {s.label}
                </span>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  {s.stage >= 7
                    ? "P1"
                    : s.stage >= 4
                    ? "P2"
                    : s.stage >= 2
                    ? "P3"
                    : "P4"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Notifications & Reminders */}
      {tab === "notifications" && (
        <div className="tk-glass-card space-y-4 rounded-xl p-5 text-xs">
          <h2 className="text-sm font-semibold text-slate-900">
            Notifications &amp; Reminder Preferences
          </h2>
          <div className="space-y-3">
            {[
              {
                label: "In-App Notification Center",
                desc: "Display pending & overdue follow-up alerts in the header bell",
                checked: inAppNotif,
                onChange: setInAppNotif,
              },
              {
                label: "Overdue Follow-up Escalation",
                desc: "Highlight past-due college follow-ups in red across Dashboard & Tasks",
                checked: overdueAlerts,
                onChange: setOverdueAlerts,
              },
              {
                label: "Daily Summary Digest",
                desc: "Prepare daily expansion & renewal summary in Asia/Kolkata (IST)",
                checked: digestNotif,
                onChange: setDigestNotif,
              },
            ].map((opt) => (
              <label
                key={opt.label}
                className="flex items-center justify-between rounded-lg border border-slate-200/70 bg-white/70 p-3 cursor-pointer"
              >
                <div>
                  <div className="font-semibold text-slate-900">{opt.label}</div>
                  <div className="text-[11px] text-slate-500">{opt.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={opt.checked}
                  onChange={(e) => opt.onChange(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300"
                />
              </label>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/70 bg-white/70 p-3">
              <div>
                <div className="font-semibold text-slate-900">
                  Default Reminder Timing
                </div>
                <div className="text-[11px] text-slate-500">
                  Timezone: Asia/Kolkata (IST, UTC+5:30)
                </div>
              </div>
              <select
                value={reminderTiming}
                onChange={(e) => setReminderTiming(e.target.value)}
                className="h-8 rounded border border-slate-300 bg-white px-2.5 text-xs"
              >
                <option value="15m">15 minutes before</option>
                <option value="30m">30 minutes before</option>
                <option value="1h">1 hour before</option>
                <option value="1d">1 day before</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSavePrefs}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-900 px-4 text-xs font-medium text-white hover:bg-emerald-800"
            >
              {savedNotice && <Check className="h-3.5 w-3.5" />}
              {savedNotice ? "Preferences Saved" : "Save Notification Preferences"}
            </button>
          </div>
        </div>
      )}

      {/* Tab 4: System & Database Info */}
      {tab === "system" && (
        <div className="space-y-4">
          <div className="tk-glass-card space-y-3 rounded-xl p-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                System &amp; Database Architecture
              </h2>
              <button
                type="button"
                onClick={checkHealth}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    healthStatus === "ok"
                      ? "bg-emerald-600"
                      : healthStatus === "error"
                      ? "bg-red-600"
                      : "bg-slate-400"
                  }`}
                />
                {healthStatus === "ok"
                  ? "API Healthy (200 OK)"
                  : healthStatus === "error"
                  ? "API Error"
                  : "Check Live Health"}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                ["Application Framework", "Next.js 15 (App Router, React 19, TypeScript)"],
                ["Database & Auth", "Supabase PostgreSQL 15+ with Row-Level Security"],
                ["Realtime Engine", "Supabase postgres_changes across 9 live tables"],
                ["Document Storage", "Supabase Storage (mou-documents bucket)"],
                ["GIS Boundaries", "Local 38-District Tamil Nadu GeoJSON"],
                [
                  "Live Record Counts",
                  `${institutions.length} colleges • ${followUps.length} follow-ups • ${profiles.length} users`,
                ],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-lg border border-slate-200/70 bg-white/70 p-3"
                >
                  <div className="text-[11px] font-medium text-slate-500">{k}</div>
                  <div className="mt-0.5 font-semibold text-slate-900">{v}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="tk-glass-card rounded-xl p-5 text-xs">
            <h3 className="text-sm font-semibold text-slate-900">
              Keyboard Shortcuts
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[
                ["⌘K / Ctrl+K", "Open Global Search across 38 districts & colleges"],
                ["Esc", "Close active Drawer, Modal, or Guide"],
                ["Print / PDF", "Export clean board-ready report in Reports & Analytics"],
              ].map(([key, desc]) => (
                <div
                  key={key}
                  className="rounded-lg border border-slate-200/70 bg-white/70 p-3"
                >
                  <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-800">
                    {key}
                  </kbd>
                  <p className="mt-1.5 text-slate-600">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
