"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { followUpSchema, type FollowUpInput } from "@/lib/validators/institution";
import type { ActionResult, FollowUp } from "@/types/database";

export async function createFollowUp(
  input: FollowUpInput
): Promise<ActionResult<FollowUp>> {
  const parsed = followUpSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid follow-up data.",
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
    .from("follow_ups")
    .insert({
      ...parsed.data,
      assigned_to: parsed.data.assigned_to ?? user.id,
    })
    .select()
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to schedule follow-up." };
  }

  await supabase
    .from("institutions")
    .update({ next_followup_date: parsed.data.scheduled_date })
    .eq("id", parsed.data.institution_id);

  revalidatePath("/");
  return { ok: true, data: data as FollowUp };
}

export async function completeFollowUp(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const { data, error } = await supabase
    .from("follow_ups")
    .update({
      status: "completed",
      completed_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to complete follow-up." };
  }

  await supabase.from("activity_logs").insert({
    district_id: data.district_id,
    institution_id: data.institution_id,
    actor_id: user.id,
    action_type: "followup_completed",
    summary: `Completed follow-up: ${data.notes}`,
  });

  revalidatePath("/");
  return { ok: true, data: undefined };
}
