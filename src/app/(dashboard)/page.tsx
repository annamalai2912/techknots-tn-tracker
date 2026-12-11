import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TrackerWorkspace } from "@/components/layout/TrackerWorkspace";
import type {
  ActivityLog,
  CommunicationLog,
  Contact,
  District,
  ExpansionTarget,
  FollowUp,
  Institution,
  InternalTask,
  MouDocument,
  Profile,
  Programme,
  UserRole,
} from "@/types/database";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    { data: profile },
    { data: districts },
    { data: institutions },
    { data: followUps },
    { data: logs },
    { data: target },
    { data: profiles },
    { data: programmes },
    { data: documents },
    { data: communicationLogs },
    { data: contacts },
    { data: internalTasks },
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("districts").select("*").order("name", { ascending: true }),
    supabase
      .from("institutions")
      .select("*")
      .order("updated_at", { ascending: false }),
    supabase
      .from("follow_ups")
      .select("*")
      .order("scheduled_date", { ascending: true }),
    supabase
      .from("activity_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("expansion_targets")
      .select("*")
      .eq("is_active", true)
      .maybeSingle(),
    supabase.from("profiles").select("*").order("full_name", { ascending: true }),
    supabase
      .from("programmes")
      .select("*")
      .order("start_date", { ascending: false }),
    supabase
      .from("mou_documents")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("communication_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("contacts")
      .select("*")
      .order("updated_at", { ascending: false }),
    supabase
      .from("internal_tasks")
      .select("*")
      .order("due_date", { ascending: true }),
  ]);

  const currentUser = {
    id: user.id,
    email: user.email ?? "",
    fullName:
      (profile as Profile | null)?.full_name ??
      user.email?.split("@")[0] ??
      "Coordinator",
    role: ((profile as Profile | null)?.role ?? "coordinator") as UserRole,
  };

  return (
    <TrackerWorkspace
      currentUser={currentUser}
      initialDistricts={(districts as District[]) ?? []}
      initialInstitutions={(institutions as Institution[]) ?? []}
      initialFollowUps={(followUps as FollowUp[]) ?? []}
      initialLogs={(logs as ActivityLog[]) ?? []}
      initialTarget={(target as ExpansionTarget | null) ?? null}
      initialProgrammes={(programmes as Programme[]) ?? []}
      initialDocuments={(documents as MouDocument[]) ?? []}
      initialCommunicationLogs={(communicationLogs as CommunicationLog[]) ?? []}
      initialContacts={(contacts as Contact[]) ?? []}
      initialTasks={(internalTasks as InternalTask[]) ?? []}
      profiles={(profiles as Profile[]) ?? []}
    />
  );
}
