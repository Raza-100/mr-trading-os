"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";

export interface WorkerActionState {
  ok: boolean;
  message: string;
}

const NOT_CONFIGURED: WorkerActionState = {
  ok: false,
  message: "Supabase is not configured in environment.",
};

/** Verifies the signed-in caller is an active owner; the database checks again. */
async function ownerClient() {
  const ctx = await requireOwnerAccess();
  return { ctx, supabase: await createClient() };
}

function refresh() {
  for (const path of ["/workers", "/customers", "/billing", "/"]) {
    revalidatePath(path);
  }
}

export async function updateWorkerAction(
  _prevState: WorkerActionState,
  formData: FormData
): Promise<WorkerActionState> {
  const { ctx, supabase } = await ownerClient();
  if (!supabase) return NOT_CONFIGURED;

  const workerId = String(formData.get("worker_id") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const assignedTask = String(formData.get("assigned_task") ?? "").trim();
  const isActive = formData.get("is_active") === "true";

  if (!workerId) return { ok: false, message: "Missing team member ID." };
  if (workerId === ctx.userId && !isActive) {
    return { ok: false, message: "You cannot deactivate your own account." };
  }

  // RLS hides refused rows without an error, so confirm a row really changed.
  const { data, error } = await supabase
    .from("profiles")
    .update({
      phone: phone || null,
      assigned_task: assignedTask || null,
      is_active: isActive,
    })
    .eq("id", workerId)
    .is("offboarded_at", null)
    .select("id");

  if (error) return { ok: false, message: error.message };
  if (!data?.length) {
    return { ok: false, message: "Nothing was changed. Refresh the page and try again." };
  }

  refresh();
  return { ok: true, message: "Saved." };
}

export async function setWorkerRequestStatusAction(
  _prevState: WorkerActionState,
  formData: FormData
): Promise<WorkerActionState> {
  const { supabase } = await ownerClient();
  if (!supabase) return NOT_CONFIGURED;

  const requestId = String(formData.get("request_id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim() || "this worker";
  const decision = String(formData.get("decision") ?? "").trim();

  if (!requestId || (decision !== "approved" && decision !== "rejected")) {
    return { ok: false, message: "Invalid worker approval request." };
  }

  const { error } = await supabase.rpc("review_worker_request", {
    p_request_id: requestId,
    p_approve: decision === "approved",
  });
  if (error) return { ok: false, message: error.message };

  refresh();
  return {
    ok: true,
    message: decision === "approved" ? `Approved ${name}.` : `Rejected ${name}.`,
  };
}

export async function peopleAction(
  _prevState: WorkerActionState,
  formData: FormData
): Promise<WorkerActionState> {
  const { supabase } = await ownerClient();
  if (!supabase) return NOT_CONFIGURED;

  const id = String(formData.get("id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim() || "Record";
  const intent = String(formData.get("intent") ?? "");
  if (!id) return { ok: false, message: "Missing ID." };

  let message: string;
  let failure: string | undefined;

  if (intent === "offboard_worker" || intent === "restore_worker") {
    const offboard = intent === "offboard_worker";
    const { error } = await supabase.rpc("set_worker_offboarded", {
      p_user_id: id,
      p_offboard: offboard,
    });
    failure = error?.message;
    message = offboard
      ? `${name} was removed and can no longer use store screens. Past bills and stock entries are kept.`
      : `${name} is an active worker again.`;
  } else if (intent === "remove_customer") {
    const { data, error } = await supabase.rpc("remove_customer", { p_customer_id: id });
    failure = error?.message;
    message =
      data === "archived"
        ? `${name} has past bills or orders, so the record was archived, not deleted.`
        : `${name} had no bills or orders and was permanently deleted.`;
  } else if (intent === "restore_customer") {
    const { error } = await supabase.rpc("restore_customer", { p_customer_id: id });
    failure = error?.message;
    message = `${name} was restored.`;
  } else {
    return { ok: false, message: "Unknown action." };
  }

  if (failure) return { ok: false, message: failure };
  refresh();
  return { ok: true, message };
}
