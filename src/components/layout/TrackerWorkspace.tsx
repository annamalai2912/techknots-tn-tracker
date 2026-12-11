"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Plus,
  LogOut,
  LayoutDashboard,
  MapPin,
  Kanban,
  FileText,
  Activity,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  Columns2,
  List,
  Calendar,
  Building2,
  Award,
  CheckCircle2,
  MoreVertical,
  GraduationCap,
  Users,
  Upload,
  AlertTriangle,
  HelpCircle,
  Menu,
  X,
  CalendarDays,
  CheckSquare,
  Contact2,
  Settings as SettingsIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  ActivityLog,
  CommunicationLog,
  Contact,
  District,
  DistrictStatus,
  ExpansionTarget,
  FollowUp,
  Institution,
  InternalTask,
  MouDocument,
  Profile,
  Programme,
  ProgrammeStatus,
  UserRole,
} from "@/types/database";
import {
  COE_STATUS_LABELS,
  DISTRICT_STATUS_META,
  PIPELINE_STAGES,
} from "@/lib/constants/districts";
import {
  computeConversionMetrics,
  computeFunnelSummary,
  computeKpiSummary,
  computeMouExpiryAlerts,
  computeRegionSummaries,
  computeStalledDeals,
  computeTargetProgress,
} from "@/lib/utils/kpi";
import {
  buildCsv,
  formatDateShort,
  formatInr,
  isOverdue,
} from "@/lib/utils/format";
import {
  bulkImportInstitutions,
  createInstitution,
  deleteInstitution,
  extendMouExpiry,
  updateInstitution,
  updatePipelineStage,
} from "@/actions/institutions";
import { updateDistrictStatus } from "@/actions/districts";
import { completeFollowUp, createFollowUp } from "@/actions/follow-ups";
import { updateExpansionTarget } from "@/actions/targets";
import {
  createProgramme,
  recordProgrammePayment,
  updateProgrammeStatus,
} from "@/actions/programmes";
import { createMouDocument, deleteMouDocument } from "@/actions/documents";
import { logCommunication } from "@/actions/communications";
import { updateMemberRole } from "@/actions/team";
import {
  bulkAssignContacts,
  bulkMoveContactStage,
  createContact,
  deleteContact,
  updateContact,
} from "@/actions/contacts";
import { createInternalTask, toggleInternalTask } from "@/actions/tasks";
import type {
  CommunicationInput,
  ContactInput,
  DocumentInput,
  InstitutionInput,
  InternalTaskInput,
  ProgrammeInput,
  TargetInput,
} from "@/lib/validators/institution";
import { Slide } from "@animate-ui/react/primitives/effects/slide";
import { KpiStrip } from "./KpiStrip";
import { CommandSearch } from "./CommandSearch";
import { QuickAddModal } from "./QuickAddModal";
import { HighlightPill } from "../ui/motion-primitives";
import { InsightsCharts } from "../dashboard/InsightsCharts";
import { DistrictDrawer } from "../map/DistrictDrawer";
import { KanbanBoard } from "../pipeline/KanbanBoard";
import { InstitutionDirectory } from "../directory/InstitutionDirectory";
import { CsvImportModal } from "../directory/CsvImportModal";
import { CollegeProfileModal } from "../directory/CollegeProfileModal";
import { PerformanceView } from "../performance/PerformanceView";
import { ProgrammesView } from "../programmes/ProgrammesView";
import { TeamView } from "../team/TeamView";
import { SettingsView } from "../settings/SettingsView";
import { ActivitiesView } from "../activities/ActivitiesView";
import { ContactsView } from "../contacts/ContactsView";
import { CalendarView } from "../calendar/CalendarView";
import { FollowUpTasksView } from "../tasks/FollowUpTasksView";
import { InstitutionFormModal } from "../institutions/InstitutionFormModal";
import { OnboardingWizard } from "../onboarding/OnboardingWizard";

const TamilNaduMap = dynamic(() => import("../map/TamilNaduMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[540px] items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-xs text-slate-500">
      Loading map...
    </div>
  ),
});

type NavSection =
  | "dashboard"
  | "explore"
  | "contacts"
  | "pipeline"
  | "calendar"
  | "tasks"
  | "programmes"
  | "directory"
  | "activities"
  | "performance"
  | "team"
  | "settings";

type SplitViewMode = "split" | "list";
type SortMode = "newest" | "value_desc" | "name_asc";

interface TrackerWorkspaceProps {
  currentUser: {
    id: string;
    email: string;
    fullName: string;
    role: UserRole;
  };
  initialDistricts: District[];
  initialInstitutions: Institution[];
  initialFollowUps: FollowUp[];
  initialLogs: ActivityLog[];
  initialTarget: ExpansionTarget | null;
  initialProgrammes: Programme[];
  initialDocuments: MouDocument[];
  initialCommunicationLogs: CommunicationLog[];
  initialContacts: Contact[];
  initialTasks: InternalTask[];
  profiles: Profile[];
}

const PAGE_SIZE = 6;

