"use server";

import { revalidatePath } from "next/cache";
import { requireStaffAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";

export interface CartItemInput {
  productId: string;
  quantity: number;
}

export interface CheckoutActionState {
  ok: boolean;
  message: string;
  invoiceNumber?: string;
}

export async function completeSaleAction(
  _prevState: CheckoutActionState,
  formData: FormData
): Promise<CheckoutActionState> {
  await requireStaffAccess();
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured in environment." };
  }

  const rawCartJson = String(formData.get("cart_json") ?? "[]");
  const customerIdRaw = String(formData.get("customer_id") ?? "").trim();
  const typedCustomerNameRaw = String(formData.get("customer_name") ?? "").trim();
  const paymentMethodRaw = String(formData.get("payment_method") ?? "cash")
    .trim()
    .toLowerCase();
  const discountInput = Number(formData.get("discount_amount") ?? 0);
  const taxInput = Number(formData.get("tax_amount") ?? 0);

  let cartItems: CartItemInput[] = [];
  try {
    const parsed = JSON.parse(rawCartJson);
    if (Array.isArray(parsed)) {
      cartItems = parsed
        .map((item) => ({
          productId: String(item?.productId ?? "").trim(),
          quantity: Number(item?.quantity ?? 0),
        }))
        .filter((item) => item.productId && !Number.isNaN(item.quantity) && item.quantity > 0);
    }
  } catch {
    return { ok: false, message: "Invalid cart payload." };
  }

  if (cartItems.length === 0) {
    return { ok: false, message: "Add at least one item to the bill before checkout." };
  }
  if (
    Number.isNaN(discountInput) ||
    Number.isNaN(taxInput) ||
    discountInput < 0 ||
    taxInput < 0
  ) {
    return { ok: false, message: "Discount and tax must be non-negative numbers." };
  }

  const allowedMethods = new Set(["cash", "upi", "card"]);
  const paymentMethod = allowedMethods.has(paymentMethodRaw) ? paymentMethodRaw : "cash";

  // Prices, stock checks and inserts happen in one database transaction.
  const { data, error } = await supabase.rpc("record_pos_sale", {
    p_items: cartItems,
    p_customer_id: customerIdRaw || null,
    p_customer_name: typedCustomerNameRaw || null,
    p_payment_method: paymentMethod,
    p_discount: discountInput,
    p_tax: taxInput,
  });

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Failed to complete the sale." };
  }

  const sale = data as { invoice_number: string; total_amount: number };

  revalidatePath("/billing");
  revalidatePath("/inventory");
  revalidatePath("/stock-entry");
  revalidatePath("/orders");
  revalidatePath("/analytics");
  revalidatePath("/");

  return {
    ok: true,
    message: `Invoice ${sale.invoice_number} completed for Rs. ${Number(sale.total_amount).toFixed(2)} (${paymentMethod.toUpperCase()}).`,
    invoiceNumber: sale.invoice_number,
  };
}