"use client";

import { useMemo } from "react";
import { Shield } from "lucide-react";
import type { FollowUp, Institution, Profile, UserRole } from "@/types/database";
import { computeCoordinatorLeaderboard } from "@/lib/utils/kpi";
import { formatInr } from "@/lib/utils/format";

interface TeamViewProps {
  profiles: Profile[];
  institutions: Institution[];
  followUps: FollowUp[];
  currentUserId: string;
  userRole: UserRole;
  onChangeRole: (profileId: string, role: UserRole) => Promise<void>;
}

export function TeamView({
  profiles,
  institutions,
  followUps,
  currentUserId,
  userRole,
  onChangeRole,
}: TeamViewProps) {
  const isAdmin = userRole === "admin";
  const leaderboard = useMemo(
    () => computeCoordinatorLeaderboard(profiles, institutions, followUps),
    [profiles, institutions, followUps]
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Team &amp; Coordinator Performance
        </h1>
        <p className="text-xs text-slate-500">
          Manage access roles and track assigned institutions, signed MoUs, and pipeline value per coordinator
        </p>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-2.5 md:hidden">
        {leaderboard.map((row) => (
          <div
            key={row.profile.id}
            className="tk-glass-card rounded-xl p-3.5 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold text-slate-900">
                  {row.profile.full_name}
                  {row.profile.id === currentUserId ? " (You)" : ""}
                </div>
                <div className="truncate text-[11px] text-slate-500">
                  {row.profile.email}
                </div>
              </div>
              {isAdmin && row.profile.id !== currentUserId ? (
                <select
                  aria-label={`Role for ${row.profile.full_name}`}
                  value={row.profile.role}
                  onChange={(e) =>
                    onChangeRole(row.profile.id, e.target.value as UserRole)
                  }
                  className="h-7 rounded-md border border-slate-300 bg-white px-2 text-xs font-medium capitalize text-slate-800"
                >
                  <option value="admin">Admin</option>
                  <option value="coordinator">Coordinator</option>
                  <option value="viewer">Viewer</option>
                </select>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-700">
                  <Shield className="h-3 w-3 text-slate-400" />
                  {row.profile.role}
                </span>
              )}
            </div>
            <div className="mt-2.5 grid grid-cols-4 gap-2 rounded-lg bg-slate-50 p-2 text-center text-[11px] tabular-nums">
              <div>
                <div className="text-slate-500">Assigned</div>
                <div className="font-semibold text-slate-900">
                  {row.assignedInstitutions}
                </div>
              </div>
              <div>
                <div className="text-slate-500">MoUs</div>
                <div className="font-semibold text-emerald-700">
                  {row.signedMous}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Follow-ups</div>
                <div className="font-semibold text-slate-900">
                  {row.pendingFollowUps}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Value</div>
                <div className="truncate font-semibold text-slate-900">
                  {formatInr(row.pipelineValueInr)}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-2.5">Team Member</th>
              <th className="px-4 py-2.5">Role</th>
              <th className="px-4 py-2.5 text-right">Assigned Inst.</th>
              <th className="px-4 py-2.5 text-right">Signed MoUs</th>
              <th className="px-4 py-2.5 text-right">Pending Follow-ups</th>
              <th className="px-4 py-2.5 text-right">Pipeline Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {leaderboard.map((row) => (
              <tr key={row.profile.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-900">
                    {row.profile.full_name}
                    {row.profile.id === currentUserId ? " (You)" : ""}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {row.profile.email}
                  </div>
                </td>
                <td className="px-4 py-3">
                  {isAdmin && row.profile.id !== currentUserId ? (
                    <select
                      aria-label={`Role for ${row.profile.full_name}`}
                      value={row.profile.role}
                      onChange={(e) =>
                        onChangeRole(row.profile.id, e.target.value as UserRole)
                      }
                      className="h-7 rounded-md border border-slate-300 bg-white px-2 text-xs font-medium capitalize text-slate-800"
                    >
                      <option value="admin">Admin</option>
                      <option value="coordinator">Coordinator</option>
                      <option value="viewer">Viewer</option>
                    </select>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-700">
                      <Shield className="h-3 w-3 text-slate-400" />
                      {row.profile.role}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-800">
                  {row.assignedInstitutions}
                </td>
                <td className="px-4 py-3 text-right font-medium tabular-nums text-emerald-700">
                  {row.signedMous}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-slate-700">
                  {row.pendingFollowUps}
                </td>
                <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-900">
                  {formatInr(row.pipelineValueInr)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Role Permissions Summary & Notification Preferences */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {[
          {
            role: "Admin",
            desc: "Full access: manage colleges, contacts, team roles, FY targets, delete records, and export/print executive reports.",
          },
          {
            role: "Coordinator",
            desc: "Register colleges & contacts, log calls/visits, upload MoU PDFs, advance pipeline stages, and record programme payments.",
          },
          {
            role: "Viewer",
            desc: "Read-only access to all dashboards, 38-district GIS map, directories, and business analytics.",
          },
        ].map((item) => (
          <div key={item.role} className="tk-glass-card rounded-xl p-3.5 text-xs">
            <div className="font-semibold text-slate-900">{item.role}</div>
            <p className="mt-1 text-slate-600">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
