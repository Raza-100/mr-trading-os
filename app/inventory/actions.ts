"use server";

import { revalidatePath } from "next/cache";
import { requireStaffAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";

export interface InventoryActionState {
  ok: boolean;
  message: string;
}

export async function createProductAction(
  _prevState: InventoryActionState,
  formData: FormData
): Promise<InventoryActionState> {
  const ctx = await requireStaffAccess();
  if (ctx.isConfigured && ctx.role !== "owner") {
    return { ok: false, message: "Only the owner can add or change products." };
  }
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured in environment." };
  }

  const sku = String(formData.get("sku") ?? "").trim();
  const barcodeRaw = String(formData.get("barcode") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const category = String(formData.get("category") ?? "General").trim() || "General";
  const unit = String(formData.get("unit") ?? "pcs").trim() || "pcs";
  const costPrice = Number(formData.get("cost_price") ?? 0);
  const sellingPrice = Number(formData.get("selling_price") ?? 0);
  const stockQuantity = Number(formData.get("stock_quantity") ?? 0);
  const reorderLevel = Number(formData.get("reorder_level") ?? 5);
  const isPublishedOnline = formData.get("is_published_online") === "on";

  if (!sku || !name) {
    return { ok: false, message: "SKU and Product Name are required." };
  }
  if (
    Number.isNaN(costPrice) ||
    Number.isNaN(sellingPrice) ||
    Number.isNaN(stockQuantity) ||
    Number.isNaN(reorderLevel) ||
    costPrice < 0 ||
    sellingPrice < 0 ||
    stockQuantity < 0 ||
    reorderLevel < 0
  ) {
    return {
      ok: false,
      message: "Prices, stock quantity, and reorder level must be non-negative numbers.",
    };
  }

  const { error } = await supabase.from("products").insert({
    sku,
    barcode: barcodeRaw || null,
    name,
    category,
    unit,
    cost_price: costPrice,
    selling_price: sellingPrice,
    stock_quantity: stockQuantity,
    reorder_level: reorderLevel,
    is_published_online: isPublishedOnline,
    is_active: true,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/inventory");
  revalidatePath("/stock-entry");
  revalidatePath("/billing");
  revalidatePath("/");
  return { ok: true, message: `Added product "${name}" (${sku}).` };
}

export async function updateProductAction(
  _prevState: InventoryActionState,
  formData: FormData
): Promise<InventoryActionState> {
  const ctx = await requireStaffAccess();
  if (ctx.isConfigured && ctx.role !== "owner") {
    return { ok: false, message: "Only the owner can add or change products." };
  }
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured in environment." };
  }

  const id = String(formData.get("id") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const category = String(formData.get("category") ?? "General").trim() || "General";
  const unit = String(formData.get("unit") ?? "pcs").trim() || "pcs";
  const costPrice = Number(formData.get("cost_price") ?? 0);
  const sellingPrice = Number(formData.get("selling_price") ?? 0);
  const reorderLevel = Number(formData.get("reorder_level") ?? 5);
  const isPublishedOnline = formData.get("is_published_online") === "on";
  const isActive = formData.get("is_active") === "on";

  if (!id || !name) {
    return { ok: false, message: "Product ID and name are required." };
  }
  if (
    Number.isNaN(costPrice) ||
    Number.isNaN(sellingPrice) ||
    Number.isNaN(reorderLevel) ||
    costPrice < 0 ||
    sellingPrice < 0 ||
    reorderLevel < 0
  ) {
    return {
      ok: false,
      message: "Prices and reorder level must be non-negative numbers.",
    };
  }

  const { error } = await supabase
    .from("products")
    .update({
      name,
      category,
      unit,
      cost_price: costPrice,
      selling_price: sellingPrice,
      reorder_level: reorderLevel,
      is_published_online: isPublishedOnline,
      is_active: isActive,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/inventory");
  revalidatePath("/stock-entry");
  revalidatePath("/billing");
  revalidatePath("/");
  return {
    ok: true,
    message: isActive
      ? `Updated "${name}".`
      : `Archived "${name}" (marked inactive; historical records preserved).`,
  };
}