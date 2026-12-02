import { requireStaffAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";
import type { ProductRow } from "@/types/database";
import { StockEntryClient } from "./StockEntryClient";

export default async function StockEntryPage() {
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
          Stock Entry
        </h1>
        <p className="text-sm text-[#5C6662]">
          Record incoming stock deliveries and stock adjustments with live PostgreSQL updates.
        </p>
      </div>

      <StockEntryClient products={products} />
    </div>
  );
}
