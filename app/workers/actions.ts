"use server";

import { revalidatePath } from "next/cache";
import { requireStaffAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";

export interface WorkerActionState {
  ok: boolean;
  message: string;
}

export async function updateWorkerAction(
  _prevState: WorkerActionState,
  formData: FormData
): Promise<WorkerActionState> {
  await requireStaffAccess();
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured in environment." };
  }

  const workerId = String(formData.get("worker_id") ?? "").trim();
  const role = String(formData.get("role") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const assignedTask = String(formData.get("assigned_task") ?? "").trim();
  const isActive = formData.get("is_active") === "true";

  if (!workerId) {
    return { ok: false, message: "Missing team member ID." };
  }

  const updatePayload: Record<string, unknown> = {
    phone: phone || null,
    assigned_task: assignedTask || null,
    is_active: isActive,
    updated_at: new Date().toISOString(),
  };

  if (role) {
    updatePayload.role = role;
  }

  const { error } = await supabase
    .from("profiles")
    .update(updatePayload)
    .eq("id", workerId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/workers");
  return { ok: true, message: "Updated team member profile in PostgreSQL." };
}