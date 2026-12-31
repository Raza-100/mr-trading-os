import { connection } from "next/server";
import { requireStaffAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";
import { CustomersClient, type CustomerRecord } from "./CustomersClient";

export default async function CustomersPage() {
  await connection();
  await requireStaffAccess();
  const supabase = await createClient();

  let customers: CustomerRecord[] = [];
  if (supabase) {
    const { data, error } = await supabase
      .from("customers")
      .select("id, full_name, phone, email, delivery_address, created_at")
      .is("archived_at", null)
      .order("created_at", { ascending: false })
      .limit(200);

    if (!error && data) {
      customers = data as CustomerRecord[];
    }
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

      <CustomersClient customers={customers} />
    </div>
  );
}