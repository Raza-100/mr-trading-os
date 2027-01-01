import { connection } from "next/server";
import { requireOwnerAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";
import { fetchPeople, firstParam, pageParam, type PeopleList, type PeoplePage } from "@/lib/people";
import {
  WorkersClient,
  type CustomerRow,
  type WorkerAccessRequestRow,
  type WorkerProfileRow,
} from "./WorkersClient";

const EMPTY = { rows: [], total: 0, page: 1, error: null };

export default async function WorkersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const ctx = await requireOwnerAccess();
  const params = await searchParams;
  const tab = firstParam(params.tab) === "customers" ? "customers" : "workers";
  const removed = firstParam(params.view) === "removed";
  const query = firstParam(params.q).slice(0, 80);
  const rawStatus = firstParam(params.status);
  const status = rawStatus === "active" || rawStatus === "inactive" ? rawStatus : "all";
  const list: PeopleList =
    tab === "workers" ? (removed ? "former" : "team") : removed ? "archived" : "customers";
  const supabase = await createClient();

  let main: PeoplePage<WorkerProfileRow | CustomerRow> = EMPTY;
  let pending: PeoplePage<WorkerAccessRequestRow> = EMPTY;
  const counts = { workers: 0, approved: 0, customers: 0 };
  const loadErrors: string[] = [];

  if (!supabase) {
    loadErrors.push(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then rebuild."
    );
  } else {
    const workerCount = () =>
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "worker")
        .is("offboarded_at", null);
    const [mainRes, pendingRes, workers, approved, customers] = await Promise.all([
      fetchPeople<WorkerProfileRow | CustomerRow>(supabase, list, {
        query,
        status,
        page: pageParam(params.page),
      }),
      fetchPeople<WorkerAccessRequestRow>(supabase, "pending", { page: pageParam(params.pp) }),
      workerCount(),
      workerCount().eq("is_active", true),
      supabase.from("customers").select("id", { count: "exact", head: true }).is("archived_at", null),
    ]);

    main = mainRes;
    pending = pendingRes;
    counts.workers = workers.count ?? 0;
    counts.approved = approved.count ?? 0;
    counts.customers = customers.count ?? 0;

    const errors = [main.error, pending.error, workers.error?.message, approved.error?.message, customers.error?.message];
    for (const message of new Set(errors)) {
      if (message) loadErrors.push(`Could not load data: ${message}`);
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
        key={`${tab}-${removed}`}
        currentUserId={ctx.userId}
        tab={tab}
        removed={removed}
        query={query}
        status={status}
        main={main}
        pending={pending}
        counts={counts}
        countsUnavailable={loadErrors.length > 0}
      />
    </div>
  );
}
