"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  communicationSchema,
  type CommunicationInput,
} from "@/lib/validators/institution";
import type { ActionResult, CommunicationLog } from "@/types/database";

export async function logCommunication(
  input: CommunicationInput
): Promise<ActionResult<CommunicationLog>> {
  const parsed = communicationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid communication log.",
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
    .from("communication_logs")
    .insert({
      ...parsed.data,
      logged_by: user.id,
    })
    .select()
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "Failed to record communication.",
    };
  }

  await supabase
    .from("institutions")
    .update({ last_followup_date: new Date().toISOString().slice(0, 10) })
    .eq("id", parsed.data.institution_id);

  await supabase.from("activity_logs").insert({
    district_id: data.district_id,
    institution_id: data.institution_id,
    actor_id: user.id,
    action_type: "communication_logged",
    summary: `${data.channel} (${data.outcome}): ${data.notes}`,
  });

  revalidatePath("/");
  return { ok: true, data: data as CommunicationLog };
}
