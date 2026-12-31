"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";

export interface WorkerActionState {
  ok: boolean;
  message: string;
}

export async function updateWorkerAction(
  _prevState: WorkerActionState,
  formData: FormData
): Promise<WorkerActionState> {
  const ctx = await requireOwnerAccess();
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

  if (role && !["owner", "worker", "customer"].includes(role)) {
    return { ok: false, message: "Invalid role." };
  }
  if (workerId === ctx.userId && (!isActive || (role && role !== "owner"))) {
    return { ok: false, message: "You cannot remove your own owner access." };
  }

  // The database blocks granting the owner role from the app.
  const updatePayload: Record<string, unknown> = {
    phone: phone || null,
    assigned_task: assignedTask || null,
    is_active: isActive,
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

export async function setWorkerRequestStatusAction(
  _prevState: WorkerActionState,
  formData: FormData
): Promise<WorkerActionState> {
  await requireOwnerAccess();
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured in environment." };
  }

  const requestId = String(formData.get("request_id") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const decision = String(formData.get("decision") ?? "").trim().toLowerCase();

  if (!requestId || (decision !== "approved" && decision !== "rejected")) {
    return { ok: false, message: "Invalid worker approval request parameters." };
  }

  const { error } = await supabase.rpc("review_worker_request", {
    p_request_id: requestId,
    p_approve: decision === "approved",
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/workers");
  revalidatePath("/");
  return {
    ok: true,
    message:
      decision === "approved"
        ? `Approved worker access for ${phone || "this worker"}.`
        : `Rejected worker access for ${phone || "this worker"}.`,
  };
}