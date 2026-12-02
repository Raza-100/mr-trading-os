import React, { Suspense } from "react";
import { connection } from "next/server";
import { TrendingUp, Boxes, AlertTriangle, ReceiptText } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { ProductRow } from "@/types/database";
import { DashboardHero } from "@/components/dashboard/DashboardHero";
import { KPICard, type KPICardProps } from "@/components/dashboard/KPICard";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { AnalyticsPanel } from "@/components/dashboard/AnalyticsPanel";
import { LowStockPanel } from "@/components/dashboard/LowStockPanel";
import { RecentSalesPanel } from "@/components/dashboard/RecentSalesPanel";

function DashboardMetricsFallback() {
  const placeholderCards: KPICardProps[] = [
    {
      title: "Gross Sales",
      description: "Loading live sales total from PostgreSQL...",
      icon: TrendingUp,
    },
    {
      title: "Catalog & Stock Items",
      description: "Loading active SKUs and on-hand stock...",
      icon: Boxes,
    },
    {
      title: "Low-Stock Alerts",
      description: "Checking reorder thresholds...",
      icon: AlertTriangle,
    },
    {
      title: "Invoices Issued",
      description: "Loading invoice count...",
      icon: ReceiptText,
    },
  ];

  return (
    <section aria-label="Loading metrics" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold tracking-tight text-[#1C2120]">
          Key Metrics Overview
        </h2>
        <span className="text-xs text-[#5C6662]">Loading live metrics...</span>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {placeholderCards.map((item) => (
          <KPICard key={item.title} {...item} />
        ))}
      </div>
    </section>
  );
}

async function LiveDashboardMetrics() {
  await connection();
  const supabase = await createClient();

  let products: ProductRow[] = [];
  let grossSalesTotal = 0;
  let invoicesCount = 0;
  let hasDbConnection = false;

  if (supabase) {
    hasDbConnection = true;

    const { data: productRows, error: productsError } = await supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (!productsError && productRows) {
      products = productRows as ProductRow[];
    }

    const { data: salesRows, error: salesError } = await supabase
      .from("sales")
      .select("total_amount");

    if (!salesError && salesRows) {
      invoicesCount = salesRows.length;
      grossSalesTotal = salesRows.reduce(
        (sum, row) => sum + Number(row.total_amount ?? 0),
        0
      );
    }
  }

  const totalSkus = products.length;
  const totalStockUnits = products.reduce(
    (sum, item) => sum + Number(item.stock_quantity ?? 0),
    0
  );
  const lowStockItems = products.filter(
    (item) => Number(item.stock_quantity ?? 0) <= Number(item.reorder_level ?? 0)
  );

  const kpiItems: KPICardProps[] = [
    {
      title: "Gross Sales",
      description: "Total sales value recorded across completed POS bills.",
      icon: TrendingUp,
      value: `₹${grossSalesTotal.toFixed(2)}`,
      badgeLabel: invoicesCount > 0 ? "Live" : "Zero Sales",
    },
    {
      title: "Catalog & Stock Items",
      description: `${totalSkus} active SKU${totalSkus === 1 ? "" : "s"} in catalog`,
      icon: Boxes,
      value: `${totalStockUnits} units`,
      badgeLabel: totalSkus > 0 ? "Live" : "Empty",
    },
    {
      title: "Low-Stock Alerts",
      description: "Items at or below their configured reorder threshold.",
      icon: AlertTriangle,
      value: lowStockItems.length,
      badgeLabel: lowStockItems.length > 0 ? "Action Needed" : "Healthy",
    },
    {
      title: "Invoices Issued",
      description: "Generated bills and receipts from sales records.",
      icon: ReceiptText,
      value: invoicesCount,
      badgeLabel: invoicesCount > 0 ? "Live" : "None Yet",
    },
  ];

  return (
    <>
      <section aria-labelledby="kpi-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="kpi-heading"
            className="text-base font-semibold tracking-tight text-[#1C2120]"
          >
            Key Metrics Overview
          </h2>
          <span className="text-xs text-[#5C6662]">
            {hasDbConnection ? "Connected to Supabase PostgreSQL" : "No database connected"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpiItems.map((item) => (
            <KPICard key={item.title} {...item} />
          ))}
        </div>
      </section>

      <QuickActions />

      <section
        aria-label="Analytics and low stock overview"
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        <div className="lg:col-span-7">
          <AnalyticsPanel />
        </div>
        <div className="lg:col-span-5">
          <LowStockPanel items={lowStockItems} />
        </div>
      </section>

      <RecentSalesPanel />
    </>
  );
}

export default function DashboardPage() {
  return (
    <div className="space-y-6 lg:space-y-8">
      <DashboardHero />
      <Suspense fallback={<DashboardMetricsFallback />}>
        <LiveDashboardMetrics />
      </Suspense>
    </div>
  );
}
