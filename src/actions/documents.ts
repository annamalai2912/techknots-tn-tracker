"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  documentSchema,
  type DocumentInput,
} from "@/lib/validators/institution";
import type { ActionResult, MouDocument } from "@/types/database";

export async function createMouDocument(
  input: DocumentInput
): Promise<ActionResult<MouDocument>> {
  const parsed = documentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid document metadata.",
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
    .from("mou_documents")
    .insert({
      ...parsed.data,
      uploaded_by: user.id,
    })
    .select()
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Failed to save document." };
  }

  await supabase.from("activity_logs").insert({
    district_id: data.district_id,
    institution_id: data.institution_id,
    actor_id: user.id,
    action_type: "document_uploaded",
    summary: `Uploaded ${data.doc_type}: "${data.title}"`,
  });

  revalidatePath("/");
  return { ok: true, data: data as MouDocument };
}

export async function deleteMouDocument(
  id: string,
  filePath: string
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  if (filePath && !filePath.startsWith("external:")) {
    await supabase.storage.from("mou-documents").remove([filePath]);
  }

  const { error } = await supabase.from("mou_documents").delete().eq("id", id);
  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/");
  return { ok: true, data: undefined };
}
