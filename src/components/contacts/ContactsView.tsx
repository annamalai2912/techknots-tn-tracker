"use client";

import { useMemo, useState } from "react";
import {
  Phone,
  Mail,
  MessageCircle,
  Plus,
  Search,
  Users,
  X,
  Trash2,
  CheckSquare,
} from "lucide-react";
import type {
  Contact,
  ContactPriority,
  District,
  Institution,
  Profile,
  UserRole,
} from "@/types/database";
import { PIPELINE_STAGES } from "@/lib/constants/districts";
import { formatDateShort } from "@/lib/utils/format";
import type { ContactInput } from "@/lib/validators/institution";

interface ContactsViewProps {
  contacts: Contact[];
  institutions: Institution[];
  districts: District[];
  profiles: Profile[];
  userRole: UserRole;
  onCreateContact: (input: ContactInput) => Promise<{ ok: boolean; error?: string }>;
  onUpdateContact: (
    id: string,
    input: Partial<ContactInput>
  ) => Promise<{ ok: boolean; error?: string }>;
  onBulkAssign: (ids: string[], assignedTo: string) => Promise<void>;
  onBulkMoveStage: (ids: string[], stage: number) => Promise<void>;
  onDeleteContact: (id: string) => Promise<void>;
}

const PRIORITY_STYLES: Record<ContactPriority, string> = {
  High: "bg-red-50 text-red-700",
  Medium: "bg-amber-50 text-amber-800",
  Low: "bg-slate-100 text-slate-600",
};

