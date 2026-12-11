"use client";

import { useState } from "react";
import { X, Building2, Users, PhoneCall, Calendar, CheckSquare } from "lucide-react";
import type {
  CommChannel,
  CommOutcome,
  ContactPriority,
  District,
  Institution,
  Profile,
  TaskPriority,
} from "@/types/database";
import type {
  CommunicationInput,
  ContactInput,
  InternalTaskInput,
} from "@/lib/validators/institution";

type QuickTab = "contact" | "followup" | "comm" | "task";

interface QuickAddModalProps {
  open: boolean;
  institutions: Institution[];
  districts: District[];
  profiles: Profile[];
  onClose: () => void;
  onOpenNewCollege: () => void;
  onCreateContact: (input: ContactInput) => Promise<{ ok: boolean; error?: string }>;
  onCreateFollowUp: (
    institutionId: string,
    districtId: string,
    scheduledDate: string,
    notes: string
  ) => Promise<void>;
  onLogCommunication: (input: CommunicationInput) => Promise<void>;
  onCreateTask: (input: InternalTaskInput) => Promise<{ ok: boolean; error?: string }>;
}

export function QuickAddModal({
  open,
  institutions,
  districts,
  profiles,
  onClose,
  onOpenNewCollege,
  onCreateContact,
  onCreateFollowUp,
  onLogCommunication,
  onCreateTask,
}: QuickAddModalProps) {
  const [tab, setTab] = useState<QuickTab>("contact");
  const [instId, setInstId] = useState(institutions[0]?.id ?? "");

  // Contact
  const [cName, setCName] = useState("");
  const [cDesig, setCDesig] = useState("HOD");
  const [cDept, setCDept] = useState("CSE");
  const [cMobile, setCMobile] = useState("");
  const [cPriority, setCPriority] = useState<ContactPriority>("Medium");

  // Follow-up
  const [fuDate, setFuDate] = useState(new Date().toISOString().slice(0, 10));
  const [fuNotes, setFuNotes] = useState("");

  // Comm log
  const [channel, setChannel] = useState<CommChannel>("Call");
  const [outcome, setOutcome] = useState<CommOutcome>("Interested");
  const [commNotes, setCommNotes] = useState("");

  // Task
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDue, setTaskDue] = useState(new Date().toISOString().slice(0, 10));
  const [taskPriority, setTaskPriority] = useState<TaskPriority>("medium");

  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const distMap = new Map(districts.map((d) => [d.id, d.name]));
  const selectedInst = institutions.find((i) => i.id === (instId || institutions[0]?.id));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (tab === "task") {
      const res = await onCreateTask({
        title: taskTitle,
        description: null,
        due_date: taskDue,
        priority: taskPriority,
        assigned_to: profiles[0]?.id ?? null,
      });
      if (!res.ok) setError(res.error ?? "Failed to create task.");
      else {
        setTaskTitle("");
        onClose();
      }
      return;
    }

    if (!selectedInst) {
      setError("Register at least one college first.");
      return;
    }

    if (tab === "contact") {
      const res = await onCreateContact({
        institution_id: selectedInst.id,
        district_id: selectedInst.district_id,
        name: cName,
        designation: cDesig,
        department: cDept,
        mobile: cMobile || null,
        whatsapp: cMobile || null,
        email: null,
        priority: cPriority,
        pipeline_stage: 1,
        assigned_to: null,
        next_followup_date: null,
        notes: null,
      });
      if (!res.ok) setError(res.error ?? "Failed to add contact.");
      else {
        setCName("");
        setCMobile("");
        onClose();
      }
    } else if (tab === "followup") {
      await onCreateFollowUp(
        selectedInst.id,
        selectedInst.district_id,
        fuDate,
        fuNotes
      );
      setFuNotes("");
      onClose();
    } else if (tab === "comm") {
      await onLogCommunication({
        institution_id: selectedInst.id,
        district_id: selectedInst.district_id,
        channel,
        outcome,
        notes: commNotes,
      });
      setCommNotes("");
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Quick Add Record"
    >
      <form
        onSubmit={handleSubmit}
        className="tk-glass-strong tk-animate-modal flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl"
      >
        <div className="flex items-center justify-between border-b border-white/60 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">Quick Add Record</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-white/70"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Shortcut Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-white/60 bg-white/40 px-4 py-2.5 text-xs">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenNewCollege();
            }}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
          >
            <Building2 className="h-3.5 w-3.5 text-emerald-800" />
            New College
          </button>
          {(
            [
              { id: "contact", label: "Contact", Icon: Users },
              { id: "followup", label: "Follow-up", Icon: Calendar },
              { id: "comm", label: "Call / Visit", Icon: PhoneCall },
              { id: "task", label: "BD Task", Icon: CheckSquare },
            ] as const
          ).map((item) => {
            const Icon = item.Icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 font-medium ${
                  active
                    ? "bg-emerald-900 text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5 text-xs">
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-red-800">
              {error}
            </div>
          )}

          {tab !== "task" && (
            <div>
              <label className="mb-1 block font-medium text-slate-700">
                Target College *
              </label>
              <select
                value={instId || institutions[0]?.id || ""}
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
          )}

          {tab === "contact" && (
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="mb-1 block font-medium text-slate-700">
                  Contact Name *
                </label>
                <input
                  required
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  placeholder="Dr. / Prof. Name"
                  className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  Designation
                </label>
                <input
                  value={cDesig}
                  onChange={(e) => setCDesig(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  Department
                </label>
                <input
                  value={cDept}
                  onChange={(e) => setCDept(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  Mobile
                </label>
                <input
                  type="tel"
                  value={cMobile}
                  onChange={(e) => setCMobile(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  Priority
                </label>
                <select
                  value={cPriority}
                  onChange={(e) => setCPriority(e.target.value as ContactPriority)}
                  className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
            </div>
          )}

          {tab === "followup" && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  Scheduled Date *
                </label>
                <input
                  type="date"
                  required
                  value={fuDate}
                  onChange={(e) => setFuDate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  Follow-up Purpose *
                </label>
                <textarea
                  rows={2}
                  required
                  value={fuNotes}
                  onChange={(e) => setFuNotes(e.target.value)}
                  placeholder="e.g. Confirm MoU signing date with Principal"
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                />
              </div>
            </div>
          )}

          {tab === "comm" && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">
                    Channel
                  </label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as CommChannel)}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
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
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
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
                  Summary Notes *
                </label>
                <textarea
                  rows={2}
                  required
                  value={commNotes}
                  onChange={(e) => setCommNotes(e.target.value)}
                  placeholder="Key discussion takeaways..."
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                />
              </div>
            </div>
          )}

          {tab === "task" && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block font-medium text-slate-700">
                  Task Title *
                </label>
                <input
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Send Robotics Lab quotation"
                  className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm"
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
                    value={taskDue}
                    onChange={(e) => setTaskDue(e.target.value)}
                    className="h-9 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-700">
                    Priority
                  </label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                    className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-white/60 bg-white/50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-9 rounded-lg bg-emerald-900 px-4 text-xs font-medium text-white hover:bg-emerald-800"
          >
            Save Record
          </button>
        </div>
      </form>
    </div>
  );
}
