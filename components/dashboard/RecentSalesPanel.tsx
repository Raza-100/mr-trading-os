import React from "react";
import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyStateBox } from "@/components/ui/EmptyStateBox";

interface RecentSaleRow {
  id: string;
  invoice_number: string;
  payment_method: string;
  total_amount: number | string;
  sold_at: string;
}

export async function RecentSalesPanel() {
  const supabase = await createClient();
  let recentSales: RecentSaleRow[] = [];

  if (supabase) {
    const { data } = await supabase
      .from("sales")
      .select("id, invoice_number, payment_method, total_amount, sold_at")
      .order("sold_at", { ascending: false })
      .limit(5);

    recentSales = (data ?? []) as RecentSaleRow[];
  }

  return (
    <SurfaceCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3EFE6] pb-4">
        <div>
          <h2 className="text-base font-semibold text-[#1C2120]">
            Recent Sales & Invoices
          </h2>
          <p className="text-xs text-[#5C6662]">
            Latest completed POS bills recorded in Supabase PostgreSQL
          </p>
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge
            label={recentSales.length > 0 ? "Live" : "Zero Sales"}
            tone={recentSales.length > 0 ? "gold" : "neutral"}
          />
          <Link
            href="/orders"
            className="rounded-xl border border-[#E5DFD3] px-3 py-1.5 text-xs font-semibold text-[#1C2120] hover:bg-[#FAF8F3]"
          >
            All Orders
          </Link>
        </div>
      </div>

      {recentSales.length === 0 ? (
        <EmptyStateBox
          icon={ReceiptText}
          title="No Invoices Issued Yet"
          description="Once bills are completed in Billing / POS, your recent invoices will appear here."
          minHeightClass="min-h-40"
        />
      ) : (
        <div className="divide-y divide-[#F3EFE6]">
          {recentSales.map((sale) => (
            <div
              key={sale.id}
              className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
            >
              <div>
                <p className="font-mono font-semibold text-[#1C2120]">
                  {sale.invoice_number}
                </p>
                <p className="text-[11px] text-[#5C6662]">
                  {new Date(sale.sold_at).toLocaleString("en-IN")}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge
                  label={String(sale.payment_method ?? "cash").toUpperCase()}
                  tone="neutral"
                />
                <span className="font-mono text-sm font-semibold text-[#1C2120]">
                  Rs. {Number(sale.total_amount ?? 0).toFixed(2)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </SurfaceCard>
  );
}