export function TrackerWorkspace({
  currentUser,
  initialDistricts,
  initialInstitutions,
  initialFollowUps,
  initialLogs,
  initialTarget,
  initialProgrammes,
  initialDocuments,
  initialCommunicationLogs,
  initialContacts,
  initialTasks,
  profiles: initialProfiles,
}: TrackerWorkspaceProps) {
  const router = useRouter();

  const [districts, setDistricts] = useState<District[]>(initialDistricts);
  const [institutions, setInstitutions] =
    useState<Institution[]>(initialInstitutions);
  const [followUps, setFollowUps] = useState<FollowUp[]>(initialFollowUps);
  const [logs, setLogs] = useState<ActivityLog[]>(initialLogs);
  const [target, setTarget] = useState<ExpansionTarget | null>(initialTarget);
  const [programmes, setProgrammes] = useState<Programme[]>(initialProgrammes);
  const [documents, setDocuments] = useState<MouDocument[]>(initialDocuments);
  const [commLogs, setCommLogs] = useState<CommunicationLog[]>(
    initialCommunicationLogs
  );
  const [contacts, setContacts] = useState<Contact[]>(initialContacts);
  const [tasks, setTasks] = useState<InternalTask[]>(initialTasks);
  const [profiles, setProfiles] = useState<Profile[]>(initialProfiles);

  useEffect(() => setDistricts(initialDistricts), [initialDistricts]);
  useEffect(() => setInstitutions(initialInstitutions), [initialInstitutions]);
  useEffect(() => setFollowUps(initialFollowUps), [initialFollowUps]);
  useEffect(() => setLogs(initialLogs), [initialLogs]);
  useEffect(() => setTarget(initialTarget), [initialTarget]);
  useEffect(() => setProgrammes(initialProgrammes), [initialProgrammes]);
  useEffect(() => setDocuments(initialDocuments), [initialDocuments]);
  useEffect(() => setCommLogs(initialCommunicationLogs), [initialCommunicationLogs]);
  useEffect(() => setContacts(initialContacts), [initialContacts]);
  useEffect(() => setTasks(initialTasks), [initialTasks]);
  useEffect(() => setProfiles(initialProfiles), [initialProfiles]);

  // Supabase Realtime sync
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("techknots-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "districts" },
        (payload) => {
          if (payload.eventType === "UPDATE" && payload.new) {
            const updated = payload.new as District;
            setDistricts((prev) =>
              prev.map((d) => (d.id === updated.id ? updated : d))
            );
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "institutions" },
        (payload) => {
          if (payload.eventType === "INSERT" && payload.new) {
            const inserted = payload.new as Institution;
            setInstitutions((prev) =>
              prev.some((i) => i.id === inserted.id)
                ? prev
                : [inserted, ...prev]
            );
          } else if (payload.eventType === "UPDATE" && payload.new) {
            const updated = payload.new as Institution;
            setInstitutions((prev) =>
              prev.map((i) => (i.id === updated.id ? updated : i))
            );
          } else if (payload.eventType === "DELETE" && payload.old) {
            const deletedId = (payload.old as { id: string }).id;
            setInstitutions((prev) => prev.filter((i) => i.id !== deletedId));
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "follow_ups" },
        (payload) => {
          if (payload.eventType === "INSERT" && payload.new) {
            const inserted = payload.new as FollowUp;
            setFollowUps((prev) =>
              prev.some((f) => f.id === inserted.id)
                ? prev
                : [...prev, inserted]
            );
          } else if (payload.eventType === "UPDATE" && payload.new) {
            const updated = payload.new as FollowUp;
            setFollowUps((prev) =>
              prev.map((f) => (f.id === updated.id ? updated : f))
            );
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "activity_logs" },
        (payload) => {
          if (payload.new) {
            const inserted = payload.new as ActivityLog;
            setLogs((prev) =>
              prev.some((l) => l.id === inserted.id)
                ? prev
                : [inserted, ...prev].slice(0, 100)
            );
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "expansion_targets" },
        (payload) => {
          if (payload.new) setTarget(payload.new as ExpansionTarget);
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "programmes" },
        (payload) => {
          if (payload.eventType === "INSERT" && payload.new) {
            const inserted = payload.new as Programme;
            setProgrammes((prev) =>
              prev.some((p) => p.id === inserted.id)
                ? prev
                : [inserted, ...prev]
            );
          } else if (payload.eventType === "UPDATE" && payload.new) {
            const updated = payload.new as Programme;
            setProgrammes((prev) =>
              prev.map((p) => (p.id === updated.id ? updated : p))
            );
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "mou_documents" },
        (payload) => {
          if (payload.eventType === "INSERT" && payload.new) {
            const inserted = payload.new as MouDocument;
            setDocuments((prev) =>
              prev.some((d) => d.id === inserted.id) ? prev : [inserted, ...prev]
            );
          } else if (payload.eventType === "DELETE" && payload.old) {
            const deletedId = (payload.old as { id: string }).id;
            setDocuments((prev) => prev.filter((d) => d.id !== deletedId));
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "communication_logs" },
        (payload) => {
          if (payload.new) {
            const inserted = payload.new as CommunicationLog;
            setCommLogs((prev) =>
              prev.some((c) => c.id === inserted.id)
                ? prev
                : [inserted, ...prev].slice(0, 200)
            );
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "contacts" },
        (payload) => {
          if (payload.eventType === "INSERT" && payload.new) {
            const inserted = payload.new as Contact;
            setContacts((prev) =>
              prev.some((c) => c.id === inserted.id) ? prev : [inserted, ...prev]
            );
          } else if (payload.eventType === "UPDATE" && payload.new) {
            const updated = payload.new as Contact;
            setContacts((prev) =>
              prev.map((c) => (c.id === updated.id ? updated : c))
            );
          } else if (payload.eventType === "DELETE" && payload.old) {
            const deletedId = (payload.old as { id: string }).id;
            setContacts((prev) => prev.filter((c) => c.id !== deletedId));
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "internal_tasks" },
        (payload) => {
          if (payload.eventType === "INSERT" && payload.new) {
            const inserted = payload.new as InternalTask;
            setTasks((prev) =>
              prev.some((t) => t.id === inserted.id) ? prev : [...prev, inserted]
            );
          } else if (payload.eventType === "UPDATE" && payload.new) {
            const updated = payload.new as InternalTask;
            setTasks((prev) =>
              prev.map((t) => (t.id === updated.id ? updated : t))
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<NavSection>("explore");
  const [splitViewMode, setSplitViewMode] = useState<SplitViewMode>("split");
  const [exploreSearch, setExploreSearch] = useState("");
  const [districtFilter, setDistrictFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<DistrictStatus | "all">("all");
  const [quickFilter, setQuickFilter] = useState<
    "all" | "signed" | "coe" | "overdue" | "high_value"
  >("all");
  const [timeframe, setTimeframe] = useState<
    "all" | "year" | "90d" | "30d" | "7d"
  >("all");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [page, setPage] = useState(1);

  const [selectedDistrictId, setSelectedDistrictId] = useState<string | null>(
    null
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);

  useEffect(() => {
    try {
      const key = `tk_onboarding_seen_${currentUser.id}`;
      if (!window.localStorage.getItem(key)) {
        setWizardOpen(true);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [currentUser.id]);

  function handleCloseWizard() {
    setWizardOpen(false);
    try {
      window.localStorage.setItem(`tk_onboarding_seen_${currentUser.id}`, "1");
    } catch {
      // Ignore storage access errors
    }
  }
  const [modalDistrictId, setModalDistrictId] = useState<string | null>(null);
  const [editingInstitution, setEditingInstitution] =
    useState<Institution | null>(null);
  const [profileInstitution, setProfileInstitution] =
    useState<Institution | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const canEdit =
    currentUser.role === "admin" || currentUser.role === "coordinator";

  function showToast(type: "success" | "error", message: string) {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  }

  const districtMap = useMemo(
    () => new Map(districts.map((d) => [d.id, d])),
    [districts]
  );

  const kpis = useMemo(
    () => computeKpiSummary(districts, institutions),
    [districts, institutions]
  );

  const targetProgress = useMemo(
    () => computeTargetProgress(kpis, target),
    [kpis, target]
  );

  const selectedDistrict = useMemo(
    () => districts.find((d) => d.id === selectedDistrictId) ?? null,
    [districts, selectedDistrictId]
  );

  const pendingFollowUps = useMemo(
    () =>
      followUps
        .filter((f) => f.status === "pending")
        .sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date)),
    [followUps]
  );

  const mouExpiryAlerts = useMemo(
    () => computeMouExpiryAlerts(institutions),
    [institutions]
  );

  const stalledDeals = useMemo(
    () => computeStalledDeals(institutions),
    [institutions]
  );

  const filteredProgrammesByTime = useMemo(() => {
    if (timeframe === "all") return programmes;
    const now = new Date();
    const cutoff = new Date(now);
    if (timeframe === "7d") cutoff.setDate(now.getDate() - 7);
    else if (timeframe === "30d") cutoff.setDate(now.getDate() - 30);
    else if (timeframe === "90d") cutoff.setDate(now.getDate() - 90);
    else if (timeframe === "year") cutoff.setMonth(0, 1);
    return programmes.filter((p) => new Date(p.start_date) >= cutoff);
  }, [programmes, timeframe]);

  const regionSummaries = useMemo(
    () => computeRegionSummaries(districts, institutions, filteredProgrammesByTime),
    [districts, institutions, filteredProgrammesByTime]
  );

  const funnelSummary = useMemo(
    () => computeFunnelSummary(institutions),
    [institutions]
  );

  const conversionMetrics = useMemo(
    () => computeConversionMetrics(institutions),
    [institutions]
  );

  // Filtered & sorted institutions for the Split-Screen Left Pane
  const filteredInstitutions = useMemo(() => {
    const q = exploreSearch.trim().toLowerCase();
    const list = institutions.filter((inst) => {
      const dist = districtMap.get(inst.district_id);
      if (districtFilter !== "all" && inst.district_id !== districtFilter)
        return false;
      if (statusFilter !== "all" && dist?.status !== statusFilter) return false;
      if (quickFilter === "signed" && inst.mou_status !== "signed" && inst.pipeline_stage < 7)
        return false;
      if (
        quickFilter === "coe" &&
        inst.coe_status !== "approved" &&
        inst.coe_status !== "active"
      )
        return false;
      if (quickFilter === "overdue" && !isOverdue(inst.next_followup_date))
        return false;
      if (quickFilter === "high_value" && Number(inst.est_value_inr || 0) < 300000)
        return false;
      if (q) {
        const match =
          inst.name.toLowerCase().includes(q) ||
          inst.contact_person.toLowerCase().includes(q) ||
          (dist?.name.toLowerCase().includes(q) ?? false);
        if (!match) return false;
      }
      return true;
    });

    if (sortMode === "value_desc") {
      return [...list].sort(
        (a, b) => Number(b.est_value_inr) - Number(a.est_value_inr)
      );
    }
    if (sortMode === "name_asc") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return [...list].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }, [
    institutions,
    districtMap,
    districtFilter,
    statusFilter,
    quickFilter,
    exploreSearch,
    sortMode,
  ]);

  // Fallback district cards when no institutions exist yet
  const filteredDistricts = useMemo(() => {
    const q = exploreSearch.trim().toLowerCase();
    return districts.filter((d) => {
      if (districtFilter !== "all" && d.id !== districtFilter) return false;
      if (statusFilter !== "all" && d.status !== statusFilter) return false;
      if (quickFilter === "signed" && d.status !== "mou_signed") return false;
      if (
        quickFilter === "coe" ||
        quickFilter === "overdue" ||
        quickFilter === "high_value"
      ) {
        return false;
      }
      if (q && !d.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [districts, districtFilter, statusFilter, quickFilter, exploreSearch]);

  const showingInstitutions = institutions.length > 0;
  const totalEntries = showingInstitutions
    ? filteredInstitutions.length
    : filteredDistricts.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;

  const pagedInstitutions = filteredInstitutions.slice(
    startIdx,
    startIdx + PAGE_SIZE
  );
  const pagedDistricts = filteredDistricts.slice(startIdx, startIdx + PAGE_SIZE);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  async function handleSaveInstitution(
    input: InstitutionInput,
    editingId?: string
  ) {
    if (editingId) {
      const res = await updateInstitution(editingId, input);
      if (!res.ok) return res;
      setInstitutions((prev) =>
        prev.map((item) => (item.id === editingId ? res.data : item))
      );
      showToast("success", `Updated ${res.data.name}`);
      router.refresh();
      return { ok: true };
    } else {
      const res = await createInstitution(input);
      if (!res.ok) return res;
      setInstitutions((prev) => [res.data, ...prev]);
      showToast("success", `Registered ${res.data.name}`);
      router.refresh();
      return { ok: true };
    }
  }

  async function handleMoveStage(id: string, newStage: number) {
    const prev = institutions;
    setInstitutions((list) =>
      list.map((i) =>
        i.id === id
          ? {
              ...i,
              pipeline_stage: newStage,
              mou_status: newStage >= 7 ? "signed" : i.mou_status,
            }
          : i
      )
    );
    const res = await updatePipelineStage(id, newStage);
    if (!res.ok) {
      setInstitutions(prev);
      showToast("error", res.error);
      return;
    }
    showToast("success", `Updated stage for ${res.data.name}`);
    router.refresh();
  }

  async function handleDeleteInstitution(id: string) {
    const res = await deleteInstitution(id);
    if (!res.ok) {
      showToast("error", res.error);
      return;
    }
    setInstitutions((prev) => prev.filter((i) => i.id !== id));
    showToast("success", "Institution removed.");
    router.refresh();
  }

  async function handleChangeDistrictStatus(
    districtId: string,
    status: DistrictStatus
  ) {
    const res = await updateDistrictStatus(districtId, status, true);
    if (!res.ok) {
      showToast("error", res.error);
      return;
    }
    setDistricts((prev) =>
      prev.map((d) => (d.id === districtId ? res.data : d))
    );
    showToast("success", `Updated ${res.data.name} status`);
    router.refresh();
  }

  async function handleCompleteFollowUp(followUpId: string) {
    const res = await completeFollowUp(followUpId);
    if (!res.ok) {
      showToast("error", res.error);
      return;
    }
    setFollowUps((prev) =>
      prev.map((f) =>
        f.id === followUpId ? { ...f, status: "completed" } : f
      )
    );
    showToast("success", "Follow-up marked complete.");
    router.refresh();
  }

  async function handleSaveTarget(input: TargetInput) {
    const res = await updateExpansionTarget(input);
    if (!res.ok) {
      showToast("error", res.error);
      return res;
    }
    setTarget(res.data);
    showToast("success", "Expansion targets updated.");
    router.refresh();
    return { ok: true };
  }

  async function handleBulkImport(rows: InstitutionInput[]) {
    const res = await bulkImportInstitutions(rows);
    if (!res.ok) return res;
    setInstitutions((prev) => [...res.data, ...prev]);
    showToast("success", `Imported ${res.data.length} institutions.`);
    router.refresh();
    return { ok: true };
  }

  async function handleCreateProgramme(input: ProgrammeInput) {
    const res = await createProgramme(input);
    if (!res.ok) return res;
    setProgrammes((prev) => [res.data, ...prev]);
    showToast("success", `Scheduled ${res.data.title}`);
    router.refresh();
    return { ok: true };
  }

  async function handleUpdateProgrammeStatus(
    id: string,
    status: ProgrammeStatus
  ) {
    const res = await updateProgrammeStatus(id, status);
    if (!res.ok) {
      showToast("error", res.error);
      return;
    }
    setProgrammes((prev) =>
      prev.map((p) => (p.id === id ? res.data : p))
    );
    showToast("success", "Programme status updated.");
    router.refresh();
  }

  async function handleCreateFollowUp(
    institutionId: string,
    districtId: string,
    scheduledDate: string,
    notes: string
  ) {
    const res = await createFollowUp({
      institution_id: institutionId,
      district_id: districtId,
      scheduled_date: scheduledDate,
      notes,
      assigned_to: currentUser.id,
    });
    if (!res.ok) {
      showToast("error", res.error);
      return;
    }
    setFollowUps((prev) => [...prev, res.data]);
    showToast("success", "Follow-up scheduled.");
    router.refresh();
  }

  async function handleChangeMemberRole(profileId: string, role: UserRole) {
    const res = await updateMemberRole(profileId, role);
    if (!res.ok) {
      showToast("error", res.error);
      return;
    }
    setProfiles((prev) =>
      prev.map((p) => (p.id === profileId ? res.data : p))
    );
    showToast("success", `Updated role for ${res.data.full_name}`);
    router.refresh();
  }

  async function handleRecordPayment(id: string, collectedInr: number) {
    const res = await recordProgrammePayment(id, collectedInr);
    if (!res.ok) {
      showToast("error", res.error);
      return;
    }
    setProgrammes((prev) => prev.map((p) => (p.id === id ? res.data : p)));
    showToast("success", "Payment recorded.");
    router.refresh();
  }

  async function handleLogCommunication(input: CommunicationInput) {
    const res = await logCommunication(input);
    if (!res.ok) {
      showToast("error", res.error);
      return;
    }
    setCommLogs((prev) => [res.data, ...prev]);
    showToast("success", `${res.data.channel} logged.`);
    router.refresh();
  }

  async function handleSaveDocument(input: DocumentInput) {
    const res = await createMouDocument(input);
    if (!res.ok) {
      showToast("error", res.error);
      return;
    }
    setDocuments((prev) => [res.data, ...prev]);
    showToast("success", `Uploaded ${res.data.title}`);
    router.refresh();
  }

  async function handleDeleteDocument(id: string, filePath: string) {
    const res = await deleteMouDocument(id, filePath);
    if (!res.ok) {
      showToast("error", res.error);
      return;
    }
    setDocuments((prev) => prev.filter((d) => d.id !== id));
    showToast("success", "Document deleted.");
    router.refresh();
  }

  async function handleCreateContact(input: ContactInput) {
    const res = await createContact(input);
    if (!res.ok) return res;
    setContacts((prev) => [res.data, ...prev]);
    showToast("success", `Added contact ${res.data.name}`);
    router.refresh();
    return { ok: true };
  }

  async function handleUpdateContact(id: string, input: Partial<ContactInput>) {
    const res = await updateContact(id, input);
    if (!res.ok) return res;
    setContacts((prev) => prev.map((c) => (c.id === id ? res.data : c)));
    showToast("success", `Updated ${res.data.name}`);
    router.refresh();
    return { ok: true };
  }

  async function handleBulkAssignContacts(ids: string[], assignedTo: string) {
    const res = await bulkAssignContacts(ids, assignedTo);
    if (!res.ok) {
      showToast("error", res.error);
      return;
    }
    setContacts((prev) =>
      prev.map((c) => (ids.includes(c.id) ? { ...c, assigned_to: assignedTo } : c))
    );
    showToast("success", `Assigned ${ids.length} contact(s).`);
    router.refresh();
  }

  async function handleBulkMoveContactStage(ids: string[], stage: number) {
    const res = await bulkMoveContactStage(ids, stage);
    if (!res.ok) {
      showToast("error", res.error);
      return;
    }
    setContacts((prev) =>
      prev.map((c) => (ids.includes(c.id) ? { ...c, pipeline_stage: stage } : c))
    );
    showToast("success", `Moved ${ids.length} contact(s) to Stage ${stage}.`);
    router.refresh();
  }

  async function handleDeleteContact(id: string) {
    const res = await deleteContact(id);
    if (!res.ok) {
      showToast("error", res.error);
      return;
    }
    setContacts((prev) => prev.filter((c) => c.id !== id));
    showToast("success", "Contact deleted.");
    router.refresh();
  }

  async function handleCreateTask(input: InternalTaskInput) {
    const res = await createInternalTask(input);
    if (!res.ok) return res;
    setTasks((prev) => [...prev, res.data]);
    showToast("success", `Created task "${res.data.title}"`);
    router.refresh();
    return { ok: true };
  }

  async function handleToggleTask(id: string, completed: boolean) {
    const res = await toggleInternalTask(id, completed);
    if (!res.ok) {
      showToast("error", res.error);
      return;
    }
    setTasks((prev) => prev.map((t) => (t.id === id ? res.data : t)));
    router.refresh();
  }

  async function handleExtendMou(id: string, years: number) {
    const res = await extendMouExpiry(id, years);
    if (!res.ok) {
      showToast("error", res.error);
      return;
    }
    setInstitutions((prev) => prev.map((i) => (i.id === id ? res.data : i)));
    showToast("success", `Extended MoU for ${res.data.name}`);
    router.refresh();
  }

  function handleExportExploreCsv() {
    const headers = [
      "Institution",
      "Type",
      "District",
      "Contact",
      "Stage",
      "Est. Value (INR)",
    ];
    const rows = filteredInstitutions.map((i) => [
      i.name,
      i.institution_type,
      districtMap.get(i.district_id)?.name ?? i.district_id,
      i.contact_person,
      i.pipeline_stage,
      i.est_value_inr,
    ]);
    const csv = buildCsv(headers, rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `techknots-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const navItems: {
    id: NavSection;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "explore", label: "Districts & Map", icon: MapPin },
    { id: "contacts", label: "All Contacts", icon: Contact2 },
    { id: "pipeline", label: "Pipeline", icon: Kanban },
    { id: "calendar", label: "Calendar", icon: CalendarDays },
    {
      id: "tasks",
      label: "Follow-up Tasks",
      icon: CheckSquare,
      badge: pendingFollowUps.length,
    },
    { id: "programmes", label: "Programmes", icon: GraduationCap },
    { id: "directory", label: "College Directory", icon: FileText },
    { id: "activities", label: "Activities & Notes", icon: Activity },
    { id: "performance", label: "Reports & Analytics", icon: BarChart3 },
    { id: "team", label: "Team & Roles", icon: Users },
    { id: "settings", label: "Settings", icon: SettingsIcon },
  ];

  const initials = currentUser.fullName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex min-h-screen text-slate-900">
      {/* Desktop Frosted Glass Sidebar */}
      <aside
        className={`tk-glass sticky top-0 hidden h-screen shrink-0 flex-col border-r transition-all duration-150 md:flex ${
          sidebarCollapsed ? "w-16" : "w-60"
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-white/60 px-3.5">
          <div className="flex items-center gap-2 overflow-hidden">
            {sidebarCollapsed ? (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-900 text-xs font-bold text-white">
                TK
              </div>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src="/images/techknots-logo.png"
                alt="TechKnots"
                className="h-7 w-auto object-contain"
              />
            )}
          </div>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-md p-1 text-slate-400 hover:bg-white/70 hover:text-slate-700"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-2.5" aria-label="Primary">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                className={`relative flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  active
                    ? "text-emerald-900 font-semibold"
                    : "text-slate-600 hover:bg-white/70 hover:text-slate-900"
                }`}
              >
                {active && (
                  <HighlightPill
                    layoutId="sidebar-active-pill"
                    className="rounded-lg bg-emerald-900/10"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4 shrink-0" />
                {!sidebarCollapsed && (
                  <span className="relative z-10 flex flex-1 items-center justify-between truncate">
                    <span className="truncate">{item.label}</span>
                    {typeof item.badge === "number" && item.badge > 0 && (
                      <span className="ml-2 rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/60 p-2.5">
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-white/70 hover:text-slate-900"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="tk-glass-strong relative z-10 flex h-full w-64 flex-col border-r border-white/70">
            <div className="flex h-14 items-center justify-between border-b border-white/60 px-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/techknots-logo.png"
                alt="TechKnots"
                className="h-7 w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="rounded-md p-1 text-slate-500 hover:bg-white/70"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium ${
                      active
                        ? "bg-emerald-900/10 font-semibold text-emerald-900"
                        : "text-slate-700 hover:bg-white/70"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-white/60 p-3">
              <div className="mb-2 px-3 text-xs">
                <div className="font-semibold text-slate-900">
                  {currentUser.fullName}
                </div>
                <div className="text-[11px] capitalize text-slate-500">
                  {currentUser.role}
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-white/70"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Frosted Header */}
        <header className="tk-glass sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b px-3 sm:gap-4 sm:px-5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/70 bg-white/70 text-slate-700 md:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="min-w-0 flex-1">
            <CommandSearch
              districts={districts}
              institutions={institutions}
              onSelectDistrict={(id) => setSelectedDistrictId(id)}
              onSelectInstitution={(inst) => {
                setEditingInstitution(inst);
                setModalDistrictId(inst.district_id);
                setModalOpen(true);
              }}
            />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <span className="hidden rounded-lg border border-white/70 bg-white/70 px-2.5 py-1 text-[11px] font-medium text-slate-600 lg:inline-flex">
              {new Date().toLocaleDateString("en-IN", {
                weekday: "short",
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </span>
            {canEdit && (
              <button
                type="button"
                onClick={() => setQuickAddOpen(true)}
                aria-label="Quick add record"
                title="Quick Add Record"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-900 text-white shadow-xs hover:bg-emerald-800"
              >
                <Plus className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setWizardOpen(true)}
              aria-label="Open quick start guide"
              title="Quick Start Guide"
              className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-900"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Pending follow-ups"
                className="relative rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <Bell className="h-4 w-4" />
                {pendingFollowUps.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                    {pendingFollowUps.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="tk-glass-strong absolute right-0 top-10 z-50 w-72 rounded-xl p-3 text-xs shadow-xl">
                  <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                    <span className="font-semibold text-slate-900">
                      Reminders ({pendingFollowUps.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        setActiveNav("tasks");
                      }}
                      className="font-medium text-emerald-900 hover:underline"
                    >
                      View All →
                    </button>
                  </div>
                  {pendingFollowUps.length === 0 ? (
                    <p className="py-4 text-center text-slate-500">
                      All caught up! No pending reminders.
                    </p>
                  ) : (
                    <ul className="mt-2 max-h-60 space-y-1.5 overflow-y-auto">
                      {pendingFollowUps.slice(0, 5).map((fu) => (
                        <li
                          key={fu.id}
                          className="rounded-lg bg-white/70 px-2.5 py-2"
                        >
                          <div className="truncate font-medium text-slate-900">
                            {institutions.find((i) => i.id === fu.institution_id)?.name ?? "College"}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {formatDateShort(fu.scheduled_date)} • {fu.notes}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                {initials || "TK"}
              </div>
              <div className="hidden text-left sm:block">
                <div className="text-xs font-medium text-slate-900">
                  {currentUser.fullName}
                </div>
                <div className="text-[10px] capitalize text-slate-500">
                  {currentUser.role}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Workspace Body */}
        <main className="flex-1 p-3 sm:p-5">
          <Slide key={activeNav} direction="up" offset={12} className="space-y-5">
          {activeNav === "explore" && (
            <div className="space-y-4">
              {/* Page Title & Primary Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                  Districts &amp; Institutions
                </h1>
                <div className="flex flex-wrap items-center gap-2">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => setImportOpen(true)}
                      className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:px-3"
                    >
                      <Upload className="h-3.5 w-3.5 shrink-0" />
                      <span>Import</span>
                      <span className="hidden sm:inline">CSV</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleExportExploreCsv}
                    className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:px-3"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" />
                    <span>Export</span>
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingInstitution(null);
                        setModalDistrictId(selectedDistrictId ?? "chennai");
                        setModalOpen(true);
                      }}
                      className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-900 px-3 text-xs font-medium text-white hover:bg-emerald-800 sm:px-3.5"
                    >
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                      <span className="sm:hidden">Add</span>
                      <span className="hidden sm:inline">Add Institution</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Filter & View Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={exploreSearch}
                      onChange={(e) => {
                        setExploreSearch(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Search..."
                      className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none sm:w-44"
                    />
                  </div>

                  <select
                    aria-label="Filter by district"
                    value={districtFilter}
                    onChange={(e) => {
                      setDistrictFilter(e.target.value);
                      setPage(1);
                    }}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-emerald-800 focus:outline-none"
                  >
                    <option value="all">All 38 Districts</option>
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by district status"
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value as DistrictStatus | "all");
                      setPage(1);
                    }}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="all">All Statuses</option>
                    {(Object.keys(DISTRICT_STATUS_META) as DistrictStatus[]).map(
                      (k) => (
                        <option key={k} value={k}>
                          {DISTRICT_STATUS_META[k].label}
                        </option>
                      )
                    )}
                  </select>

                  <div className="flex flex-wrap items-center gap-1">
                    {(
                      [
                        { id: "all", label: "All" },
                        { id: "signed", label: "Signed MoUs" },
                        { id: "coe", label: "CoE Active" },
                        { id: "overdue", label: "Overdue" },
                        { id: "high_value", label: "₹3L+" },
                      ] as const
                    ).map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => {
                          setQuickFilter(chip.id);
                          setPage(1);
                        }}
                        className={`relative h-7 rounded-md px-2.5 text-[11px] font-medium transition-colors ${
                          quickFilter === chip.id
                            ? "text-white"
                            : "border border-white/70 bg-white/70 text-slate-700 hover:bg-white"
                        }`}
                      >
                        {quickFilter === chip.id && (
                          <HighlightPill
                            layoutId="quick-filter-pill"
                            className="rounded-md bg-emerald-900"
                          />
                        )}
                        <span className="relative z-10">{chip.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => setSplitViewMode("list")}
                      aria-label="List view"
                      className={`rounded-md p-1.5 ${
                        splitViewMode === "list"
                          ? "bg-slate-900 text-white"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      <List className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSplitViewMode("split")}
                      aria-label="Split map view"
                      className={`rounded-md p-1.5 ${
                        splitViewMode === "split"
                          ? "bg-slate-900 text-white"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      <Columns2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <select
                    aria-label="Sort results"
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="newest">Newest to Oldest</option>
                    <option value="value_desc">Highest Value</option>
                    <option value="name_asc">Name (A–Z)</option>
                  </select>
                </div>
              </div>

              {/* Split Content: Left Cards + Right Map */}
              <div
                className={`grid gap-4 ${
                  splitViewMode === "split"
                    ? "grid-cols-1 lg:grid-cols-12"
                    : "grid-cols-1"
                }`}
              >
                <div
                  className={
                    splitViewMode === "split"
                      ? "flex flex-col justify-between space-y-3 lg:col-span-6"
                      : "space-y-3"
                  }
                >
                  <div className="space-y-2.5">
                    {showingInstitutions ? (
                      pagedInstitutions.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                          <p>No institutions match your filter.</p>
                          <button
                            type="button"
                            onClick={() => {
                              setExploreSearch("");
                              setDistrictFilter("all");
                              setStatusFilter("all");
                              setQuickFilter("all");
                              setPage(1);
                            }}
                            className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-emerald-900 hover:bg-emerald-50"
                          >
                            Reset All Filters
                          </button>
                        </div>
                      ) : (
                        pagedInstitutions.map((inst, idx) => {
                          const dist = districtMap.get(inst.district_id);
                          const stageMeta = PIPELINE_STAGES.find(
                            (s) => s.stage === inst.pipeline_stage
                          );
                          return (
                            <div
                              key={inst.id}
                              style={{ "--stagger": idx } as React.CSSProperties}
                              className="tk-glass-card tk-animate-card tk-spatial-card flex flex-col justify-between gap-3 rounded-xl p-3.5 sm:flex-row sm:items-center"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-base font-bold tabular-nums text-slate-900">
                                    {formatInr(inst.est_value_inr)}
                                  </span>
                                  <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                                    {inst.mou_doc_ref ||
                                      `Stage ${inst.pipeline_stage}`}
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingInstitution(inst);
                                    setModalDistrictId(inst.district_id);
                                    setModalOpen(true);
                                  }}
                                  className="mt-1 block text-left text-sm font-semibold leading-snug text-slate-900 hover:text-blue-600 line-clamp-2 sm:truncate"
                                >
                                  {inst.name}
                                </button>
                                <p className="truncate text-xs text-slate-500">
                                  {dist?.name ?? inst.district_id} •{" "}
                                  {inst.institution_type} • {inst.contact_person}
                                </p>

                                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                                  <span className="inline-flex items-center gap-1 tabular-nums">
                                    <Building2 className="h-3.5 w-3.5 text-slate-400" />
                                    {inst.programmes_conducted} progs
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <Award className="h-3.5 w-3.5 text-slate-400" />
                                    CoE: {COE_STATUS_LABELS[inst.coe_status]}
                                  </span>
                                  <span className="inline-flex items-center gap-1 tabular-nums">
                                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                                    {formatDateShort(inst.next_followup_date)}
                                  </span>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-100 pt-2.5 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                                <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700">
                                  {stageMeta?.shortLabel}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedDistrictId(inst.district_id)
                                  }
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  <MoreVertical className="h-3.5 w-3.5 text-slate-400" />
                                  District
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )
                    ) : (
                      pagedDistricts.map((dist, idx) => {
                        const meta = DISTRICT_STATUS_META[dist.status];
                        return (
                          <div
                            key={dist.id}
                            style={{ "--stagger": idx } as React.CSSProperties}
                            className="tk-glass-card tk-animate-card tk-spatial-card flex items-center justify-between rounded-xl p-3.5"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-slate-900">
                                  {dist.name}
                                </span>
                                <span
                                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${meta.badgeBg} ${meta.badgeText}`}
                                >
                                  {meta.label}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {dist.region} Region • 0 institutions registered
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedDistrictId(dist.id)}
                              className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Open
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Pagination Footer */}
                  <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
                    <span className="tabular-nums">
                      Showing {totalEntries === 0 ? 0 : startIdx + 1} -{" "}
                      {Math.min(startIdx + PAGE_SIZE, totalEntries)} of{" "}
                      {totalEntries} entries
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className="h-7 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <span className="px-2 tabular-nums font-medium text-slate-700">
                        {safePage} / {totalPages}
                      </span>
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() =>
                          setPage((p) => Math.min(totalPages, p + 1))
                        }
                        className="h-7 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </div>

                {splitViewMode === "split" && (
                  <div className="lg:col-span-6">
                    <TamilNaduMap
                      districts={districts}
                      institutions={institutions}
                      selectedDistrictId={selectedDistrictId}
                      statusFilter={statusFilter}
                      onSelectDistrict={(id) => setSelectedDistrictId(id)}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {activeNav === "dashboard" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                  Expansion Dashboard &amp; Insights
                </h1>
                <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-white/80 p-0.5 text-xs">
                  {(
                    [
                      { id: "all", label: "All Time" },
                      { id: "year", label: "This Year" },
                      { id: "90d", label: "90 Days" },
                      { id: "30d", label: "30 Days" },
                      { id: "7d", label: "7 Days" },
                    ] as const
                  ).map((tf) => (
                    <button
                      key={tf.id}
                      type="button"
                      onClick={() => setTimeframe(tf.id)}
                      className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                        timeframe === tf.id
                          ? "bg-emerald-900 text-white"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {tf.label}
                    </button>
                  ))}
                </div>
              </div>
              <KpiStrip kpis={kpis} target={target} />
              <InsightsCharts
                districts={districts}
                institutions={institutions}
                programmes={filteredProgrammesByTime}
              />

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="tk-glass-card rounded-xl p-4">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Annual Expansion Targets
                  </h2>
                  <div className="mt-3 space-y-3">
                    {[
                      {
                        label: "District Coverage",
                        text: `${targetProgress.districts.current} / ${targetProgress.districts.goal} (${targetProgress.districts.percent}%)`,
                        pct: targetProgress.districts.percent,
                      },
                      {
                        label: "Institutional MoUs",
                        text: `${targetProgress.mous.current} / ${targetProgress.mous.goal} (${targetProgress.mous.percent}%)`,
                        pct: targetProgress.mous.percent,
                      },
                      {
                        label: "Centres of Excellence",
                        text: `${targetProgress.coes.current} / ${targetProgress.coes.goal} (${targetProgress.coes.percent}%)`,
                        pct: targetProgress.coes.percent,
                      },
                      {
                        label: "Pipeline Value",
                        text: `${formatInr(targetProgress.value.current)} / ${formatInr(
                          targetProgress.value.goal
                        )}`,
                        pct: targetProgress.value.percent,
                      },
                    ].map((bar) => (
                      <div key={bar.label}>
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-slate-700">
                            {bar.label}
                          </span>
                          <span className="tabular-nums text-slate-500">
                            {bar.text}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                          <div
                            className="h-full rounded-full bg-emerald-800 transition-all"
                            style={{ width: `${bar.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="tk-glass-card rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Upcoming Follow-ups
                    </h2>
                    <span className="text-xs tabular-nums text-slate-500">
                      {pendingFollowUps.length} pending
                    </span>
                  </div>
                  {pendingFollowUps.length === 0 ? (
                    <p className="mt-4 text-xs text-slate-500">
                      No pending follow-ups scheduled.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {pendingFollowUps.slice(0, 6).map((fu) => {
                        const inst = institutions.find(
                          (i) => i.id === fu.institution_id
                        );
                        const overdue = isOverdue(fu.scheduled_date);
                        return (
                          <li
                            key={fu.id}
                            className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-xs font-medium text-slate-900">
                                {inst?.name ?? "Institution"}
                              </div>
                              <div
                                className={`text-[11px] tabular-nums ${
                                  overdue
                                    ? "font-medium text-red-700"
                                    : "text-slate-500"
                                }`}
                              >
                                {formatDateShort(fu.scheduled_date)}
                                {overdue ? " • Overdue" : ""}
                              </div>
                            </div>
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => handleCompleteFollowUp(fu.id)}
                                aria-label="Mark follow-up complete"
                                className="ml-2 rounded p-1 text-slate-400 hover:bg-blue-50 hover:text-blue-700"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>

              {/* Regional Coverage, Pipeline Funnel & MoU Renewal Radar */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div className="tk-glass-card rounded-xl p-4">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Regional Coverage &amp; Revenue
                  </h2>
                  <div className="mt-3 space-y-2.5">
                    {regionSummaries.map((reg) => (
                      <div
                        key={reg.region}
                        className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                      >
                        <div>
                          <div className="font-medium text-slate-900">
                            {reg.region} Region
                          </div>
                          <div className="text-[11px] tabular-nums text-slate-500">
                            {reg.mouSignedDistricts}/{reg.totalDistricts} districts •{" "}
                            {reg.institutions} inst.
                          </div>
                        </div>
                        <div className="font-semibold tabular-nums text-emerald-700">
                          {formatInr(reg.revenueCollectedInr)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="tk-glass-card rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Pipeline Stage Funnel
                    </h2>
                    <span className="text-[11px] font-medium tabular-nums text-emerald-800">
                      {conversionMetrics.discussionToMouPct}% win rate
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2 text-center text-[11px]">
                    <div>
                      <div className="text-slate-500">Outreach→Disc</div>
                      <div className="font-bold tabular-nums text-slate-900">
                        {conversionMetrics.outreachToDiscussionPct}%
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Disc→MoU</div>
                      <div className="font-bold tabular-nums text-emerald-700">
                        {conversionMetrics.discussionToMouPct}%
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Avg Deal</div>
                      <div className="truncate font-bold tabular-nums text-slate-900">
                        {formatInr(conversionMetrics.avgDealSizeInr)}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 space-y-2">
                    {funnelSummary.map((stage) => (
                      <div
                        key={stage.stage}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="truncate text-slate-700">
                          {stage.stage}. {stage.label}
                        </span>
                        <span className="ml-2 shrink-0 font-semibold tabular-nums text-slate-900">
                          {stage.count} ({formatInr(stage.valueInr)})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="tk-glass-card rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      MoU Renewal Radar
                    </h2>
                    <span className="text-xs tabular-nums text-slate-500">
                      {mouExpiryAlerts.length} alerts
                    </span>
                  </div>
                  {mouExpiryAlerts.length === 0 ? (
                    <p className="mt-4 text-xs text-slate-500">
                      No MoUs expiring within 90 days.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {mouExpiryAlerts.slice(0, 6).map((alert) => (
                        <li
                          key={alert.institution.id}
                          className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                        >
                          <span className="truncate font-medium text-slate-900">
                            {alert.institution.name}
                          </span>
                          <span
                            className={`ml-2 shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${
                              alert.urgency === "expired"
                                ? "bg-red-100 text-red-800"
                                : alert.urgency === "critical"
                                ? "bg-amber-100 text-amber-900"
                                : "bg-blue-50 text-blue-700"
                            }`}
                          >
                            {alert.daysRemaining < 0
                              ? `Expired ${Math.abs(alert.daysRemaining)}d ago`
                              : `${alert.daysRemaining}d left`}
                          </span>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => handleExtendMou(alert.institution.id, 1)}
                              className="ml-2 shrink-0 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-900 hover:bg-emerald-100"
                            >
                              +1 Yr
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}

                  {stalledDeals.length > 0 && (
                    <div className="mt-4 border-t border-slate-200/70 pt-3">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">
                          Stalled Deals (14+ days idle)
                        </span>
                        <span className="font-semibold tabular-nums text-amber-700">
                          {stalledDeals.length}
                        </span>
                      </div>
                      <ul className="space-y-1.5">
                        {stalledDeals.slice(0, 3).map((s) => (
                          <li
                            key={s.institution.id}
                            className="flex items-center justify-between rounded bg-amber-50/70 px-2.5 py-1.5 text-[11px]"
                          >
                            <span className="truncate font-medium text-slate-800">
                              {s.institution.name}
                            </span>
                            <span className="ml-2 shrink-0 tabular-nums text-amber-800">
                              {s.daysStale}d idle
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeNav === "contacts" && (
            <ContactsView
              contacts={contacts}
              institutions={institutions}
              districts={districts}
              profiles={profiles}
              userRole={currentUser.role}
              onCreateContact={handleCreateContact}
              onUpdateContact={handleUpdateContact}
              onBulkAssign={handleBulkAssignContacts}
              onBulkMoveStage={handleBulkMoveContactStage}
              onDeleteContact={handleDeleteContact}
            />
          )}

          {activeNav === "calendar" && (
            <CalendarView
              followUps={followUps}
              programmes={programmes}
              institutions={institutions}
              districts={districts}
              userRole={currentUser.role}
              onCompleteFollowUp={handleCompleteFollowUp}
            />
          )}

          {activeNav === "tasks" && (
            <FollowUpTasksView
              followUps={followUps}
              tasks={tasks}
              institutions={institutions}
              districts={districts}
              profiles={profiles}
              userRole={currentUser.role}
              onCompleteFollowUp={handleCompleteFollowUp}
              onCreateTask={handleCreateTask}
              onToggleTask={handleToggleTask}
            />
          )}

          {activeNav === "pipeline" && (
            <KanbanBoard
              districts={districts}
              institutions={institutions}
              currentUserId={currentUser.id}
              userRole={currentUser.role}
              onAddInstitution={() => {
                setEditingInstitution(null);
                setModalDistrictId("chennai");
                setModalOpen(true);
              }}
              onEditInstitution={(inst) => {
                setEditingInstitution(inst);
                setModalDistrictId(inst.district_id);
                setModalOpen(true);
              }}
              onMoveStage={handleMoveStage}
            />
          )}

          {activeNav === "programmes" && (
            <ProgrammesView
              programmes={programmes}
              institutions={institutions}
              districts={districts}
              userRole={currentUser.role}
              onCreateProgramme={handleCreateProgramme}
              onUpdateStatus={handleUpdateProgrammeStatus}
              onRecordPayment={handleRecordPayment}
            />
          )}

          {activeNav === "directory" && (
            <InstitutionDirectory
              districts={districts}
              institutions={institutions}
              userRole={currentUser.role}
              onEditInstitution={(inst) => {
                setEditingInstitution(inst);
                setModalDistrictId(inst.district_id);
                setModalOpen(true);
              }}
              onDeleteInstitution={handleDeleteInstitution}
              onViewProfile={(inst) => setProfileInstitution(inst)}
              onMoveStage={handleMoveStage}
            />
          )}

          {activeNav === "activities" && (
            <ActivitiesView
              logs={logs}
              commLogs={commLogs}
              institutions={institutions}
              districts={districts}
              userRole={currentUser.role}
              onLogCommunication={handleLogCommunication}
            />
          )}

          {activeNav === "performance" && (
            <PerformanceView
              districts={districts}
              institutions={institutions}
              profiles={profiles}
              followUps={followUps}
              target={target}
              userRole={currentUser.role}
              onOpenDistrict={(id) => setSelectedDistrictId(id)}
              onSaveTarget={handleSaveTarget}
            />
          )}

          {activeNav === "team" && (
            <TeamView
              profiles={profiles}
              institutions={institutions}
              followUps={followUps}
              currentUserId={currentUser.id}
              userRole={currentUser.role}
              onChangeRole={handleChangeMemberRole}
            />
          )}

          {activeNav === "settings" && (
            <SettingsView
              profiles={profiles}
              institutions={institutions}
              followUps={followUps}
              currentUserId={currentUser.id}
              userRole={currentUser.role}
              onChangeRole={handleChangeMemberRole}
            />
          )}
          </Slide>
        </main>
      </div>

      {/* District Profile Slide-Over */}
      <DistrictDrawer
        district={selectedDistrict}
        institutions={institutions}
        followUps={followUps}
        activityLogs={logs}
        documents={documents}
        communicationLogs={commLogs}
        userRole={currentUser.role}
        onClose={() => setSelectedDistrictId(null)}
        onChangeDistrictStatus={handleChangeDistrictStatus}
        onAddInstitution={(districtId) => {
          setEditingInstitution(null);
          setModalDistrictId(districtId);
          setModalOpen(true);
        }}
        onEditInstitution={(inst) => {
          setEditingInstitution(inst);
          setModalDistrictId(inst.district_id);
          setModalOpen(true);
        }}
        onCompleteFollowUp={handleCompleteFollowUp}
        onCreateFollowUp={handleCreateFollowUp}
        onLogCommunication={handleLogCommunication}
        onSaveDocument={handleSaveDocument}
        onDeleteDocument={handleDeleteDocument}
      />

      {/* Bulk CSV Import Modal */}
      <CsvImportModal
        open={importOpen}
        districts={districts}
        onClose={() => setImportOpen(false)}
        onImport={handleBulkImport}
      />

      {/* Rich 5-Tab College Profile Modal */}
      <CollegeProfileModal
        institution={profileInstitution}
        district={
          profileInstitution
            ? districtMap.get(profileInstitution.district_id) ?? null
            : null
        }
        contacts={contacts}
        programmes={programmes}
        documents={documents}
        commLogs={commLogs}
        userRole={currentUser.role}
        onClose={() => setProfileInstitution(null)}
        onEdit={(inst) => {
          setEditingInstitution(inst);
          setModalDistrictId(inst.district_id);
          setModalOpen(true);
        }}
      />

      {/* First-Time User Onboarding Wizard */}
      <OnboardingWizard open={wizardOpen} onClose={handleCloseWizard} />

      {/* Unified Quick Add Modal */}
      <QuickAddModal
        open={quickAddOpen}
        institutions={institutions}
        districts={districts}
        profiles={profiles}
        onClose={() => setQuickAddOpen(false)}
        onOpenNewCollege={() => {
          setEditingInstitution(null);
          setModalDistrictId(selectedDistrictId ?? "chennai");
          setModalOpen(true);
        }}
        onCreateContact={handleCreateContact}
        onCreateFollowUp={handleCreateFollowUp}
        onLogCommunication={handleLogCommunication}
        onCreateTask={handleCreateTask}
      />

      {/* Viewport-Safe Add/Edit Modal */}
      <InstitutionFormModal
        open={modalOpen}
        initialDistrictId={modalDistrictId}
        editingInstitution={editingInstitution}
        districts={districts}
        profiles={profiles}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveInstitution}
      />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-4 right-4 z-50 rounded-lg border px-4 py-2.5 text-xs font-medium shadow-md ${
            toast.type === "error"
              ? "border-red-200 bg-red-50 text-red-900"
              : "border-emerald-800 bg-emerald-900 text-white"
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
