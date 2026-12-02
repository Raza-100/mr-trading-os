import React from "react";
import { BarChart3, IndianRupee, Percent, ReceiptText } from "lucide-react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyStateBox } from "@/components/ui/EmptyStateBox";

export interface PaymentBreakdownRow {
  method: string;
  count: number;
  revenue: number;
}

export interface TopProductRow {
  productId: string;
  name: string;
  sku: string;
  unit: string;
  unitsSold: number;
  revenue: number;
  grossProfit: number;
}

export interface AnalyticsSnapshot {
  grossSales: number;
  totalSubtotal: number;
  totalDiscount: number;
  totalTax: number;
  invoiceCount: number;
  grossProfit: number;
  marginPercent: number;
  paymentBreakdown: PaymentBreakdownRow[];
  topProducts: TopProductRow[];
}

export function AnalyticsView({ data }: { data: AnalyticsSnapshot }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SurfaceCard className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[#5C6662]">
            <span>GROSS SALES</span>
            <IndianRupee className="h-4 w-4 text-[#0B3B2E]" />
          </div>
          <p className="font-mono text-2xl font-semibold text-[#1C2120]">
            Rs. {data.grossSales.toFixed(2)}
          </p>
          <p className="text-[11px] text-[#5C6662]">
            Across {data.invoiceCount} completed bill{data.invoiceCount === 1 ? "" : "s"}
          </p>
        </SurfaceCard>

        <SurfaceCard className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[#5C6662]">
            <span>GROSS PROFIT</span>
            <BarChart3 className="h-4 w-4 text-[#0B3B2E]" />
          </div>
          <p className="font-mono text-2xl font-semibold text-[#1C2120]">
            Rs. {data.grossProfit.toFixed(2)}
          </p>
          <p className="text-[11px] text-[#5C6662]">
            Item revenue minus unit cost
          </p>
        </SurfaceCard>

        <SurfaceCard className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[#5C6662]">
            <span>GROSS MARGIN</span>
            <Percent className="h-4 w-4 text-[#0B3B2E]" />
          </div>
          <p className="font-mono text-2xl font-semibold text-[#1C2120]">
            {data.marginPercent.toFixed(1)}%
          </p>
          <p className="text-[11px] text-[#5C6662]">
            Profit share of item revenue
          </p>
        </SurfaceCard>

        <SurfaceCard className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[#5C6662]">
            <span>DISCOUNTS & TAX</span>
            <ReceiptText className="h-4 w-4 text-[#0B3B2E]" />
          </div>
          <p className="font-mono text-lg font-semibold text-[#1C2120]">
            -Rs. {data.totalDiscount.toFixed(2)} / +Rs. {data.totalTax.toFixed(2)}
          </p>
          <p className="text-[11px] text-[#5C6662]">
            Subtotal Rs. {data.totalSubtotal.toFixed(2)}
          </p>
        </SurfaceCard>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SurfaceCard className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#F3EFE6] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[#1C2120]">
                Payment Methods
              </h2>
              <p className="text-xs text-[#5C6662]">
                Bill count and collection by payment mode
              </p>
            </div>
            <StatusBadge label="Live" tone="gold" />
          </div>

          {data.paymentBreakdown.length === 0 ? (
            <EmptyStateBox
              icon={ReceiptText}
              title="No Payment Data Yet"
              description="Complete a bill in Billing / POS to see payment method totals."
              minHeightClass="min-h-36"
            />
          ) : (
            <div className="divide-y divide-[#F3EFE6]">
              {data.paymentBreakdown.map((row) => (
                <div
                  key={row.method}
                  className="flex items-center justify-between py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold uppercase text-[#1C2120]">
                      {row.method}
                    </p>
                    <p className="text-[11px] text-[#5C6662]">
                      {row.count} invoice{row.count === 1 ? "" : "s"}
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-[#1C2120]">
                    Rs. {row.revenue.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#F3EFE6] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[#1C2120]">
                Top Selling Products
              </h2>
              <p className="text-xs text-[#5C6662]">
                Ranked by revenue from recorded sale line items
              </p>
            </div>
            <StatusBadge
              label={`${data.topProducts.length} SKU${data.topProducts.length === 1 ? "" : "s"}`}
              tone="neutral"
            />
          </div>

          {data.topProducts.length === 0 ? (
            <EmptyStateBox
              icon={BarChart3}
              title="No Sold Line Items Yet"
              description="Sold items from completed POS invoices will rank here."
              minHeightClass="min-h-36"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5DFD3] bg-[#FAF8F3] text-[11px] uppercase text-[#5C6662]">
                    <th className="px-3 py-2.5">Product</th>
                    <th className="px-3 py-2.5">SKU</th>
                    <th className="px-3 py-2.5">Qty Sold</th>
                    <th className="px-3 py-2.5">Revenue</th>
                    <th className="px-3 py-2.5 text-right">Gross Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EFE6]">
                  {data.topProducts.map((item) => (
                    <tr key={item.productId} className="hover:bg-[#FAF8F3]/70">
                      <td className="px-3 py-2.5 font-medium text-[#1C2120]">
                        {item.name}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[#5C6662]">
                        {item.sku}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[#1C2120]">
                        {item.unitsSold} {item.unit}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[#1C2120]">
                        Rs. {item.revenue.toFixed(2)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-semibold text-[#1C2120]">
                        Rs. {item.grossProfit.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}