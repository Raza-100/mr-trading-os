import { connection } from "next/server";
import { requireOwnerAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";
import { isOwnerRole } from "@/lib/auth/session";
import {
  WorkersClient,
  type WorkerAccessRequestRow,
  type WorkerProfileRow,
} from "./WorkersClient";

export default async function WorkersPage() {
  await connection();
  const ctx = await requireOwnerAccess();
  const supabase = await createClient();

  let workers: WorkerProfileRow[] = [];
  let pendingRequests: WorkerAccessRequestRow[] = [];

  if (supabase) {
    const [{ data, error }, { data: reqRows }] = await Promise.all([
      supabase
        .from("profiles")
        .select(
          "id, full_name, role, phone, is_active, assigned_task, created_at"
        )
        .order("created_at", { ascending: true })
        .limit(100),
      supabase
        .from("worker_access_requests")
        .select("id, user_id, phone, full_name, status, requested_at")
        .eq("status", "pending")
        .order("requested_at", { ascending: false })
        .limit(50),
    ]);

    if (!error && data) {
      workers = data as WorkerProfileRow[];
    }
    if (reqRows) {
      pendingRequests = reqRows as WorkerAccessRequestRow[];
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1C2120]">
          Workers & Staff
        </h1>
        <p className="text-sm text-[#5C6662]">
          Approve phone-verified worker requests, assign roles and tasks, and manage active staff in PostgreSQL.
        </p>
      </div>

      <WorkersClient
        workers={workers}
        pendingRequests={pendingRequests}
        canApproveRequests={isOwnerRole(ctx.role)}
      />
    </div>
  );
}