import React, { Suspense } from "react";
import Link from "next/link";
import {
  TrendingUp,
  Boxes,
  AlertTriangle,
  ReceiptText,
  PackageCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";
import { requireAuthenticatedUser } from "@/lib/guards";
import type { ProductRow } from "@/types/database";
import { DashboardHero } from "@/components/dashboard/DashboardHero";
import { KPICard, type KPICardProps } from "@/components/dashboard/KPICard";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { AnalyticsPanel } from "@/components/dashboard/AnalyticsPanel";
import { LowStockPanel } from "@/components/dashboard/LowStockPanel";
import { RecentSalesPanel } from "@/components/dashboard/RecentSalesPanel";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface CatalogItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  unit: string;
  selling_price: number;
  stock_quantity: number;
}

interface CustomerBillSummary {
  id: string;
  invoice_number: string;
  payment_method: string;
  total_amount: number;
  sold_at: string;
}

async function CustomerWorkspaceView({
  userName,
}: {
  userName: string;
}) {
  const supabase = await createClient();
  let catalog: CatalogItem[] = [];
  let bills: CustomerBillSummary[] = [];

  if (supabase) {
    const { data: catalogRows } = await supabase.rpc("get_public_catalog");

    if (catalogRows) {
      catalog = catalogRows as CatalogItem[];
    }

    // Links by the OTP-verified phone only; returns null for unverified accounts.
    const { data: customerId } = await supabase.rpc("link_my_customer");

    if (customerId) {
      const { data: salesRows } = await supabase
        .from("sales")
        .select("id, invoice_number, payment_method, total_amount, sold_at")
        .eq("customer_id", customerId)
        .order("sold_at", { ascending: false })
        .limit(20);

      if (salesRows) {
        bills = salesRows as CustomerBillSummary[];
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#0B3B2E] p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-amber-400/20 px-3 py-1 text-[11px] font-semibold tracking-wide text-amber-300 uppercase">
              Customer Portal
            </span>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">
              Welcome, {userName}
            </h1>
            <p className="mt-1 text-sm text-emerald-100/85">
              Browse available items from MR Trading Co. and view all your bills.
            </p>
          </div>
          <Link
            href="/orders"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-semibold text-[#1C2120] hover:bg-amber-300"
          >
            <PackageCheck className="h-4 w-4" />
            <span>View All My Bills</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SurfaceCard className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#F3EFE6] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[#1C2120]">
                Available Store Items
              </h2>
              <p className="text-xs text-[#5C6662]">
                Published items currently available for pickup or delivery
              </p>
            </div>
            <StatusBadge label={`${catalog.length} items`} tone="gold" />
          </div>

          {catalog.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#5C6662]">
              No published items are available right now.
            </p>
          ) : (
            <div className="divide-y divide-[#F3EFE6] rounded-xl border border-[#E5DFD3]">
              {catalog.map((item) => {
                const inStock = Number(item.stock_quantity ?? 0) > 0;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#1C2120]">{item.name}</p>
                      <p className="text-[11px] text-[#5C6662]">
                        {item.category} · {item.unit}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-sm font-semibold text-[#1C2120]">
                        ₹{Number(item.selling_price ?? 0).toFixed(2)}
                      </p>
                      <span
                        className={`text-[11px] font-medium ${
                          inStock ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {inStock ? "In Stock" : "Out of Stock"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#F3EFE6] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[#1C2120]">
                My Bills
              </h2>
              <p className="text-xs text-[#5C6662]">
                All invoices generated for your customer account
              </p>
            </div>
            <ReceiptText className="h-4 w-4 text-[#0B3B2E]" />
          </div>

          {bills.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#5C6662]">
              No bills linked to your account yet.
            </p>
          ) : (
            <div className="divide-y divide-[#F3EFE6] rounded-xl border border-[#E5DFD3]">
              {bills.map((bill) => (
                <Link
                  key={bill.id}
                  href="/orders"
                  className="flex items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-[#FAF8F3]"
                >
                  <div>
                    <p className="font-mono font-semibold text-[#1C2120]">
                      {bill.invoice_number}
                    </p>
                    <p className="text-[11px] text-[#5C6662] uppercase">
                      {bill.payment_method}
                    </p>
                  </div>
                  <p className="font-mono font-semibold text-[#1C2120]">
                    ₹{Number(bill.total_amount ?? 0).toFixed(2)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}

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

async function RoleAwareHomeContent() {
  await connection();
  const ctx = await requireAuthenticatedUser();

  if (ctx.isConfigured && ctx.role === "customer") {
    const displayName =
      ctx.profile?.full_name?.trim() || ctx.email?.split("@")[0] || "Customer";
    return <CustomerWorkspaceView userName={displayName} />;
  }

  return (
    <div className="space-y-6 lg:space-y-8">
      <DashboardHero />
      <Suspense fallback={<DashboardMetricsFallback />}>
        <LiveDashboardMetrics />
      </Suspense>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-36 rounded-2xl bg-[#0B3B2E]/15" />
          <DashboardMetricsFallback />
        </div>
      }
    >
      <RoleAwareHomeContent />
    </Suspense>
  );
}