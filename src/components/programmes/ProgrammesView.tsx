"use client";

import { useMemo, useState } from "react";
import { Plus, Users, IndianRupee, GraduationCap, Loader2, X, Download, Star } from "lucide-react";
import { CountingNumber } from "@animate-ui/react/primitives/texts/counting-number";
import { SlidingNumber } from "@animate-ui/react/primitives/texts/sliding-number";
import type {
  District,
  Institution,
  Programme,
  ProgrammeCategory,
  ProgrammeStatus,
  UserRole,
} from "@/types/database";
import type { ProgrammeInput } from "@/lib/validators/institution";
import { buildCsv, formatDateShort, formatInr } from "@/lib/utils/format";
import { computeTrainerUtilization } from "@/lib/utils/kpi";

interface ProgrammesViewProps {
  programmes: Programme[];
  institutions: Institution[];
  districts: District[];
  userRole: UserRole;
  onCreateProgramme: (
    input: ProgrammeInput
  ) => Promise<{ ok: boolean; error?: string }>;
  onUpdateStatus: (id: string, status: ProgrammeStatus) => Promise<void>;
  onRecordPayment?: (id: string, collectedInr: number) => Promise<void>;
}

const CATEGORIES: ProgrammeCategory[] = [
  "Workshop",
  "Bootcamp",
  "FDP",
  "CoE Lab",
  "Hackathon",
  "Internship",
];

const STATUS_STYLES: Record<ProgrammeStatus, string> = {
  scheduled: "bg-blue-50 text-blue-700",
  ongoing: "bg-amber-50 text-amber-800",
  completed: "bg-emerald-50 text-emerald-800",
  cancelled: "bg-slate-100 text-slate-600",
};