export function ContactsView({
  contacts,
  institutions,
  districts,
  profiles,
  userRole,
  onCreateContact,
  onUpdateContact,
  onBulkAssign,
  onBulkMoveStage,
  onDeleteContact,
}: ContactsViewProps) {
  const [search, setSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState<ContactPriority | "all">("all");
  const [stageFilter, setStageFilter] = useState<number | "all">("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkAssignee, setBulkAssignee] = useState(profiles[0]?.id ?? "");
  const [bulkStage, setBulkStage] = useState(2);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [instId, setInstId] = useState(institutions[0]?.id ?? "");
  const [name, setName] = useState("");
  const [designation, setDesignation] = useState("HOD");
  const [department, setDepartment] = useState("CSE");
  const [mobile, setMobile] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [priority, setPriority] = useState<ContactPriority>("Medium");
  const [stage, setStage] = useState(1);
  const [assignedTo, setAssignedTo] = useState("");
  const [nextFollowup, setNextFollowup] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const canEdit = userRole === "admin" || userRole === "coordinator";
  const isAdmin = userRole === "admin";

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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter((c) => {
      if (districtFilter !== "all" && c.district_id !== districtFilter) return false;
      if (priorityFilter !== "all" && c.priority !== priorityFilter) return false;
      if (stageFilter !== "all" && c.pipeline_stage !== stageFilter) return false;
      if (q) {
        const instName = instMap.get(c.institution_id)?.name.toLowerCase() ?? "";
        const distName = distMap.get(c.district_id)?.toLowerCase() ?? "";
        const match =
          c.name.toLowerCase().includes(q) ||
          c.department.toLowerCase().includes(q) ||
          c.designation.toLowerCase().includes(q) ||
          (c.mobile ?? "").includes(q) ||
          instName.includes(q) ||
          distName.includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [contacts, districtFilter, priorityFilter, stageFilter, search, instMap, distMap]);

  function openNew() {
    setEditing(null);
    setInstId(institutions[0]?.id ?? "");
    setName("");
    setDesignation("HOD");
    setDepartment("CSE");
    setMobile("");
    setWhatsapp("");
    setEmail("");
    setPriority("Medium");
    setStage(1);
    setAssignedTo(profiles[0]?.id ?? "");
    setNextFollowup("");
    setNotes("");
    setError(null);
    setModalOpen(true);
  }

  function openEdit(c: Contact) {
    setEditing(c);
    setInstId(c.institution_id);
    setName(c.name);
    setDesignation(c.designation);
    setDepartment(c.department);
    setMobile(c.mobile ?? "");
    setWhatsapp(c.whatsapp ?? "");
    setEmail(c.email ?? "");
    setPriority(c.priority);
    setStage(c.pipeline_stage);
    setAssignedTo(c.assigned_to ?? "");
    setNextFollowup(c.next_followup_date ?? "");
    setNotes(c.notes ?? "");
    setError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const inst = instMap.get(instId);
    if (!inst) {
      setError("Select a valid institution.");
      return;
    }
    const payload: ContactInput = {
      institution_id: inst.id,
      district_id: inst.district_id,
      name,
      designation,
      department,
      mobile: mobile || null,
      whatsapp: whatsapp || mobile || null,
      email: email || null,
      priority,
      pipeline_stage: stage,
      assigned_to: assignedTo || null,
      next_followup_date: nextFollowup || null,
      notes: notes || null,
    };

    const res = editing
      ? await onUpdateContact(editing.id, payload)
      : await onCreateContact(payload);

    if (!res.ok) {
      setError(res.error ?? "Failed to save contact.");
    } else {
      setModalOpen(false);
    }
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function waHref(raw: string | null) {
    if (!raw) return "#";
    const digits = raw.replace(/\D/g, "");
    return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            All Contacts ({contacts.length})
          </h1>
          <p className="text-xs text-slate-500">
            Faculty, HODs, Placement Officers, and Decision-Makers with direct Call, WhatsApp &amp; Email actions
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            disabled={institutions.length === 0}
            onClick={openNew}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-900 px-3.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Contact
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="tk-glass-card flex flex-wrap items-center gap-2 rounded-xl p-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, college, mobile, dept..."
            className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 focus:border-emerald-800 focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter contacts by district"
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
        >
          <option value="all">All 38 Districts</option>
          {districts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter contacts by priority"
          value={priorityFilter}
          onChange={(e) =>
            setPriorityFilter(e.target.value as ContactPriority | "all")
          }
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
        >
          <option value="all">All Priorities</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>

        <select
          aria-label="Filter contacts by pipeline stage"
          value={stageFilter}
          onChange={(e) =>
            setStageFilter(
              e.target.value === "all" ? "all" : Number(e.target.value)
            )
          }
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
        >
          <option value="all">All Stages</option>
          {PIPELINE_STAGES.map((s) => (
            <option key={s.stage} value={s.stage}>
              {s.stage}. {s.shortLabel}
            </option>
          ))}
        </select>
      </div>

      {/* Bulk Action Bar */}
      {canEdit && selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-2.5 text-xs">
          <span className="flex items-center gap-1.5 font-semibold text-emerald-900">
            <CheckSquare className="h-4 w-4" />
            {selectedIds.size} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkAssignee}
              onChange={(e) => setBulkAssignee(e.target.value)}
              className="h-7 rounded border border-slate-300 bg-white px-2 text-xs"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={async () => {
                await onBulkAssign(Array.from(selectedIds), bulkAssignee);
                setSelectedIds(new Set());
              }}
              className="h-7 rounded bg-emerald-900 px-2.5 font-medium text-white hover:bg-emerald-800"
            >
              Assign Staff
            </button>

            <select
              value={bulkStage}
              onChange={(e) => setBulkStage(Number(e.target.value))}
              className="h-7 rounded border border-slate-300 bg-white px-2 text-xs"
            >
              {PIPELINE_STAGES.map((s) => (
                <option key={s.stage} value={s.stage}>
                  {s.stage}. {s.shortLabel}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={async () => {
                await onBulkMoveStage(Array.from(selectedIds), bulkStage);
                setSelectedIds(new Set());
              }}
              className="h-7 rounded bg-slate-800 px-2.5 font-medium text-white hover:bg-slate-700"
            >
              Move Stage
            </button>

            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="h-7 rounded border border-slate-300 bg-white px-2 text-slate-600"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Mobile Cards */}
      <div className="space-y-2.5 md:hidden">
        {filtered.length === 0 ? (
          <div className="tk-glass-card rounded-xl p-8 text-center text-xs text-slate-500">
            <Users className="mx-auto mb-2 h-6 w-6 text-slate-300" />
            No contacts found. Click &ldquo;Add Contact&rdquo; to add faculty or decision-makers.
          </div>
        ) : (
          filtered.map((c) => {
            const inst = instMap.get(c.institution_id);
            return (
              <div key={c.id} className="tk-glass-card rounded-xl p-3.5 text-xs space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => canEdit && openEdit(c)}
                      className="text-left text-sm font-semibold text-slate-900 hover:text-emerald-900"
                    >
                      {c.name}
                    </button>
                    <div className="text-[11px] text-slate-500">
                      {c.designation} • {c.department}
                    </div>
                    <div className="truncate text-[11px] font-medium text-slate-700">
                      {inst?.name ?? "Institution"} ({distMap.get(c.district_id) ?? c.district_id})
                    </div>
                  </div>
                  <span className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-semibold ${PRIORITY_STYLES[c.priority]}`}>
                    {c.priority}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {c.mobile && (
                    <a
                      href={`tel:${c.mobile}`}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700"
                    >
                      <Phone className="h-3 w-3 text-emerald-700" />
                      Call
                    </a>
                  )}
                  {(c.whatsapp || c.mobile) && (
                    <a
                      href={waHref(c.whatsapp ?? c.mobile)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 text-[11px] font-medium text-emerald-900"
                    >
                      <MessageCircle className="h-3 w-3" />
                      WhatsApp
                    </a>
                  )}
                  {c.email && (
                    <a
                      href={`mailto:${c.email}`}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700"
                    >
                      <Mail className="h-3 w-3 text-slate-500" />
                      Email
                    </a>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {canEdit && <th className="w-8 px-3 py-2.5" />}
              <th className="px-4 py-2.5">Contact &amp; Role</th>
              <th className="px-4 py-2.5">Institution &amp; District</th>
              <th className="px-4 py-2.5">Direct Actions</th>
              <th className="px-4 py-2.5">Stage</th>
              <th className="px-4 py-2.5">Priority</th>
              <th className="px-4 py-2.5">Assigned</th>
              <th className="px-4 py-2.5">Next Follow-up</th>
              {isAdmin && <th className="px-4 py-2.5 text-right">Delete</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-xs text-slate-500">
                  No contacts match your filters.
                </td>
              </tr>
            ) : (
              filtered.map((c) => {
                const inst = instMap.get(c.institution_id);
                const stageMeta = PIPELINE_STAGES.find((s) => s.stage === c.pipeline_stage);
                return (
                  <tr key={c.id} className="hover:bg-slate-50">
                    {canEdit && (
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(c.id)}
                          onChange={() => toggleSelect(c.id)}
                          aria-label={`Select ${c.name}`}
                          className="h-3.5 w-3.5 rounded border-slate-300"
                        />
                      </td>
                    )}
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => canEdit && openEdit(c)}
                        className="font-semibold text-slate-900 hover:text-emerald-900 text-left"
                      >
                        {c.name}
                      </button>
                      <div className="text-[11px] text-slate-500">
                        {c.designation} • {c.department}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{inst?.name ?? "Institution"}</div>
                      <div className="text-[11px] text-slate-500">
                        {distMap.get(c.district_id) ?? c.district_id}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {c.mobile && (
                          <a
                            href={`tel:${c.mobile}`}
                            title={c.mobile}
                            className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-emerald-900"
                          >
                            <Phone className="h-3.5 w-3.5" />
                          </a>
                        )}
                        {(c.whatsapp || c.mobile) && (
                          <a
                            href={waHref(c.whatsapp ?? c.mobile)}
                            target="_blank"
                            rel="noreferrer"
                            title="WhatsApp"
                            className="rounded border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-800 hover:bg-emerald-100"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>
                        )}
                        {c.email && (
                          <a
                            href={`mailto:${c.email}`}
                            title={c.email}
                            className="rounded border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          >
                            <Mail className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {c.pipeline_stage}. {stageMeta?.shortLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded px-2 py-0.5 text-[11px] font-semibold ${PRIORITY_STYLES[c.priority]}`}>
                        {c.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {c.assigned_to ? profileMap.get(c.assigned_to) ?? "Staff" : "Unassigned"}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-slate-600">
                      {formatDateShort(c.next_followup_date)}
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteContact(c.id)}
                          aria-label={`Delete ${c.name}`}
                          className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Contact Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-2 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editing ? "Edit Contact" : "Add Contact"}
        >
          <form
            onSubmit={handleSubmit}
            className="tk-glass-strong tk-animate-modal flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl"
          >
            <div className="flex items-center justify-between border-b border-white/60 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">
                {editing ? "Edit Contact Profile" : "Add College Contact"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded p-1 text-slate-400">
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
                <label className="mb-1 block font-medium text-slate-700">College *</label>
                <select
                  required
                  value={instId}
                  onChange={(e) => setInstId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
                >
                  {institutions.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} ({distMap.get(i.district_id) ?? i.district_id})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-medium text-slate-700">Contact Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Dr. / Prof. Name"
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Designation *</label>
                  <input
                    required
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Department *</label>
                  <input
                    required
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Mobile</label>
                  <input
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">WhatsApp</label>
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="Same as mobile if blank"
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as ContactPriority)}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Pipeline Stage</label>
                  <select
                    value={stage}
                    onChange={(e) => setStage(Number(e.target.value))}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
                  >
                    {PIPELINE_STAGES.map((s) => (
                      <option key={s.stage} value={s.stage}>
                        {s.stage}. {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Next Follow-up</label>
                  <input
                    type="date"
                    value={nextFollowup}
                    onChange={(e) => setNextFollowup(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-medium text-slate-700">Notes</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                  />
                </div>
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
                Save Contact
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
