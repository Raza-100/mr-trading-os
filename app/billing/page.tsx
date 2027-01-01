import { connection } from "next/server";
import { requireStaffAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";
import type { ProductRow } from "@/types/database";
import { BillingClient, type BillingCustomerOption } from "./BillingClient";

export default async function BillingPage() {
  await connection();
  await requireStaffAccess();
  const supabase = await createClient();

  let products: ProductRow[] = [];
  let customers: BillingCustomerOption[] = [];

  if (supabase) {
    const [productsRes, customersRes] = await Promise.all([
      supabase
        .from("products")
        .select("*")
        .eq("is_active", true)
        .order("name", { ascending: true }),
      supabase
        .from("customers")
        .select("id, full_name, phone")
        .is("archived_at", null)
        .order("full_name", { ascending: true })
        .limit(200),
    ]);

    if (!productsRes.error && productsRes.data) {
      products = productsRes.data as ProductRow[];
    }
    if (!customersRes.error && customersRes.data) {
      customers = customersRes.data as BillingCustomerOption[];
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1C2120]">
          Billing / POS
        </h1>
        <p className="text-sm text-[#5C6662]">
          Counter point-of-sale billing with live stock validation, invoice creation, and stock deduction.
        </p>
      </div>

      <BillingClient products={products} customers={customers} />
    </div>
  );
}