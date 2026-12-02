import { connection } from "next/server";
import { requireStaffAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";
import { WorkersClient, type WorkerProfileRow } from "./WorkersClient";

export default async function WorkersPage() {
  await connection();
  await requireStaffAccess();
  const supabase = await createClient();

  let workers: WorkerProfileRow[] = [];
  if (supabase) {
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "id, full_name, role, phone, is_active, assigned_task, created_at"
      )
      .order("created_at", { ascending: true })
      .limit(100);

    if (!error && data) {
      workers = data as WorkerProfileRow[];
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1C2120]">
          Workers & Staff
        </h1>
        <p className="text-sm text-[#5C6662]">
          View team profiles, update roles and assigned tasks, and manage active status in PostgreSQL.
        </p>
      </div>

      <WorkersClient workers={workers} />
    </div>
  );
}