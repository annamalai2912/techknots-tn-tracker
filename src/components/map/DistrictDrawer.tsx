"use client";

import { useEffect, useState } from "react";
import {
  X,
  Plus,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Pencil,
  PhoneCall,
  FileText,
  Upload,
  ExternalLink,
  Trash2,
  Download,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  ActivityLog,
  CommChannel,
  CommOutcome,
  CommunicationLog,
  District,
  DistrictStatus,
  DocumentType,
  FollowUp,
  Institution,
  MouDocument,
  UserRole,
} from "@/types/database";
import type { CommunicationInput, DocumentInput } from "@/lib/validators/institution";
import {
  DISTRICT_STATUS_META,
  PIPELINE_STAGES,
} from "@/lib/constants/districts";
import { buildCsv, formatDateShort, formatInr, isOverdue } from "@/lib/utils/format";

interface DistrictDrawerProps {
  district: District | null;
  institutions: Institution[];
  followUps: FollowUp[];
  activityLogs: ActivityLog[];
  documents?: MouDocument[];
  communicationLogs?: CommunicationLog[];
  userRole: UserRole;
  onClose: () => void;
  onChangeDistrictStatus: (districtId: string, status: DistrictStatus) => Promise<void>;
  onAddInstitution: (districtId: string) => void;
  onEditInstitution: (institution: Institution) => void;
  onCompleteFollowUp: (followUpId: string) => Promise<void>;
  onCreateFollowUp?: (
    institutionId: string,
    districtId: string,
    scheduledDate: string,
    notes: string
  ) => Promise<void>;
  onLogCommunication?: (input: CommunicationInput) => Promise<void>;
  onSaveDocument?: (input: DocumentInput) => Promise<void>;
  onDeleteDocument?: (id: string, filePath: string) => Promise<void>;
}

