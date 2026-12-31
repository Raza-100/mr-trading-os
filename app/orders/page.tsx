import { connection } from "next/server";
import { requireAuthenticatedUser } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";
import {
  OrdersClient,
  type OrdersStoreConfig,
  type SaleOrderView,
} from "./OrdersClient";

interface RawSaleRow {
  id: string;
  invoice_number: string;
  customer_id: string | null;
  customer_name?: string | null;
  payment_method: string;
  subtotal: number | string;
  discount_amount: number | string;
  tax_amount: number | string;
  total_amount: number | string;
  sold_at: string;
}

interface RawCustomerLookup {
  id: string;
  full_name: string;
  phone: string;
}

interface RawSaleItemRow {
  id: string;
  sale_id: string;
  product_id: string;
  quantity: number | string;
  unit_price: number | string;
  line_total: number | string;
}

interface RawProductLookup {
  id: string;
  name: string;
  sku: string;
  unit: string;
}

const DEFAULT_STORE_CONFIG: OrdersStoreConfig = {
  storeName: "MR Trading Co.",
  phone: null,
  receiptFooter: null,
  whatsappInvoicesEnabled: false,
};

export default async function OrdersPage() {
  await connection();
  const ctx = await requireAuthenticatedUser();
  const supabase = await createClient();

  let orders: SaleOrderView[] = [];
  let storeConfig: OrdersStoreConfig = DEFAULT_STORE_CONFIG;
  const isCustomer = ctx.role === "customer";

  if (supabase) {
    const settingsPromise = supabase
      .from("store_settings")
      .select("store_name, phone, receipt_footer, whatsapp_invoices_enabled")
      .eq("id", 1)
      .maybeSingle();

    let customerIdForUser: string | null = null;
    if (isCustomer && ctx.userId) {
      const { data: custRow } = await supabase
        .from("customers")
        .select("id")
        .eq("user_id", ctx.userId)
        .maybeSingle<{ id: string }>();
      customerIdForUser = custRow?.id ?? null;
    }

    const salesQuery = supabase
      .from("sales")
      .select(
        "id, invoice_number, customer_id, customer_name, payment_method, subtotal, discount_amount, tax_amount, total_amount, sold_at"
      )
      .order("sold_at", { ascending: false })
      .limit(100);

    const [settingsRes, salesRes] = await Promise.all([
      settingsPromise,
      isCustomer
        ? customerIdForUser
          ? salesQuery.eq("customer_id", customerIdForUser)
          : Promise.resolve({ data: [], error: null })
        : salesQuery,
    ]);

    if (!settingsRes.error && settingsRes.data) {
      storeConfig = {
        storeName: String(settingsRes.data.store_name ?? DEFAULT_STORE_CONFIG.storeName),
        phone: settingsRes.data.phone ? String(settingsRes.data.phone) : null,
        receiptFooter: settingsRes.data.receipt_footer
          ? String(settingsRes.data.receipt_footer)
          : null,
        whatsappInvoicesEnabled: Boolean(settingsRes.data.whatsapp_invoices_enabled),
      };
    }

    const typedSales = (salesRes.data ?? []) as RawSaleRow[];

    if (typedSales.length > 0) {
      const customerIds = Array.from(
        new Set(
          typedSales
            .map((s) => s.customer_id)
            .filter((id): id is string => Boolean(id))
        )
      );

      const customerMap = new Map<string, RawCustomerLookup>();
      if (customerIds.length > 0) {
        const { data: customerRows } = await supabase
          .from("customers")
          .select("id, full_name, phone")
          .in("id", customerIds);

        for (const c of (customerRows ?? []) as RawCustomerLookup[]) {
          customerMap.set(c.id, c);
        }
      }

      const saleIds = typedSales.map((s) => s.id);
      // Customers cannot read sale_items or products directly (cost columns).
      let typedItems: RawSaleItemRow[] = [];
      const productMap = new Map<string, RawProductLookup>();

      if (isCustomer) {
        const { data: rows } = await supabase.rpc("get_my_bill_items", {
          p_sale_ids: saleIds,
        });
        const billRows = (rows ?? []) as (RawSaleItemRow & {
          product_name: string;
          sku: string;
          unit: string;
        })[];
        typedItems = billRows;
        for (const r of billRows) {
          productMap.set(r.product_id, {
            id: r.product_id,
            name: r.product_name,
            sku: r.sku,
            unit: r.unit,
          });
        }
      } else {
        const { data: itemRows } = await supabase
          .from("sale_items")
          .select("id, sale_id, product_id, quantity, unit_price, line_total")
          .in("sale_id", saleIds);

        typedItems = (itemRows ?? []) as RawSaleItemRow[];
        const productIds = Array.from(
          new Set(typedItems.map((i) => i.product_id).filter(Boolean))
        );

        if (productIds.length > 0) {
          const { data: productRows } = await supabase
            .from("products")
            .select("id, name, sku, unit")
            .in("id", productIds);

          for (const p of (productRows ?? []) as RawProductLookup[]) {
            productMap.set(p.id, p);
          }
        }
      }

      const itemsBySale = new Map<string, SaleOrderView["items"]>();
      for (const item of typedItems) {
        const prod = productMap.get(item.product_id);
        const list = itemsBySale.get(item.sale_id) ?? [];
        list.push({
          id: item.id,
          productId: item.product_id,
          productName: prod?.name ?? "Item",
          sku: prod?.sku ?? "-",
          unit: prod?.unit ?? "unit",
          quantity: Number(item.quantity ?? 0),
          unitPrice: Number(item.unit_price ?? 0),
          lineTotal: Number(item.line_total ?? 0),
        });
        itemsBySale.set(item.sale_id, list);
      }

      orders = typedSales.map((s) => {
        const cust = s.customer_id ? customerMap.get(s.customer_id) : undefined;
        const resolvedName =
          (s.customer_name && String(s.customer_name).trim()) ||
          cust?.full_name ||
          null;
        return {
          id: s.id,
          invoiceNumber: s.invoice_number,
          customerName: resolvedName,
          customerPhone: cust?.phone ?? null,
          paymentMethod: String(s.payment_method ?? "cash"),
          subtotal: Number(s.subtotal ?? 0),
          discountAmount: Number(s.discount_amount ?? 0),
          taxAmount: Number(s.tax_amount ?? 0),
          totalAmount: Number(s.total_amount ?? 0),
          soldAt: s.sold_at,
          items: itemsBySale.get(s.id) ?? [],
        };
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1C2120]">
          {isCustomer ? "My Bills" : "Orders & Invoices"}
        </h1>
        <p className="text-sm text-[#5C6662]">
          {isCustomer
            ? "All bills and itemized receipts recorded under your customer account."
            : "Completed counter bills, customer links, payment modes, and line-item breakdowns from PostgreSQL."}
        </p>
      </div>

      <OrdersClient orders={orders} storeConfig={storeConfig} />
    </div>
  );
}