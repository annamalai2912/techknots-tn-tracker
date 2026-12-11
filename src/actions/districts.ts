"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { DISTRICT_STATUS_META } from "@/lib/constants/districts";
import type { ActionResult, District, DistrictStatus } from "@/types/database";

const VALID_STATUSES: DistrictStatus[] = [
  "mou_signed",
  "in_discussion",
  "contacted",
  "not_signed",
  "not_verified",
];

export async function updateDistrictStatus(
  districtId: string,
  status: DistrictStatus,
  manualOverride = true
): Promise<ActionResult<District>> {
  if (!VALID_STATUSES.includes(status)) {
    return { ok: false, error: "Invalid district status." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const { data, error } = await supabase
    .from("districts")
    .update({
      status,
      status_manual_override: manualOverride,
    })
    .eq("id", districtId)
    .select()
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to update district status." };
  }

  await supabase.from("activity_logs").insert({
    district_id: districtId,
    actor_id: user.id,
    action_type: "district_status_changed",
    summary: `District status set to "${DISTRICT_STATUS_META[status].label}"`,
  });

  revalidatePath("/");
  return { ok: true, data: data as District };
}