export function DistrictDrawer({
  district,
  institutions,
  followUps,
  activityLogs,
  documents = [],
  communicationLogs = [],
  userRole,
  onClose,
  onChangeDistrictStatus,
  onAddInstitution,
  onEditInstitution,
  onCompleteFollowUp,
  onCreateFollowUp,
  onLogCommunication,
  onSaveDocument,
  onDeleteDocument,
}: DistrictDrawerProps) {
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [schedulingFu, setSchedulingFu] = useState(false);
  const [fuInstId, setFuInstId] = useState("");
  const [fuDate, setFuDate] = useState(new Date().toISOString().slice(0, 10));
  const [fuNotes, setFuNotes] = useState("");

  const [loggingComm, setLoggingComm] = useState(false);
  const [commInstId, setCommInstId] = useState("");
  const [commChannel, setCommChannel] = useState<CommChannel>("Call");
  const [commOutcome, setCommOutcome] = useState<CommOutcome>("Interested");
  const [commNotes, setCommNotes] = useState("");

  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docInstId, setDocInstId] = useState("");
  const [docType, setDocType] = useState<DocumentType>("MoU");
  const [docTitle, setDocTitle] = useState("");
  const [docBusy, setDocBusy] = useState(false);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (district) {
      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }
  }, [district, onClose]);

  if (!district) return null;

  const canEdit = userRole === "admin" || userRole === "coordinator";
  const districtInstitutions = institutions.filter(
    (i) => i.district_id === district.id
  );
  const districtFollowUps = followUps.filter(
    (f) => f.district_id === district.id && f.status === "pending"
  );
  const districtLogs = activityLogs
    .filter((l) => l.district_id === district.id)
    .slice(0, 12);
  const districtDocs = documents.filter((d) => d.district_id === district.id);
  const districtComms = communicationLogs
    .filter((c) => c.district_id === district.id)
    .slice(0, 8);

  const signedMous = districtInstitutions.filter(
    (i) => i.mou_status === "signed" || i.pipeline_stage >= 7
  ).length;
  const discussions = districtInstitutions.filter(
    (i) => i.pipeline_stage >= 3 && i.pipeline_stage <= 6
  ).length;
  const coes = districtInstitutions.filter(
    (i) => i.coe_status === "approved" || i.coe_status === "active"
  ).length;

  async function handleStatusChange(newStatus: DistrictStatus) {
    if (!district) return;
    setUpdatingStatus(true);
    try {
      await onChangeDistrictStatus(district.id, newStatus);
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35"
      role="dialog"
      aria-modal="true"
      aria-label={`${district.name} district profile`}
    >
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="tk-glass-strong tk-animate-drawer relative z-10 flex h-full w-full max-w-[560px] flex-col border-l">
        {/* Sticky Header */}
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 px-4 py-3.5 sm:px-5 sm:py-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-slate-900">
                {district.name}
              </h2>
              <span className="text-xs font-medium text-slate-500">
                {district.region} Region
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <label
                htmlFor="drawer-district-status"
                className="text-xs font-medium text-slate-600"
              >
                Status:
              </label>
              <select
                id="drawer-district-status"
                disabled={!canEdit || updatingStatus}
                value={district.status}
                onChange={(e) =>
                  handleStatusChange(e.target.value as DistrictStatus)
                }
                className="h-7 rounded border border-slate-300 bg-white px-2 text-xs font-medium text-slate-800 focus:border-emerald-800 focus:outline-none disabled:opacity-60"
              >
                {(Object.keys(DISTRICT_STATUS_META) as DistrictStatus[]).map(
                  (key) => (
                    <option key={key} value={key}>
                      {DISTRICT_STATUS_META[key].label}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const headers = [
                  "Institution",
                  "Type",
                  "Contact Person",
                  "Stage",
                  "MoU Status",
                  "Est. Value (INR)",
                ];
                const rows = districtInstitutions.map((i) => [
                  i.name,
                  i.institution_type,
                  i.contact_person,
                  i.pipeline_stage,
                  i.mou_status,
                  i.est_value_inr,
                ]);
                const csv = buildCsv(headers, rows);
                const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `${district.id}-colleges.csv`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              aria-label="Export district CSV"
              title="Export District CSV"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
            {canEdit && (
              <button
                type="button"
                onClick={() => onAddInstitution(district.id)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-900 px-3 text-xs font-medium text-white hover:bg-emerald-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Institution
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close district drawer"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:space-y-6 sm:p-5">
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { label: "Institutions", value: districtInstitutions.length },
              { label: "Signed MoUs", value: signedMous },
              { label: "Discussions", value: discussions },
              { label: "CoEs", value: coes },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2"
              >
                <div className="text-[11px] font-medium text-slate-500">
                  {stat.label}
                </div>
                <div className="mt-0.5 text-lg font-bold tabular-nums text-slate-900">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>

          {/* Institutions List */}
          <section>
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Building2 className="h-3.5 w-3.5" />
              Institutions ({districtInstitutions.length})
            </h3>
            {districtInstitutions.length === 0 ? (
              <div className="rounded-md border border-dashed border-slate-300 px-4 py-5 text-center text-xs text-slate-500">
                No institutions registered in {district.name} yet.
              </div>
            ) : (
              <div className="space-y-2">
                {districtInstitutions.map((inst) => {
                  const stageMeta = PIPELINE_STAGES.find(
                    (s) => s.stage === inst.pipeline_stage
                  );
                  return (
                    <div
                      key={inst.id}
                      className="flex items-start justify-between rounded-md border border-slate-200 p-3 hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-slate-900">
                          {inst.name}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {inst.institution_type} • {inst.contact_person}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">
                            Stage {inst.pipeline_stage}: {stageMeta?.shortLabel}
                          </span>
                          <span className="font-medium tabular-nums text-slate-700">
                            {formatInr(inst.est_value_inr)}
                          </span>
                        </div>
                      </div>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onEditInstitution(inst)}
                          aria-label={`Edit ${inst.name}`}
                          className="ml-2 rounded p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Pending Follow-ups */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                Pending Follow-ups ({districtFollowUps.length})
              </h3>
              {canEdit && onCreateFollowUp && districtInstitutions.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setFuInstId(districtInstitutions[0]?.id ?? "");
                    setSchedulingFu((v) => !v);
                  }}
                  className="text-[11px] font-medium text-blue-600 hover:underline"
                >
                  {schedulingFu ? "Close" : "+ Schedule"}
                </button>
              )}
            </div>

            {schedulingFu && onCreateFollowUp && districtInstitutions.length > 0 && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const targetInst = fuInstId || districtInstitutions[0]!.id;
                  await onCreateFollowUp(targetInst, district.id, fuDate, fuNotes);
                  setFuNotes("");
                  setSchedulingFu(false);
                }}
                className="mb-3 space-y-2 rounded-lg border border-blue-200 bg-blue-50/40 p-3 text-xs"
              >
                <select
                  value={fuInstId || districtInstitutions[0]!.id}
                  onChange={(e) => setFuInstId(e.target.value)}
                  className="h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs"
                >
                  {districtInstitutions.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <input
                    type="date"
                    required
                    value={fuDate}
                    onChange={(e) => setFuDate(e.target.value)}
                    className="h-8 rounded border border-slate-300 bg-white px-2 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={fuNotes}
                    onChange={(e) => setFuNotes(e.target.value)}
                    placeholder="Follow-up action..."
                    className="h-8 flex-1 rounded border border-slate-300 bg-white px-2.5 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="h-7 rounded bg-blue-600 px-3 text-[11px] font-medium text-white hover:bg-blue-700"
                >
                  Save Follow-up
                </button>
              </form>
            )}
            {districtFollowUps.length === 0 ? (
              <p className="text-xs text-slate-500">No pending follow-ups.</p>
            ) : (
              <div className="space-y-2">
                {districtFollowUps.map((fu) => {
                  const inst = districtInstitutions.find(
                    (i) => i.id === fu.institution_id
                  );
                  const overdue = isOverdue(fu.scheduled_date);
                  return (
                    <div
                      key={fu.id}
                      className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-slate-900">
                          {inst?.name ?? "Institution"}
                        </div>
                        <div className="text-xs text-slate-600">{fu.notes}</div>
                        <div
                          className={`mt-1 text-[11px] font-medium tabular-nums ${
                            overdue ? "text-red-700" : "text-slate-500"
                          }`}
                        >
                          {formatDateShort(fu.scheduled_date)}
                          {overdue ? " (Overdue)" : ""}
                        </div>
                      </div>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onCompleteFollowUp(fu.id)}
                          className="ml-2 inline-flex shrink-0 items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-900"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Done
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Call & Visit Logs */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <PhoneCall className="h-3.5 w-3.5" />
                Calls &amp; Visits ({districtComms.length})
              </h3>
              {canEdit && onLogCommunication && districtInstitutions.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCommInstId(districtInstitutions[0]?.id ?? "");
                    setLoggingComm((v) => !v);
                  }}
                  className="text-[11px] font-medium text-blue-600 hover:underline"
                >
                  {loggingComm ? "Close" : "+ Log Call / Visit"}
                </button>
              )}
            </div>

            {loggingComm && onLogCommunication && districtInstitutions.length > 0 && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await onLogCommunication({
                    institution_id: commInstId || districtInstitutions[0]!.id,
                    district_id: district.id,
                    channel: commChannel,
                    outcome: commOutcome,
                    notes: commNotes,
                  });
                  setCommNotes("");
                  setLoggingComm(false);
                }}
                className="mb-3 space-y-2 rounded-lg border border-blue-200 bg-blue-50/40 p-3 text-xs"
              >
                <select
                  value={commInstId || districtInstitutions[0]!.id}
                  onChange={(e) => setCommInstId(e.target.value)}
                  className="h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs"
                >
                  {districtInstitutions.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={commChannel}
                    onChange={(e) => setCommChannel(e.target.value as CommChannel)}
                    className="h-8 rounded border border-slate-300 bg-white px-2 text-xs"
                  >
                    <option value="Call">Call</option>
                    <option value="Campus Visit">Campus Visit</option>
                    <option value="Email">Email</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Online Demo">Online Demo</option>
                  </select>
                  <select
                    value={commOutcome}
                    onChange={(e) => setCommOutcome(e.target.value as CommOutcome)}
                    className="h-8 rounded border border-slate-300 bg-white px-2 text-xs"
                  >
                    <option value="Interested">Interested</option>
                    <option value="Callback">Callback</option>
                    <option value="Proposal Requested">Proposal Requested</option>
                    <option value="Not Reachable">Not Reachable</option>
                    <option value="Declined">Declined</option>
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={commNotes}
                  onChange={(e) => setCommNotes(e.target.value)}
                  placeholder="Summary of call/visit..."
                  className="h-8 w-full rounded border border-slate-300 bg-white px-2.5 text-xs"
                />
                <button
                  type="submit"
                  className="h-7 rounded bg-blue-600 px-3 text-[11px] font-medium text-white hover:bg-blue-700"
                >
                  Log Interaction
                </button>
              </form>
            )}

            {districtComms.length === 0 ? (
              <p className="text-xs text-slate-500">No calls or visits logged yet.</p>
            ) : (
              <div className="space-y-2">
                {districtComms.map((c) => {
                  const inst = districtInstitutions.find((i) => i.id === c.institution_id);
                  return (
                    <div
                      key={c.id}
                      className="rounded-md border border-slate-200 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-slate-900">
                          {inst?.name ?? "Institution"}
                        </span>
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-blue-700">
                          {c.channel} • {c.outcome}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600">{c.notes}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* MoU & Document Vault */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <FileText className="h-3.5 w-3.5" />
                MoU &amp; Documents ({districtDocs.length})
              </h3>
              {canEdit && onSaveDocument && districtInstitutions.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setDocInstId(districtInstitutions[0]?.id ?? "");
                    setUploadingDoc((v) => !v);
                  }}
                  className="text-[11px] font-medium text-blue-600 hover:underline"
                >
                  {uploadingDoc ? "Close" : "+ Upload File"}
                </button>
              )}
            </div>

            {uploadingDoc && onSaveDocument && districtInstitutions.length > 0 && (
              <div className="mb-3 space-y-2 rounded-lg border border-blue-200 bg-blue-50/40 p-3 text-xs">
                <select
                  value={docInstId || districtInstitutions[0]!.id}
                  onChange={(e) => setDocInstId(e.target.value)}
                  className="h-8 w-full rounded border border-slate-300 bg-white px-2 text-xs"
                >
                  {districtInstitutions.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as DocumentType)}
                    className="h-8 rounded border border-slate-300 bg-white px-2 text-xs"
                  >
                    <option value="MoU">MoU</option>
                    <option value="Proposal">Proposal</option>
                    <option value="Invoice">Invoice</option>
                    <option value="CoE Charter">CoE Charter</option>
                    <option value="Other">Other</option>
                  </select>
                  <input
                    type="text"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="Document title..."
                    className="h-8 rounded border border-slate-300 bg-white px-2 text-xs"
                  />
                </div>
                <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded border border-dashed border-slate-300 bg-white py-2 text-xs font-medium text-slate-700 hover:border-blue-500">
                  <Upload className="h-3.5 w-3.5 text-blue-600" />
                  {docBusy ? "Uploading..." : "Select PDF / DOCX / Image"}
                  <input
                    type="file"
                    disabled={docBusy}
                    accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setDocBusy(true);
                      try {
                        const supabase = createClient();
                        const targetInst = docInstId || districtInstitutions[0]!.id;
                        const path = `${district.id}/${targetInst}/${Date.now()}-${file.name}`;
                        const { error: upErr } = await supabase.storage
                          .from("mou-documents")
                          .upload(path, file);
                        if (!upErr) {
                          const { data: pub } = supabase.storage
                            .from("mou-documents")
                            .getPublicUrl(path);
                          await onSaveDocument({
                            institution_id: targetInst,
                            district_id: district.id,
                            title: docTitle.trim() || file.name,
                            doc_type: docType,
                            file_path: path,
                            file_url: pub.publicUrl,
                            file_size_bytes: file.size,
                          });
                          setDocTitle("");
                          setUploadingDoc(false);
                        }
                      } finally {
                        setDocBusy(false);
                      }
                    }}
                  />
                </label>
              </div>
            )}

            {districtDocs.length === 0 ? (
              <p className="text-xs text-slate-500">No documents uploaded yet.</p>
            ) : (
              <div className="space-y-2">
                {districtDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-slate-900">
                        {doc.title}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {doc.doc_type} • {formatDateShort(doc.created_at)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <a
                        href={doc.file_url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${doc.title}`}
                        className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      {userRole === "admin" && onDeleteDocument && (
                        <button
                          type="button"
                          onClick={() => onDeleteDocument(doc.id, doc.file_path)}
                          aria-label={`Delete ${doc.title}`}
                          className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Activity Log */}
          <section>
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              Recent Activity
            </h3>
            {districtLogs.length === 0 ? (
              <p className="text-xs text-slate-500">No recorded activity yet.</p>
            ) : (
              <ul className="space-y-2 border-l border-slate-200 pl-3">
                {districtLogs.map((log) => (
                  <li key={log.id} className="text-xs">
                    <div className="text-slate-800">{log.summary}</div>
                    <div className="text-[11px] tabular-nums text-slate-400">
                      {formatDateShort(log.created_at)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
