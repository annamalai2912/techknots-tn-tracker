"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { targetSchema, type TargetInput } from "@/lib/validators/institution";
import type { ActionResult, ExpansionTarget } from "@/types/database";

export async function updateExpansionTarget(
  input: TargetInput
): Promise<ActionResult<ExpansionTarget>> {
  const parsed = targetSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid target values.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const { id, ...fields } = parsed.data;

  const { data, error } = await supabase
    .from("expansion_targets")
    .update(fields)
    .eq("id", id)
    .select()
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "Failed to update expansion targets (admin required).",
    };
  }

  revalidatePath("/");
  return { ok: true, data: data as ExpansionTarget };
}
