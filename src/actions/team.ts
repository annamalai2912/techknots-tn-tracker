"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult, Profile, UserRole } from "@/types/database";

export async function updateMemberRole(
  profileId: string,
  role: UserRole
): Promise<ActionResult<Profile>> {
  if (!["admin", "coordinator", "viewer"].includes(role)) {
    return { ok: false, error: "Invalid role." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({ role })
    .eq("id", profileId)
    .select()
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message ?? "Only admins can update team roles.",
    };
  }

  revalidatePath("/");
  return { ok: true, data: data as Profile };
}