export function ProgrammesView({
  programmes,
  institutions,
  districts,
  userRole,
  onCreateProgramme,
  onUpdateStatus,
  onRecordPayment,
}: ProgrammesViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<ProgrammeStatus | "all">("all");
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [paymentDraft, setPaymentDraft] = useState("");

  const [institutionId, setInstitutionId] = useState(institutions[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ProgrammeCategory>("Workshop");
  const [trainerName, setTrainerName] = useState("");
  const [studentsCount, setStudentsCount] = useState("60");
  const [startDate, setStartDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [status, setStatus] = useState<ProgrammeStatus>("scheduled");
  const [invoicedInr, setInvoicedInr] = useState("0");
  const [collectedInr, setCollectedInr] = useState("0");
  const [rating, setRating] = useState("");
  const [feedbackNotes, setFeedbackNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canEdit = userRole === "admin" || userRole === "coordinator";

  const instMap = useMemo(
    () => new Map(institutions.map((i) => [i.id, i])),
    [institutions]
  );
  const distMap = useMemo(
    () => new Map(districts.map((d) => [d.id, d.name])),
    [districts]
  );

  const filtered = useMemo(
    () =>
      statusFilter === "all"
        ? programmes
        : programmes.filter((p) => p.status === statusFilter),
    [programmes, statusFilter]
  );

  const trainers = useMemo(
    () => computeTrainerUtilization(programmes),
    [programmes]
  );

  const totals = useMemo(() => {
    let students = 0;
    let invoiced = 0;
    let collected = 0;
    for (const p of programmes) {
      if (p.status !== "cancelled") {
        students += p.students_count;
        invoiced += Number(p.invoiced_inr || 0);
        collected += Number(p.collected_inr || 0);
      }
    }
    return { students, invoiced, collected };
  }, [programmes]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const inst = instMap.get(institutionId);
    if (!inst) {
      setError("Please select an institution first.");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const res = await onCreateProgramme({
        institution_id: inst.id,
        district_id: inst.district_id,
        title,
        category,
        trainer_name: trainerName,
        students_count: Number(studentsCount) || 0,
        start_date: startDate,
        end_date: null,
        status,
        invoiced_inr: Number(invoicedInr) || 0,
        collected_inr: Number(collectedInr) || 0,
        rating: rating ? Number(rating) : null,
        feedback_notes: feedbackNotes || null,
      });
      if (!res.ok) {
        setError(res.error ?? "Failed to create programme.");
      } else {
        setModalOpen(false);
        setTitle("");
      }
    } finally {
      setSaving(false);
    }
  }

  function handleExportProgrammesCsv() {
    const headers = [
      "Title",
      "Category",
      "Institution",
      "District",
      "Trainer",
      "Students",
      "Start Date",
      "Invoiced (INR)",
      "Collected (INR)",
      "Balance (INR)",
      "Rating",
      "Status",
    ];
    const rows = filtered.map((p) => [
      p.title,
      p.category,
      instMap.get(p.institution_id)?.name ?? "",
      distMap.get(p.district_id) ?? p.district_id,
      p.trainer_name ?? "",
      p.students_count,
      p.start_date,
      p.invoiced_inr,
      p.collected_inr,
      Math.max(0, Number(p.invoiced_inr || 0) - Number(p.collected_inr || 0)),
      p.rating ?? "",
      p.status,
    ]);
    const csv = buildCsv(headers, rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `techknots-programmes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Programmes &amp; Delivery
          </h1>
          <p className="text-xs text-slate-500">
            Track workshops, bootcamps, FDPs, student reach, ratings, and invoiced vs. collected revenue
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportProgrammesCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          {canEdit && (
            <button
              type="button"
              disabled={institutions.length === 0}
              onClick={() => {
                setInstitutionId(institutions[0]?.id ?? "");
                setModalOpen(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-900 px-3.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Schedule Programme
            </button>
          )}
        </div>
      </div>

      {/* Revenue & Delivery Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="tk-glass-card tk-spatial-card rounded-xl p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
            <GraduationCap className="h-3.5 w-3.5 text-emerald-700" />
            Total Programmes
          </div>
          <div className="mt-1 text-xl font-bold tabular-nums text-slate-900">
            <SlidingNumber number={programmes.length} fromNumber={0} />
          </div>
        </div>
        <div className="tk-glass-card tk-spatial-card rounded-xl p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
            <Users className="h-3.5 w-3.5 text-emerald-700" />
            Students Trained
          </div>
          <div className="mt-1 text-xl font-bold tabular-nums text-slate-900">
            <CountingNumber
              number={totals.students}
              fromNumber={0}
              thousandSeparator=","
            />
          </div>
        </div>
        <div className="tk-glass-card tk-spatial-card rounded-xl p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
            <IndianRupee className="h-3.5 w-3.5 text-amber-600" />
            Invoiced Revenue
          </div>
          <div className="mt-1 text-xl font-bold tabular-nums text-slate-900">
            ₹
            <CountingNumber
              number={totals.invoiced}
              fromNumber={0}
              thousandSeparator=","
            />
          </div>
        </div>
        <div className="tk-glass-card tk-spatial-card rounded-xl p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
            <IndianRupee className="h-3.5 w-3.5 text-emerald-700" />
            Collected Revenue
          </div>
          <div className="mt-1 text-xl font-bold tabular-nums text-emerald-700">
            ₹
            <CountingNumber
              number={totals.collected}
              fromNumber={0}
              thousandSeparator=","
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <span className="text-xs font-semibold text-slate-800">
            Delivery Ledger ({filtered.length})
          </span>
          <select
            aria-label="Filter programmes by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as ProgrammeStatus | "all")
            }
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {/* Mobile Cards */}
        <div className="divide-y divide-slate-100 md:hidden">
          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-slate-500">
              {institutions.length === 0
                ? "Register an institution first to schedule programmes."
                : "No programmes scheduled yet."}
            </div>
          ) : (
            filtered.map((p) => {
              const inst = instMap.get(p.institution_id);
              const balance = Math.max(
                0,
                Number(p.invoiced_inr || 0) - Number(p.collected_inr || 0)
              );
              return (
                <div key={p.id} className="space-y-2 p-3.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900">{p.title}</div>
                      <div className="text-[11px] text-slate-500">
                        {inst?.name ?? "Institution"} • {p.category}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLES[p.status]}`}
                    >
                      {p.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2 text-[11px] tabular-nums">
                    <div>
                      <div className="text-slate-500">Invoiced</div>
                      <div className="font-semibold text-slate-900">
                        {formatInr(p.invoiced_inr)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Collected</div>
                      <div className="font-semibold text-emerald-700">
                        {formatInr(p.collected_inr)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Balance</div>
                      <div className="font-semibold text-amber-700">
                        {formatInr(balance)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      {p.students_count} students • {p.trainer_name || "No trainer"}
                    </span>
                    <span className="tabular-nums">{formatDateShort(p.start_date)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-2.5">Programme &amp; Category</th>
                <th className="px-4 py-2.5">Institution &amp; District</th>
                <th className="px-4 py-2.5">Trainer</th>
                <th className="px-4 py-2.5 text-right">Students</th>
                <th className="px-4 py-2.5">Start Date</th>
                <th className="px-4 py-2.5 text-right">Invoiced</th>
                <th className="px-4 py-2.5 text-right">Collected</th>
                <th className="px-4 py-2.5 text-right">Balance</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-10 text-center text-xs text-slate-500"
                  >
                    {institutions.length === 0
                      ? "Register an institution first to schedule programmes."
                      : "No programmes scheduled yet."}
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const inst = instMap.get(p.institution_id);
                  const balance = Math.max(
                    0,
                    Number(p.invoiced_inr || 0) - Number(p.collected_inr || 0)
                  );
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{p.title}</div>
                        <div className="text-[11px] text-slate-500">{p.category}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-slate-800">
                          {inst?.name ?? "Institution"}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {distMap.get(p.district_id) ?? p.district_id}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {p.trainer_name || "—"}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-800">
                        {p.students_count}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-slate-600">
                        {formatDateShort(p.start_date)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-800">
                        {formatInr(p.invoiced_inr)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums text-emerald-700">
                        {editingPaymentId === p.id && onRecordPayment ? (
                          <div className="inline-flex items-center gap-1">
                            <input
                              type="number"
                              min={0}
                              value={paymentDraft}
                              onChange={(e) => setPaymentDraft(e.target.value)}
                              className="h-7 w-24 rounded border border-slate-300 px-1.5 text-right text-xs tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                await onRecordPayment(
                                  p.id,
                                  Number(paymentDraft) || 0
                                );
                                setEditingPaymentId(null);
                              }}
                              className="rounded bg-blue-600 px-2 py-1 text-[10px] font-medium text-white"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!canEdit || !onRecordPayment}
                            onClick={() => {
                              setEditingPaymentId(p.id);
                              setPaymentDraft(String(p.collected_inr));
                            }}
                            className="hover:underline disabled:no-underline"
                            title={canEdit ? "Click to record payment" : undefined}
                          >
                            {formatInr(p.collected_inr)}
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <span
                          className={
                            balance > 0
                              ? "font-medium text-amber-700"
                              : "text-slate-400"
                          }
                        >
                          {formatInr(balance)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {canEdit ? (
                          <select
                            aria-label={`Status for ${p.title}`}
                            value={p.status}
                            onChange={(e) =>
                              onUpdateStatus(p.id, e.target.value as ProgrammeStatus)
                            }
                            className={`h-7 rounded-md px-2 text-[11px] font-medium capitalize ${STATUS_STYLES[p.status]}`}
                          >
                            <option value="scheduled">Scheduled</option>
                            <option value="ongoing">Ongoing</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        ) : (
                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLES[p.status]}`}
                          >
                            {p.status}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Trainer Utilization */}
      {trainers.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Trainer Workload &amp; Revenue
          </h2>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {trainers.map((t) => (
              <div
                key={t.trainerName}
                className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
              >
                <div className="font-semibold text-slate-900">{t.trainerName}</div>
                <div className="mt-1 text-slate-600 tabular-nums">
                  {t.programmes} batches • {t.students} students
                </div>
                <div className="mt-1 flex items-center justify-between font-medium tabular-nums text-emerald-700">
                  <span>{formatInr(t.collectedInr)} collected</span>
                  {t.avgRating !== null && (
                    <span className="inline-flex items-center gap-0.5 text-amber-600">
                      <Star className="h-3 w-3 fill-amber-500" />
                      {t.avgRating}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Schedule Programme"
        >
          <form
            onSubmit={handleSubmit}
            className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">
                Schedule Training Programme
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4 text-xs">
              {error && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-red-800">
                  {error}
                </div>
              )}
              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  Institution *
                </label>
                <select
                  required
                  value={institutionId}
                  onChange={(e) => setInstitutionId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
                >
                  {institutions.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} ({distMap.get(i.district_id) ?? i.district_id})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="mb-1 block font-medium text-slate-700">
                    Programme Title *
                  </label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. 5-Day Industrial IoT Bootcamp"
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProgrammeCategory)}
                    className="h-9 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">
                    Lead Trainer
                  </label>
                  <input
                    value={trainerName}
                    onChange={(e) => setTrainerName(e.target.value)}
                    placeholder="Trainer name"
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">
                    Students Count
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={studentsCount}
                    onChange={(e) => setStudentsCount(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">
                    Invoiced (₹ INR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={invoicedInr}
                    onChange={(e) => setInvoicedInr(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">
                    Collected (₹ INR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={collectedInr}
                    onChange={(e) => setCollectedInr(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProgrammeStatus)}
                    className="h-9 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
                  >
                    <option value="scheduled">Scheduled</option>
                    <option value="ongoing">Ongoing</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">
                    Student Rating (1–5)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    step={0.1}
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    placeholder="e.g. 4.8"
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm tabular-nums"
                  />
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block font-medium text-slate-700">
                    Batch Feedback Notes
                  </label>
                  <input
                    type="text"
                    value={feedbackNotes}
                    onChange={(e) => setFeedbackNotes(e.target.value)}
                    placeholder="Student & faculty feedback summary..."
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-medium text-white hover:bg-blue-700"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Programme
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
