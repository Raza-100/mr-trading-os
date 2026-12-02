import { connection } from "next/server";
import { requireStaffAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";
import type { ProductRow } from "@/types/database";
import { InventoryClient } from "./InventoryClient";

export default async function InventoryPage() {
  await connection();
  await requireStaffAccess();
  const supabase = await createClient();

  let products: ProductRow[] = [];
  if (supabase) {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (!error && data) {
      products = data as ProductRow[];
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1C2120]">
          Inventory
        </h1>
        <p className="text-sm text-[#5C6662]">
          Live store product catalog, SKU & barcode lookup, pricing, and stock levels.
        </p>
      </div>

      <InventoryClient initialProducts={products} />
    </div>
  );
}