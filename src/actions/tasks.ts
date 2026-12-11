"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  internalTaskSchema,
  type InternalTaskInput,
} from "@/lib/validators/institution";
import type { ActionResult, InternalTask } from "@/types/database";

export async function createInternalTask(
  input: InternalTaskInput
): Promise<ActionResult<InternalTask>> {
  const parsed = internalTaskSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid task data.",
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
    .from("internal_tasks")
    .insert({
      ...parsed.data,
      assigned_to: parsed.data.assigned_to ?? user.id,
      created_by: user.id,
    })
    .select()
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to create task." };
  }

  revalidatePath("/");
  return { ok: true, data: data as InternalTask };
}

export async function toggleInternalTask(
  id: string,
  completed: boolean
): Promise<ActionResult<InternalTask>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const { data, error } = await supabase
    .from("internal_tasks")
    .update({ completed })
    .eq("id", id)
    .select()
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to update task." };
  }

  revalidatePath("/");
  return { ok: true, data: data as InternalTask };
}
