"use server";

import { revalidatePath } from "next/cache";
import { requireStaffAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";

export interface StockEntryActionState {
  ok: boolean;
  message: string;
}

export async function recordStockMovementAction(
  _prevState: StockEntryActionState,
  formData: FormData
): Promise<StockEntryActionState> {
  await requireStaffAccess();
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured in environment." };
  }

  const productId = String(formData.get("product_id") ?? "").trim();
  const movementTypeRaw = String(formData.get("movement_type") ?? "stock_entry").trim();
  const qtyInput = Number(formData.get("quantity") ?? 0);
  const unitCostRaw = String(formData.get("unit_cost") ?? "").trim();
  const note = String(formData.get("reference_note") ?? "").trim();

  const movementType =
    movementTypeRaw === "adjustment" ? "adjustment" : "stock_entry";

  if (!productId) {
    return { ok: false, message: "Please select a product." };
  }
  if (Number.isNaN(qtyInput) || qtyInput === 0) {
    return { ok: false, message: "Quantity must be a non-zero number." };
  }
  if (movementType === "stock_entry" && qtyInput < 0) {
    return { ok: false, message: "Incoming stock_entry quantity must be greater than 0." };
  }

  const parsedUnitCost =
    unitCostRaw !== "" && !Number.isNaN(Number(unitCostRaw)) && Number(unitCostRaw) >= 0
      ? Number(unitCostRaw)
      : null;

  const { data: nextStock, error } = await supabase.rpc("record_stock_movement", {
    p_product_id: productId,
    p_type: movementType,
    p_quantity: qtyInput,
    p_unit_cost: parsedUnitCost,
    p_note: note || null,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/stock-entry");
  revalidatePath("/inventory");
  revalidatePath("/");

  return {
    ok: true,
    message: `${movementType === "stock_entry" ? "Added stock" : "Adjusted stock"}. New stock: ${nextStock}.`,
  };
}
