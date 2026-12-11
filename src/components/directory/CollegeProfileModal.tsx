"use client";

import { useEffect, useState } from "react";
import {
  X,
  Building2,
  Users,
  GraduationCap,
  FileText,
  MessageSquare,
  Printer,
  Pencil,
  ExternalLink,
  AlertTriangle,
} from "lucide-react";
import type {
  CommunicationLog,
  Contact,
  District,
  Institution,
  MouDocument,
  Programme,
  UserRole,
} from "@/types/database";
import {
  COE_STATUS_LABELS,
  MOU_STATUS_LABELS,
  PIPELINE_STAGES,
} from "@/lib/constants/districts";
import { formatDateShort, formatInr, isOverdue } from "@/lib/utils/format";

interface CollegeProfileModalProps {
  institution: Institution | null;
  district: District | null;
  contacts: Contact[];
  programmes: Programme[];
  documents: MouDocument[];
  commLogs: CommunicationLog[];
  userRole: UserRole;
  onClose: () => void;
  onEdit: (institution: Institution) => void;
}

type ProfileTab = "overview" | "contacts" | "programmes" | "documents" | "notes";

export function CollegeProfileModal({
  institution,
  district,
  contacts,
  programmes,
  documents,
  commLogs,
  userRole,
  onClose,
  onEdit,
}: CollegeProfileModalProps) {
  const [tab, setTab] = useState<ProfileTab>("overview");

  useEffect(() => {
    if (institution) setTab("overview");
  }, [institution]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && institution) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [institution, onClose]);

  if (!institution) return null;

  const canEdit = userRole === "admin" || userRole === "coordinator";
  const stageMeta = PIPELINE_STAGES.find((s) => s.stage === institution.pipeline_stage);
  const instContacts = contacts.filter((c) => c.institution_id === institution.id);
  const instProgs = programmes.filter((p) => p.institution_id === institution.id);
  const instDocs = documents.filter((d) => d.institution_id === institution.id);
  const instComms = commLogs.filter((c) => c.institution_id === institution.id);
  const mouExpired =
    Boolean(institution.mou_expiry_date) && isOverdue(institution.mou_expiry_date);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${institution.name} profile`}
    >
      <div className="tk-glass-strong tk-animate-modal flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/60 px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                {institution.institution_type}
              </span>
              <span className="rounded bg-emerald-900/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-900">
                Stage {institution.pipeline_stage}: {stageMeta?.shortLabel}
              </span>
              {mouExpired && (
                <span className="inline-flex items-center gap-1 rounded bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-800">
                  <AlertTriangle className="h-3 w-3" />
                  MoU Expired
                </span>
              )}
            </div>
            <h2 className="mt-1.5 text-base font-semibold text-slate-900">
              {institution.name}
            </h2>
            <p className="text-xs text-slate-500">
              {district?.name ?? institution.district_id} District •{" "}
              {district?.region ?? ""} Region
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Brief
            </button>
            {canEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(institution);
                }}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-900 px-2.5 text-xs font-medium text-white hover:bg-emerald-800"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close college profile"
              className="rounded-md p-1.5 text-slate-400 hover:bg-white/70 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 5 Tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-white/60 bg-white/40 px-4 py-2 text-xs">
          {[
            { id: "overview" as const, label: "Overview", Icon: Building2 },
            { id: "contacts" as const, label: `Contacts (${instContacts.length})`, Icon: Users },
            { id: "programmes" as const, label: `Programmes (${instProgs.length})`, Icon: GraduationCap },
            { id: "documents" as const, label: `Documents (${instDocs.length})`, Icon: FileText },
            { id: "notes" as const, label: `Call & Visit Notes (${instComms.length})`, Icon: MessageSquare },
          ].map((t) => {
            const Icon = t.Icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium ${
                  active
                    ? "bg-emerald-900 text-white"
                    : "text-slate-600 hover:bg-white/70"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-5 text-xs">
          {tab === "overview" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg bg-white/70 p-3">
                  <div className="text-[10px] text-slate-500">MoU Status</div>
                  <div className="mt-0.5 font-semibold text-slate-900">
                    {MOU_STATUS_LABELS[institution.mou_status]}
                  </div>
                </div>
                <div className="rounded-lg bg-white/70 p-3">
                  <div className="text-[10px] text-slate-500">CoE Status</div>
                  <div className="mt-0.5 font-semibold text-slate-900">
                    {COE_STATUS_LABELS[institution.coe_status]}
                  </div>
                </div>
                <div className="rounded-lg bg-white/70 p-3">
                  <div className="text-[10px] text-slate-500">Est. Value</div>
                  <div className="mt-0.5 font-semibold tabular-nums text-emerald-900">
                    {formatInr(institution.est_value_inr)}
                  </div>
                </div>
                <div className="rounded-lg bg-white/70 p-3">
                  <div className="text-[10px] text-slate-500">MoU Expiry</div>
                  <div className="mt-0.5 font-semibold tabular-nums text-slate-900">
                    {formatDateShort(institution.mou_expiry_date)}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/70 bg-white/70 p-4 space-y-2">
                <div className="font-semibold text-slate-900">Primary Contact</div>
                <div className="text-slate-700">
                  {institution.contact_person}
                  {institution.designation ? ` — ${institution.designation}` : ""}
                </div>
                <div className="text-slate-500">
                  {institution.mobile ?? "No phone"} • {institution.email ?? "No email"}
                </div>
                {institution.department && (
                  <div className="text-slate-500">
                    Department: {institution.department}
                  </div>
                )}
              </div>

              {institution.remarks && (
                <div className="rounded-xl border border-slate-200/70 bg-white/70 p-4">
                  <div className="font-semibold text-slate-900">Remarks</div>
                  <p className="mt-1 text-slate-600">{institution.remarks}</p>
                </div>
              )}
            </div>
          )}

          {tab === "contacts" && (
            <div className="space-y-2">
              {instContacts.length === 0 ? (
                <p className="text-slate-500">No additional faculty contacts added yet.</p>
              ) : (
                instContacts.map((c) => (
                  <div key={c.id} className="rounded-lg bg-white/70 p-3">
                    <div className="font-semibold text-slate-900">{c.name}</div>
                    <div className="text-slate-600">
                      {c.designation} • {c.department}
                    </div>
                    <div className="mt-1 text-slate-500">
                      {c.mobile ?? "—"} • {c.email ?? "—"}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "programmes" && (
            <div className="space-y-2">
              {instProgs.length === 0 ? (
                <p className="text-slate-500">No programmes scheduled for this college yet.</p>
              ) : (
                instProgs.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-lg bg-white/70 p-3">
                    <div>
                      <div className="font-semibold text-slate-900">{p.title}</div>
                      <div className="text-slate-500">
                        {p.category} • {p.students_count} students • {formatDateShort(p.start_date)}
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="font-semibold text-emerald-800">
                        {formatInr(p.collected_inr)}
                      </div>
                      <div className="text-[10px] text-slate-500 capitalize">{p.status}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "documents" && (
            <div className="space-y-2">
              {instDocs.length === 0 ? (
                <p className="text-slate-500">No documents uploaded yet.</p>
              ) : (
                instDocs.map((d) => (
                  <div key={d.id} className="flex items-center justify-between rounded-lg bg-white/70 p-3">
                    <div>
                      <div className="font-semibold text-slate-900">{d.title}</div>
                      <div className="text-slate-500">{d.doc_type} • {formatDateShort(d.created_at)}</div>
                    </div>
                    <a
                      href={d.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 font-medium text-emerald-900"
                    >
                      Open
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "notes" && (
            <div className="space-y-2">
              {instComms.length === 0 ? (
                <p className="text-slate-500">No call or visit logs recorded yet.</p>
              ) : (
                instComms.map((c) => (
                  <div key={c.id} className="rounded-lg bg-white/70 p-3">
                    <div className="flex justify-between">
                      <span className="font-semibold text-emerald-900">
                        {c.channel} ({c.outcome})
                      </span>
                      <span className="tabular-nums text-slate-400">
                        {formatDateShort(c.created_at)}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-700">{c.notes}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
