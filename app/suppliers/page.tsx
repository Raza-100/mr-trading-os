import { connection } from "next/server";
import { requireOwnerAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";
import { SuppliersClient, type SupplierRecord } from "./SuppliersClient";

export default async function SuppliersPage() {
  await connection();
  await requireOwnerAccess();
  const supabase = await createClient();

  let suppliers: SupplierRecord[] = [];
  if (supabase) {
    const { data, error } = await supabase
      .from("suppliers")
      .select("id, name, contact_person, phone, email, address, notes")
      .order("name", { ascending: true })
      .limit(200);

    if (!error && data) {
      suppliers = data as SupplierRecord[];
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1C2120]">
          Suppliers
        </h1>
        <p className="text-sm text-[#5C6662]">
          Manage wholesale suppliers, contact details, and restock notes in PostgreSQL.
        </p>
      </div>

      <SuppliersClient suppliers={suppliers} />
    </div>
  );
}