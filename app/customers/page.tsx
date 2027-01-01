import { connection } from "next/server";
import { requireStaffAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";
import { Pager } from "@/components/ui/Pager";
import { fetchPeople, firstParam, pageParam, type PeoplePage } from "@/lib/people";
import { CustomersClient, type CustomerRecord } from "./CustomersClient";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  await requireStaffAccess();
  const params = await searchParams;
  const query = firstParam(params.q).slice(0, 80);
  const supabase = await createClient();

  let result: PeoplePage<CustomerRecord> = { rows: [], total: 0, page: 1, error: null };
  if (supabase) {
    result = await fetchPeople<CustomerRecord>(supabase, "customers", {
      query,
      page: pageParam(params.page),
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1C2120]">
          Customers
        </h1>
        <p className="text-sm text-[#5C6662]">
          Manage repeat customers, contact numbers, and delivery addresses in PostgreSQL.
        </p>
      </div>

      {result.error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900">
          Customers could not be loaded: {result.error}
        </p>
      )}

      <CustomersClient customers={result.rows} total={result.total} query={query} />
      <Pager path="/customers" params={{ q: query }} page={result.page} total={result.total} />
    </div>
  );
}