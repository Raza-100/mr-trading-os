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

function buildInvoiceNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `INV-${y}${m}${d}-${rand}`;
}

export async function completeSaleAction(
  _prevState: CheckoutActionState,
  formData: FormData
): Promise<CheckoutActionState> {
  const ctx = await requireStaffAccess();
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

  let verifiedCustomerId: string | null = null;
  let verifiedCustomerFullName: string | null = null;
  if (customerIdRaw) {
    const { data: customerRow, error: customerError } = await supabase
      .from("customers")
      .select("id, full_name")
      .eq("id", customerIdRaw)
      .maybeSingle();

    if (customerError || !customerRow) {
      return { ok: false, message: "Selected customer could not be found." };
    }
    verifiedCustomerId = customerRow.id;
    verifiedCustomerFullName = customerRow.full_name ? String(customerRow.full_name).trim() : null;
  }

  const finalCustomerName =
    typedCustomerNameRaw.length > 0
      ? typedCustomerNameRaw.slice(0, 120)
      : verifiedCustomerFullName;

  const allowedMethods = new Set(["cash", "upi", "card"]);
  const paymentMethod = allowedMethods.has(paymentMethodRaw) ? paymentMethodRaw : "cash";

  const productIds = Array.from(new Set(cartItems.map((c) => c.productId)));
  const { data: products, error: prodError } = await supabase
    .from("products")
    .select("id, name, sku, stock_quantity, cost_price, selling_price")
    .in("id", productIds);

  if (prodError || !products) {
    return { ok: false, message: prodError?.message ?? "Failed to verify products." };
  }

  const productMap = new Map(products.map((p) => [p.id, p]));

  let subtotal = 0;
  const normalizedLines: {
    productId: string;
    name: string;
    sku: string;
    quantity: number;
    currentStock: number;
    nextStock: number;
    unitCost: number;
    unitPrice: number;
    lineTotal: number;
  }[] = [];

  for (const item of cartItems) {
    const prod = productMap.get(item.productId);
    if (!prod) {
      return { ok: false, message: "One of the cart items no longer exists." };
    }
    const currentStock = Number(prod.stock_quantity ?? 0);
    if (item.quantity > currentStock) {
      return {
        ok: false,
        message: `Insufficient stock for ${prod.name} (${prod.sku}). Available: ${currentStock}, requested: ${item.quantity}.`,
      };
    }

    const unitPrice = Number(prod.selling_price ?? 0);
    const unitCost = Number(prod.cost_price ?? 0);
    const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
    subtotal += lineTotal;

    normalizedLines.push({
      productId: prod.id,
      name: prod.name,
      sku: prod.sku,
      quantity: item.quantity,
      currentStock,
      nextStock: Number((currentStock - item.quantity).toFixed(3)),
      unitCost,
      unitPrice,
      lineTotal,
    });
  }

  subtotal = Number(subtotal.toFixed(2));
  const discountAmount = Number(Math.min(discountInput, subtotal).toFixed(2));
  const taxAmount = Number(taxInput.toFixed(2));
  const totalAmount = Number(Math.max(0, subtotal - discountAmount + taxAmount).toFixed(2));
  const invoiceNumber = buildInvoiceNumber();
  const nowIso = new Date().toISOString();

  const { data: createdSale, error: saleError } = await supabase
    .from("sales")
    .insert({
      invoice_number: invoiceNumber,
      customer_id: verifiedCustomerId,
      customer_name: finalCustomerName,
      payment_method: paymentMethod,
      subtotal,
      discount_amount: discountAmount,
      tax_amount: taxAmount,
      total_amount: totalAmount,
      sold_by: ctx.userId ?? null,
      sold_at: nowIso,
      created_at: nowIso,
    })
    .select("id, invoice_number")
    .single();

  if (saleError || !createdSale) {
    return {
      ok: false,
      message: saleError?.message ?? "Failed to create invoice in sales table.",
    };
  }

  const saleItemsPayload = normalizedLines.map((line) => ({
    sale_id: createdSale.id,
    product_id: line.productId,
    quantity: line.quantity,
    unit_cost: line.unitCost,
    unit_price: line.unitPrice,
    line_total: line.lineTotal,
  }));

  const { error: itemsError } = await supabase
    .from("sale_items")
    .insert(saleItemsPayload);

  if (itemsError) {
    return {
      ok: false,
      message: `Invoice ${invoiceNumber} created, but sale items failed: ${itemsError.message}`,
    };
  }

  for (const line of normalizedLines) {
    await supabase
      .from("products")
      .update({
        stock_quantity: line.nextStock,
        updated_at: nowIso,
      })
      .eq("id", line.productId);

    await supabase.from("stock_movements").insert({
      product_id: line.productId,
      movement_type: "sale",
      quantity: -Math.abs(line.quantity),
      unit_cost: line.unitCost,
      reference_note: `POS Bill ${invoiceNumber}`,
      created_by: ctx.userId ?? null,
    });
  }

  revalidatePath("/billing");
  revalidatePath("/inventory");
  revalidatePath("/stock-entry");
  revalidatePath("/orders");
  revalidatePath("/analytics");
  revalidatePath("/");

  return {
    ok: true,
    message: `Invoice ${invoiceNumber} completed for Rs. ${totalAmount.toFixed(2)} (${paymentMethod.toUpperCase()})${finalCustomerName ? ` - ${finalCustomerName}` : ""}.`,
    invoiceNumber,
  };
}