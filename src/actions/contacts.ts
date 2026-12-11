"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  contactSchema,
  type ContactInput,
} from "@/lib/validators/institution";
import type { ActionResult, Contact } from "@/types/database";

export async function createContact(
  input: ContactInput
): Promise<ActionResult<Contact>> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid contact data.",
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
    .from("contacts")
    .insert({
      ...parsed.data,
      assigned_to: parsed.data.assigned_to ?? user.id,
      created_by: user.id,
    })
    .select()
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to save contact." };
  }

  await supabase.from("activity_logs").insert({
    district_id: data.district_id,
    institution_id: data.institution_id,
    actor_id: user.id,
    action_type: "contact_added",
    summary: `Added contact ${data.name} (${data.designation}, ${data.department})`,
  });

  revalidatePath("/");
  return { ok: true, data: data as Contact };
}

export async function updateContact(
  id: string,
  input: Partial<ContactInput>
): Promise<ActionResult<Contact>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const { data, error } = await supabase
    .from("contacts")
    .update(input)
    .eq("id", id)
    .select()
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to update contact." };
  }

  revalidatePath("/");
  return { ok: true, data: data as Contact };
}

export async function bulkAssignContacts(
  ids: string[],
  assignedTo: string
): Promise<ActionResult> {
  if (ids.length === 0) return { ok: false, error: "Select at least one contact." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: "Authentication required." };

  const { error } = await supabase
    .from("contacts")
    .update({ assigned_to: assignedTo })
    .in("id", ids);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/");
  return { ok: true, data: undefined };
}

export async function bulkMoveContactStage(
  ids: string[],
  pipelineStage: number
): Promise<ActionResult> {
  if (ids.length === 0) return { ok: false, error: "Select at least one contact." };
  if (pipelineStage < 1 || pipelineStage > 9) {
    return { ok: false, error: "Stage must be between 1 and 9." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: "Authentication required." };

  const { error } = await supabase
    .from("contacts")
    .update({ pipeline_stage: pipelineStage })
    .in("id", ids);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/");
  return { ok: true, data: undefined };
}

export async function deleteContact(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: "Authentication required." };

  const { error } = await supabase.from("contacts").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/");
  return { ok: true, data: undefined };
}
