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
  const ctx = await requireStaffAccess();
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

  const { data: product, error: fetchError } = await supabase
    .from("products")
    .select("id, name, sku, stock_quantity, cost_price")
    .eq("id", productId)
    .single();

  if (fetchError || !product) {
    return { ok: false, message: fetchError?.message ?? "Selected product was not found." };
  }

  const currentStock = Number(product.stock_quantity ?? 0);
  const nextStock = currentStock + qtyInput;

  if (nextStock < 0) {
    return {
      ok: false,
      message: `Adjustment would result in negative stock (${nextStock}). Current stock is ${currentStock}.`,
    };
  }

  const parsedUnitCost =
    unitCostRaw !== "" && !Number.isNaN(Number(unitCostRaw)) && Number(unitCostRaw) >= 0
      ? Number(unitCostRaw)
      : null;

  const productUpdate: {
    stock_quantity: number;
    updated_at: string;
    cost_price?: number;
  } = {
    stock_quantity: nextStock,
    updated_at: new Date().toISOString(),
  };

  if (parsedUnitCost !== null) {
    productUpdate.cost_price = parsedUnitCost;
  }

  const { error: updateError } = await supabase
    .from("products")
    .update(productUpdate)
    .eq("id", productId);

  if (updateError) {
    return { ok: false, message: updateError.message };
  }

  // Insert into stock_movements if the table accepts these columns
  const movementPayload: Record<string, unknown> = {
    product_id: productId,
    movement_type: movementType,
    quantity: qtyInput,
    unit_cost: parsedUnitCost ?? Number(product.cost_price ?? 0),
    reference_note: note || null,
    created_by: ctx.userId ?? null,
  };

  const { error: movementError } = await supabase
    .from("stock_movements")
    .insert(movementPayload);

  if (movementError) {
    // Fallback if schema uses qty_change instead of quantity
    const fallbackPayload: Record<string, unknown> = {
      product_id: productId,
      movement_type: movementType,
      qty_change: qtyInput,
      unit_cost: parsedUnitCost ?? Number(product.cost_price ?? 0),
      reference_note: note || null,
      created_by: ctx.userId ?? null,
    };
    const { error: retryError } = await supabase
      .from("stock_movements")
      .insert(fallbackPayload);

    if (retryError) {
      return {
        ok: true,
        message: `Updated ${product.name} stock to ${nextStock}, though movement log note: ${retryError.message}`,
      };
    }
  }

  revalidatePath("/stock-entry");
  revalidatePath("/inventory");
  revalidatePath("/");

  return {
    ok: true,
    message: `${movementType === "stock_entry" ? "Added stock" : "Adjusted stock"} for ${product.name} (${product.sku}): ${currentStock} -> ${nextStock}.`,
  };
}
