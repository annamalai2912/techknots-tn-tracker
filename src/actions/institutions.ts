"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  institutionSchema,
  type InstitutionInput,
} from "@/lib/validators/institution";
import { PIPELINE_STAGES } from "@/lib/constants/districts";
import type { ActionResult, Institution } from "@/types/database";

export async function createInstitution(
  input: InstitutionInput
): Promise<ActionResult<Institution>> {
  const parsed = institutionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid institution data.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  // Duplicate college guard within same district
  const { data: existing } = await supabase
    .from("institutions")
    .select("id")
    .eq("district_id", parsed.data.district_id)
    .ilike("name", parsed.data.name.trim())
    .maybeSingle();

  if (existing) {
    return {
      ok: false,
      error: `"${parsed.data.name}" is already registered in this district.`,
    };
  }

  const payload = {
    ...parsed.data,
    created_by: user.id,
    assigned_to: parsed.data.assigned_to ?? user.id,
  };

  const { data, error } = await supabase
    .from("institutions")
    .insert(payload)
    .select()
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to create institution." };
  }

  await supabase.from("activity_logs").insert({
    district_id: data.district_id,
    institution_id: data.id,
    actor_id: user.id,
    action_type: "institution_created",
    summary: `Registered ${data.name} (${data.institution_type})`,
  });

  if (data.next_followup_date) {
    await supabase.from("follow_ups").insert({
      institution_id: data.id,
      district_id: data.district_id,
      scheduled_date: data.next_followup_date,
      notes: `Scheduled outreach with ${data.contact_person}`,
      assigned_to: data.assigned_to,
    });
  }

  revalidatePath("/");
  return { ok: true, data: data as Institution };
}

export async function updateInstitution(
  id: string,
  input: InstitutionInput
): Promise<ActionResult<Institution>> {
  const parsed = institutionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid institution data.",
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
    .from("institutions")
    .update(parsed.data)
    .eq("id", id)
    .select()
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to update institution." };
  }

  await supabase.from("activity_logs").insert({
    district_id: data.district_id,
    institution_id: data.id,
    actor_id: user.id,
    action_type: "institution_updated",
    summary: `Updated details for ${data.name}`,
  });

  revalidatePath("/");
  return { ok: true, data: data as Institution };
}

export async function updatePipelineStage(
  id: string,
  newStage: number
): Promise<ActionResult<Institution>> {
  if (!Number.isInteger(newStage) || newStage < 1 || newStage > 9) {
    return { ok: false, error: "Pipeline stage must be between 1 and 9." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const mouStatusUpdate = newStage >= 7 ? { mou_status: "signed" as const } : {};

  const { data, error } = await supabase
    .from("institutions")
    .update({
      pipeline_stage: newStage,
      ...mouStatusUpdate,
    })
    .eq("id", id)
    .select()
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to update pipeline stage." };
  }

  const stageLabel =
    PIPELINE_STAGES.find((s) => s.stage === newStage)?.label ?? `Stage ${newStage}`;

  await supabase.from("activity_logs").insert({
    district_id: data.district_id,
    institution_id: data.id,
    actor_id: user.id,
    action_type: newStage >= 7 ? "mou_signed" : "stage_changed",
    summary: `Moved ${data.name} to "${stageLabel}"`,
  });

  revalidatePath("/");
  return { ok: true, data: data as Institution };
}

export async function deleteInstitution(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const { error } = await supabase.from("institutions").delete().eq("id", id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  return { ok: true, data: undefined };
}

export async function bulkImportInstitutions(
  rows: InstitutionInput[]
): Promise<ActionResult<Institution[]>> {
  if (!Array.isArray(rows) || rows.length === 0) {
    return { ok: false, error: "No valid rows to import." };
  }
  if (rows.length > 200) {
    return { ok: false, error: "Maximum 200 rows per batch import." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const validPayloads = [];
  for (let i = 0; i < rows.length; i++) {
    const parsed = institutionSchema.safeParse(rows[i]);
    if (!parsed.success) {
      return {
        ok: false,
        error: `Row ${i + 1}: ${parsed.error.issues[0]?.message ?? "Invalid data"}`,
      };
    }
    validPayloads.push({
      ...parsed.data,
      created_by: user.id,
      assigned_to: parsed.data.assigned_to ?? user.id,
    });
  }

  const { data, error } = await supabase
    .from("institutions")
    .insert(validPayloads)
    .select();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Bulk import failed." };
  }

  revalidatePath("/");
  return { ok: true, data: data as Institution[] };
}

export async function extendMouExpiry(
  id: string,
  years: number
): Promise<ActionResult<Institution>> {
  if (![1, 2, 3].includes(years)) {
    return { ok: false, error: "Extension must be 1, 2, or 3 years." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, error: "Authentication required." };

  const { data: current } = await supabase
    .from("institutions")
    .select("name, district_id, mou_expiry_date")
    .eq("id", id)
    .single();

  if (!current) return { ok: false, error: "Institution not found." };

  const baseDate = current.mou_expiry_date
    ? new Date(current.mou_expiry_date)
    : new Date();
  if (baseDate < new Date()) baseDate.setTime(Date.now());
  baseDate.setFullYear(baseDate.getFullYear() + years);
  const newExpiry = baseDate.toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from("institutions")
    .update({ mou_expiry_date: newExpiry, mou_status: "signed" })
    .eq("id", id)
    .select()
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to extend MoU." };
  }

  await supabase.from("activity_logs").insert({
    district_id: current.district_id,
    institution_id: id,
    actor_id: user.id,
    action_type: "mou_renewed",
    summary: `Extended MoU for ${current.name} by ${years} year(s) to ${newExpiry}`,
  });

  revalidatePath("/");
  return { ok: true, data: data as Institution };
}
