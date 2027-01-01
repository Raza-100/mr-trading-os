import { connection } from "next/server";
import { requireOwnerAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";
import {
  WorkersClient,
  type CustomerRow,
  type WorkerAccessRequestRow,
  type WorkerProfileRow,
} from "./WorkersClient";

const LIST_LIMIT = 500;
const CUSTOMER_COLUMNS = "id, full_name, phone, user_id, archived_at";

export default async function WorkersPage() {
  await connection();
  const ctx = await requireOwnerAccess();
  const supabase = await createClient();

  let staff: WorkerProfileRow[] = [];
  let pendingRequests: WorkerAccessRequestRow[] = [];
  let customers: CustomerRow[] = [];
  let archivedCustomers: CustomerRow[] = [];
  let customerTotal = 0;
  const loadErrors: string[] = [];

  if (!supabase) {
    loadErrors.push(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then rebuild."
    );
  } else {
    const [staffRes, requestRes, customerRes, archivedRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, role, phone, is_active, assigned_task, offboarded_at")
        .in("role", ["owner", "worker"])
        .order("created_at", { ascending: true })
        .limit(LIST_LIMIT),
      supabase
        .from("worker_access_requests")
        .select("id, user_id, phone, full_name")
        .eq("status", "pending")
        .order("requested_at", { ascending: false })
        .limit(LIST_LIMIT),
      supabase
        .from("customers")
        .select(CUSTOMER_COLUMNS, { count: "exact" })
        .is("archived_at", null)
        .order("full_name", { ascending: true })
        .limit(LIST_LIMIT),
      supabase
        .from("customers")
        .select(CUSTOMER_COLUMNS)
        .not("archived_at", "is", null)
        .order("archived_at", { ascending: false })
        .limit(LIST_LIMIT),
    ]);

    staff = (staffRes.data ?? []) as WorkerProfileRow[];
    pendingRequests = (requestRes.data ?? []) as WorkerAccessRequestRow[];
    customers = (customerRes.data ?? []) as CustomerRow[];
    archivedCustomers = (archivedRes.data ?? []) as CustomerRow[];
    customerTotal = customerRes.count ?? customers.length;

    for (const [label, error] of [
      ["Workers", staffRes.error],
      ["Approval requests", requestRes.error],
      ["Customers", customerRes.error],
      ["Removed customers", archivedRes.error],
    ] as const) {
      if (error) loadErrors.push(`${label} could not be loaded: ${error.message}`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1C2120]">
          Workers &amp; Customers
        </h1>
        <p className="text-sm text-[#5C6662]">
          Approve new workers, manage your team, and remove people who have left.
        </p>
      </div>

      {loadErrors.length > 0 && (
        <div role="alert" className="space-y-1 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900">
          {loadErrors.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      )}

      <WorkersClient
        currentUserId={ctx.userId}
        staff={staff}
        pendingRequests={pendingRequests}
        customers={customers}
        archivedCustomers={archivedCustomers}
        customerTotal={customerTotal}
        countsUnavailable={loadErrors.length > 0}
      />
    </div>
  );
}
