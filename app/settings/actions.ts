"use server";

import { revalidatePath } from "next/cache";
import { requireStaffAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";

export interface SettingsActionState {
  ok: boolean;
  message: string;
}

export async function saveStoreSettingsAction(
  _prevState: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const ctx = await requireStaffAccess();
  if (ctx.isConfigured && ctx.role !== "owner") {
    return { ok: false, message: "Only the owner can change store settings." };
  }
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured in environment." };
  }

  const storeName = String(formData.get("store_name") ?? "").trim();
  const tagline = String(formData.get("tagline") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const receiptFooter = String(formData.get("receipt_footer") ?? "").trim();
  const thresholdInput = Number(formData.get("default_low_stock_threshold") ?? 5);
  const whatsappEnabled = formData.get("whatsapp_invoices_enabled") === "true";

  if (!storeName) {
    return { ok: false, message: "Store name is required." };
  }
  if (!tagline) {
    return { ok: false, message: "Store tagline is required." };
  }
  if (Number.isNaN(thresholdInput) || thresholdInput < 0) {
    return {
      ok: false,
      message: "Default low stock threshold must be a non-negative number.",
    };
  }

  const nowIso = new Date().toISOString();
  const { error } = await supabase.from("store_settings").upsert(
    {
      id: 1,
      store_name: storeName,
      tagline,
      phone: phone || null,
      address: address || null,
      receipt_footer: receiptFooter || null,
      default_low_stock_threshold: thresholdInput,
      whatsapp_invoices_enabled: whatsappEnabled,
      updated_at: nowIso,
    },
    { onConflict: "id" }
  );

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/settings");
  revalidatePath("/");
  revalidatePath("/billing");
  revalidatePath("/inventory");

  return { ok: true, message: "Saved store settings to PostgreSQL." };
}