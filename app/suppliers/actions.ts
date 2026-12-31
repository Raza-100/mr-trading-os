"use server";

import { revalidatePath } from "next/cache";
import { requireStaffAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";

export interface SupplierActionState {
  ok: boolean;
  message: string;
}

export async function createSupplierAction(
  _prevState: SupplierActionState,
  formData: FormData
): Promise<SupplierActionState> {
  const ctx = await requireStaffAccess();
  if (ctx.isConfigured && ctx.role !== "owner") {
    return { ok: false, message: "Only the owner can manage suppliers." };
  }
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured in environment." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const contactPerson = String(formData.get("contact_person") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  if (!name) {
    return { ok: false, message: "Supplier name is required." };
  }

  const { error } = await supabase.from("suppliers").insert({
    name,
    contact_person: contactPerson || null,
    phone: phone || null,
    email: email || null,
    address: address || null,
    notes: notes || null,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/suppliers");
  revalidatePath("/stock-entry");
  return { ok: true, message: `Added supplier ${name}.` };
}