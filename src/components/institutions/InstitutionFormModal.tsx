"use client";

import { useEffect, useState } from "react";
import { X, AlertCircle, Loader2 } from "lucide-react";
import type {
  CoeStatus,
  District,
  Institution,
  InstitutionType,
  MouStatus,
  Profile,
} from "@/types/database";
import {
  COE_STATUS_LABELS,
  INSTITUTION_TYPES,
  MOU_STATUS_LABELS,
  PIPELINE_STAGES,
} from "@/lib/constants/districts";
import type { InstitutionInput } from "@/lib/validators/institution";

interface InstitutionFormModalProps {
  open: boolean;
  initialDistrictId?: string | null;
  editingInstitution: Institution | null;
  districts: District[];
  profiles: Profile[];
  onClose: () => void;
  onSave: (
    data: InstitutionInput,
    editingId?: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function InstitutionFormModal({
  open,
  initialDistrictId,
  editingInstitution,
  districts,
  profiles,
  onClose,
  onSave,
}: InstitutionFormModalProps) {
  const [districtId, setDistrictId] = useState(
    editingInstitution?.district_id ?? initialDistrictId ?? districts[0]?.id ?? "chennai"
  );
  const [name, setName] = useState(editingInstitution?.name ?? "");
  const [institutionType, setInstitutionType] = useState<InstitutionType>(
    editingInstitution?.institution_type ?? "Engineering College"
  );
  const [department, setDepartment] = useState(editingInstitution?.department ?? "");
  const [contactPerson, setContactPerson] = useState(
    editingInstitution?.contact_person ?? ""
  );
  const [designation, setDesignation] = useState(
    editingInstitution?.designation ?? ""
  );
  const [mobile, setMobile] = useState(editingInstitution?.mobile ?? "");
  const [email, setEmail] = useState(editingInstitution?.email ?? "");
  const [pipelineStage, setPipelineStage] = useState<number>(
    editingInstitution?.pipeline_stage ?? 1
  );
  const [mouStatus, setMouStatus] = useState<MouStatus>(
    editingInstitution?.mou_status ?? "not_signed"
  );
  const [coeStatus, setCoeStatus] = useState<CoeStatus>(
    editingInstitution?.coe_status ?? "none"
  );
  const [mouSigningDate, setMouSigningDate] = useState(
    editingInstitution?.mou_signing_date ?? ""
  );
  const [mouExpiryDate, setMouExpiryDate] = useState(
    editingInstitution?.mou_expiry_date ?? ""
  );
  const [lastFollowupDate, setLastFollowupDate] = useState(
    editingInstitution?.last_followup_date ?? ""
  );
  const [nextFollowupDate, setNextFollowupDate] = useState(
    editingInstitution?.next_followup_date ?? ""
  );
  const [programmesConducted, setProgrammesConducted] = useState(
    String(editingInstitution?.programmes_conducted ?? 0)
  );
  const [estValueInr, setEstValueInr] = useState(
    String(editingInstitution?.est_value_inr ?? 0)
  );
  const [mouDocRef, setMouDocRef] = useState(editingInstitution?.mou_doc_ref ?? "");
  const [remarks, setRemarks] = useState(editingInstitution?.remarks ?? "");
  const [assignedTo, setAssignedTo] = useState(
    editingInstitution?.assigned_to ?? ""
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setDistrictId(
      editingInstitution?.district_id ??
        initialDistrictId ??
        districts[0]?.id ??
        "chennai"
    );
    setName(editingInstitution?.name ?? "");
    setInstitutionType(
      editingInstitution?.institution_type ?? "Engineering College"
    );
    setDepartment(editingInstitution?.department ?? "");
    setContactPerson(editingInstitution?.contact_person ?? "");
    setDesignation(editingInstitution?.designation ?? "");
    setMobile(editingInstitution?.mobile ?? "");
    setEmail(editingInstitution?.email ?? "");
    setPipelineStage(editingInstitution?.pipeline_stage ?? 1);
    setMouStatus(editingInstitution?.mou_status ?? "not_signed");
    setCoeStatus(editingInstitution?.coe_status ?? "none");
    setMouSigningDate(editingInstitution?.mou_signing_date ?? "");
    setMouExpiryDate(editingInstitution?.mou_expiry_date ?? "");
    setLastFollowupDate(editingInstitution?.last_followup_date ?? "");
    setNextFollowupDate(editingInstitution?.next_followup_date ?? "");
    setProgrammesConducted(String(editingInstitution?.programmes_conducted ?? 0));
    setEstValueInr(String(editingInstitution?.est_value_inr ?? 0));
    setMouDocRef(editingInstitution?.mou_doc_ref ?? "");
    setRemarks(editingInstitution?.remarks ?? "");
    setAssignedTo(editingInstitution?.assigned_to ?? "");
  }, [open, editingInstitution, initialDistrictId, districts]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape" && open) onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const result = await onSave(
        {
          district_id: districtId,
          name,
          institution_type: institutionType,
          department,
          contact_person: contactPerson,
          designation,
          mobile,
          email,
          pipeline_stage: pipelineStage,
          mou_status: mouStatus,
          coe_status: coeStatus,
          mou_signing_date: mouSigningDate,
          mou_expiry_date: mouExpiryDate,
          last_followup_date: lastFollowupDate,
          next_followup_date: nextFollowupDate,
          programmes_conducted: Number(programmesConducted) || 0,
          est_value_inr: Number(estValueInr) || 0,
          mou_doc_ref: mouDocRef,
          remarks,
          assigned_to: assignedTo || null,
        },
        editingInstitution?.id
      );

      if (!result.ok) {
        setError(result.error ?? "Failed to save institution.");
      } else {
        onClose();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingInstitution ? "Edit Institution" : "Add Institution"}
    >
      <form
        onSubmit={handleSubmit}
        className="tk-glass-strong tk-animate-modal flex max-h-[90vh] sm:max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl"
      >
        {/* Sticky Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {editingInstitution
                ? "Edit Institutional Partnership"
                : "Register Institutional Partnership"}
            </h2>
            <p className="text-xs text-slate-500">
              Track outreach, pipeline stage, MoU status, and follow-up schedule
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Section 1: Institution */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                District *
              </label>
              <select
                required
                value={districtId}
                onChange={(e) => setDistrictId(e.target.value)}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Institution Type *
              </label>
              <select
                required
                value={institutionType}
                onChange={(e) =>
                  setInstitutionType(e.target.value as InstitutionType)
                }
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none"
              >
                {INSTITUTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Institution Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Mohammed Sathak A.J. College of Engineering"
                className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Department / School
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. ECE / Robotics"
                className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Assigned Coordinator
              </label>
              <select
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none"
              >
                <option value="">Unassigned</option>
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Section 2: Point of Contact */}
          <div className="border-t border-slate-100 pt-4">
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Point of Contact
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Contact Person *
                </label>
                <input
                  type="text"
                  required
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="Dr. / Prof. Name"
                  className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Designation
                </label>
                <input
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="Principal / HOD / Placement Officer"
                  className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@college.edu"
                  className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Pipeline & MoU */}
          <div className="border-t border-slate-100 pt-4">
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pipeline &amp; MoU Tracking
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Pipeline Stage *
                </label>
                <select
                  value={pipelineStage}
                  onChange={(e) => setPipelineStage(Number(e.target.value))}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none"
                >
                  {PIPELINE_STAGES.map((s) => (
                    <option key={s.stage} value={s.stage}>
                      {s.stage}. {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  MoU Status *
                </label>
                <select
                  value={mouStatus}
                  onChange={(e) => setMouStatus(e.target.value as MouStatus)}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none"
                >
                  {(Object.keys(MOU_STATUS_LABELS) as MouStatus[]).map((k) => (
                    <option key={k} value={k}>
                      {MOU_STATUS_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Centre of Excellence
                </label>
                <select
                  value={coeStatus}
                  onChange={(e) => setCoeStatus(e.target.value as CoeStatus)}
                  className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none"
                >
                  {(Object.keys(COE_STATUS_LABELS) as CoeStatus[]).map((k) => (
                    <option key={k} value={k}>
                      {COE_STATUS_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  MoU Signing Date
                </label>
                <input
                  type="date"
                  value={mouSigningDate}
                  onChange={(e) => setMouSigningDate(e.target.value)}
                  className="h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  MoU Expiry Date
                </label>
                <input
                  type="date"
                  value={mouExpiryDate}
                  onChange={(e) => setMouExpiryDate(e.target.value)}
                  className="h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Next Follow-up
                </label>
                <input
                  type="date"
                  value={nextFollowupDate}
                  onChange={(e) => setNextFollowupDate(e.target.value)}
                  className="h-9 w-full rounded-md border border-slate-300 px-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Commercials & Notes */}
          <div className="border-t border-slate-100 pt-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Programmes Conducted
                </label>
                <input
                  type="number"
                  min={0}
                  value={programmesConducted}
                  onChange={(e) => setProgrammesConducted(e.target.value)}
                  className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm tabular-nums text-slate-900 focus:border-emerald-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Est. Value (₹ INR)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={estValueInr}
                  onChange={(e) => setEstValueInr(e.target.value)}
                  className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm tabular-nums text-slate-900 focus:border-emerald-800 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  MoU Reference ID
                </label>
                <input
                  type="text"
                  value={mouDocRef}
                  onChange={(e) => setMouDocRef(e.target.value)}
                  placeholder="TK-MOU-2026-001"
                  className="h-9 w-full rounded-md border border-slate-300 px-3 font-mono text-xs text-slate-900 focus:border-emerald-800 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Remarks &amp; Discussion Notes
                </label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Key outcomes, lab requirements, decision-maker notes..."
                  className="w-full rounded-md border border-slate-300 p-2.5 text-sm text-slate-900 focus:border-emerald-800 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-md border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-900 px-4 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {saving ? "Saving..." : "Save Partnership Record"}
          </button>
        </div>
      </form>
    </div>
  );
}
