"use server";

import { revalidatePath } from "next/cache";
import { requireStaffAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";

export interface CustomerActionState {
  ok: boolean;
  message: string;
}

export async function createCustomerAction(
  _prevState: CustomerActionState,
  formData: FormData
): Promise<CustomerActionState> {
  await requireStaffAccess();
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured in environment." };
  }

  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const deliveryAddress = String(formData.get("delivery_address") ?? "").trim();

  if (!fullName || !phone) {
    return { ok: false, message: "Customer full name and phone are required." };
  }

  const nowIso = new Date().toISOString();
  const { error } = await supabase.from("customers").insert({
    full_name: fullName,
    phone,
    email: email || null,
    delivery_address: deliveryAddress || null,
    created_at: nowIso,
    updated_at: nowIso,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/customers");
  revalidatePath("/billing");
  revalidatePath("/orders");
  return { ok: true, message: `Added customer ${fullName}.` };
}

export async function updateCustomerAction(
  _prevState: CustomerActionState,
  formData: FormData
): Promise<CustomerActionState> {
  const ctx = await requireStaffAccess();
  if (ctx.isConfigured && ctx.role !== "owner") {
    return { ok: false, message: "Only the owner can edit customers." };
  }
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured in environment." };
  }

  const id = String(formData.get("id") ?? "").trim();
  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const deliveryAddress = String(formData.get("delivery_address") ?? "").trim();

  if (!id || !fullName || !phone) {
    return { ok: false, message: "Customer ID, full name, and phone are required." };
  }

  const { error } = await supabase
    .from("customers")
    .update({
      full_name: fullName,
      phone,
      email: email || null,
      delivery_address: deliveryAddress || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/customers");
  revalidatePath("/billing");
  revalidatePath("/orders");
  return { ok: true, message: `Updated customer ${fullName}.` };
}