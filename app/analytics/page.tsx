import { connection } from "next/server";
import { requireStaffAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";
import { AnalyticsView, type AnalyticsSnapshot } from "./AnalyticsView";

interface SaleSummaryRow {
  payment_method: string;
  subtotal: number | string;
  discount_amount: number | string;
  tax_amount: number | string;
  total_amount: number | string;
}

interface SaleItemSummaryRow {
  product_id: string;
  quantity: number | string;
  unit_cost: number | string;
  line_total: number | string;
}

interface ProductMetaRow {
  id: string;
  name: string;
  sku: string;
  unit: string;
}

export default async function AnalyticsPage() {
  await connection();
  await requireStaffAccess();
  const supabase = await createClient();

  const snapshot: AnalyticsSnapshot = {
    grossSales: 0,
    totalSubtotal: 0,
    totalDiscount: 0,
    totalTax: 0,
    invoiceCount: 0,
    grossProfit: 0,
    marginPercent: 0,
    paymentBreakdown: [],
    topProducts: [],
  };

  if (supabase) {
    const { data: salesData } = await supabase
      .from("sales")
      .select("payment_method, subtotal, discount_amount, tax_amount, total_amount");

    const salesRows = (salesData ?? []) as SaleSummaryRow[];
    snapshot.invoiceCount = salesRows.length;

    const paymentMap = new Map<string, { method: string; count: number; revenue: number }>();

    for (const s of salesRows) {
      const total = Number(s.total_amount ?? 0);
      const sub = Number(s.subtotal ?? 0);
      const disc = Number(s.discount_amount ?? 0);
      const tax = Number(s.tax_amount ?? 0);
      const method = String(s.payment_method ?? "cash").toLowerCase();

      snapshot.grossSales += total;
      snapshot.totalSubtotal += sub;
      snapshot.totalDiscount += disc;
      snapshot.totalTax += tax;

      const current = paymentMap.get(method) ?? {
        method,
        count: 0,
        revenue: 0,
      };
      current.count += 1;
      current.revenue += total;
      paymentMap.set(method, current);
    }

    snapshot.paymentBreakdown = Array.from(paymentMap.values()).sort(
      (a, b) => b.revenue - a.revenue
    );

    const { data: itemData } = await supabase
      .from("sale_items")
      .select("product_id, quantity, unit_cost, line_total");

    const itemRows = (itemData ?? []) as SaleItemSummaryRow[];
    const productIds = Array.from(
      new Set(itemRows.map((i) => i.product_id).filter(Boolean))
    );

    const productMap = new Map<string, ProductMetaRow>();
    if (productIds.length > 0) {
      const { data: prodData } = await supabase
        .from("products")
        .select("id, name, sku, unit")
        .in("id", productIds);

      for (const p of (prodData ?? []) as ProductMetaRow[]) {
        productMap.set(p.id, p);
      }
    }

    let totalItemRevenue = 0;
    let totalItemCost = 0;
    const productAgg = new Map<
      string,
      {
        productId: string;
        name: string;
        sku: string;
        unit: string;
        unitsSold: number;
        revenue: number;
        grossProfit: number;
      }
    >();

    for (const item of itemRows) {
      const qty = Number(item.quantity ?? 0);
      const cost = Number(item.unit_cost ?? 0) * qty;
      const rev = Number(item.line_total ?? 0);
      const profit = rev - cost;

      totalItemRevenue += rev;
      totalItemCost += cost;

      const meta = productMap.get(item.product_id);
      const existing = productAgg.get(item.product_id) ?? {
        productId: item.product_id,
        name: meta?.name ?? "Item",
        sku: meta?.sku ?? "-",
        unit: meta?.unit ?? "unit",
        unitsSold: 0,
        revenue: 0,
        grossProfit: 0,
      };

      existing.unitsSold += qty;
      existing.revenue += rev;
      existing.grossProfit += profit;
      productAgg.set(item.product_id, existing);
    }

    snapshot.grossProfit = totalItemRevenue - totalItemCost;
    snapshot.marginPercent =
      totalItemRevenue > 0 ? (snapshot.grossProfit / totalItemRevenue) * 100 : 0;
    snapshot.topProducts = Array.from(productAgg.values()).sort(
      (a, b) => b.revenue - a.revenue
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1C2120]">
          Analytics
        </h1>
        <p className="text-sm text-[#5C6662]">
          Live sales, gross profit margin, payment mode breakdown, and top-selling SKUs from PostgreSQL.
        </p>
      </div>

      <AnalyticsView data={snapshot} />
    </div>
  );
}