"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  programmeSchema,
  type ProgrammeInput,
} from "@/lib/validators/institution";
import type { ActionResult, Programme, ProgrammeStatus } from "@/types/database";

export async function createProgramme(
  input: ProgrammeInput
): Promise<ActionResult<Programme>> {
  const parsed = programmeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid programme data.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const { data, error } = await supabase
    .from("programmes")
    .insert({
      ...parsed.data,
      created_by: user.id,
    })
    .select()
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to create programme." };
  }

  if (data.status === "completed") {
    const { data: inst } = await supabase
      .from("institutions")
      .select("programmes_conducted")
      .eq("id", data.institution_id)
      .single();
    if (inst) {
      await supabase
        .from("institutions")
        .update({
          programmes_conducted: Number(inst.programmes_conducted || 0) + 1,
        })
        .eq("id", data.institution_id);
    }
  }

  await supabase.from("activity_logs").insert({
    district_id: data.district_id,
    institution_id: data.institution_id,
    actor_id: user.id,
    action_type: "programme_scheduled",
    summary: `Scheduled ${data.category}: "${data.title}" (${data.students_count} students)`,
  });

  revalidatePath("/");
  return { ok: true, data: data as Programme };
}

export async function updateProgrammeStatus(
  id: string,
  status: ProgrammeStatus
): Promise<ActionResult<Programme>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const { data, error } = await supabase
    .from("programmes")
    .update({ status })
    .eq("id", id)
    .select()
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to update programme." };
  }

  revalidatePath("/");
  return { ok: true, data: data as Programme };
}

export async function recordProgrammePayment(
  id: string,
  collectedInr: number
): Promise<ActionResult<Programme>> {
  if (!Number.isFinite(collectedInr) || collectedInr < 0) {
    return { ok: false, error: "Collected amount must be 0 or greater." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const { data, error } = await supabase
    .from("programmes")
    .update({ collected_inr: collectedInr })
    .eq("id", id)
    .select()
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to record payment." };
  }

  revalidatePath("/");
  return { ok: true, data: data as Programme };
}
