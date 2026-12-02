"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  ReceiptText,
  ChevronDown,
  ChevronUp,
  Share2,
  Printer,
} from "lucide-react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyStateBox } from "@/components/ui/EmptyStateBox";

export interface SaleLineItemView {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface SaleOrderView {
  id: string;
  invoiceNumber: string;
  customerName: string | null;
  customerPhone: string | null;
  paymentMethod: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  soldAt: string;
  items: SaleLineItemView[];
}

export interface OrdersStoreConfig {
  storeName: string;
  phone: string | null;
  receiptFooter: string | null;
  whatsappInvoicesEnabled: boolean;
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function normalizeWhatsAppPhone(rawPhone: string | null): string {
  if (!rawPhone) return "";
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function buildWhatsAppInvoiceUrl(
  order: SaleOrderView,
  storeConfig: OrdersStoreConfig
): string {
  const lines: string[] = [
    `*${storeConfig.storeName}*`,
    `Invoice: *${order.invoiceNumber}*`,
    `Date: ${formatDateTime(order.soldAt)}`,
    `Customer: ${order.customerName ?? "Walk-in Customer"}`,
    `Payment: ${order.paymentMethod.toUpperCase()}`,
  ];

  if (storeConfig.phone) {
    lines.push(`Store Phone: ${storeConfig.phone}`);
  }

  if (order.items.length > 0) {
    lines.push("", "*Items:*");
    for (const item of order.items) {
      lines.push(
        `- ${item.productName} (${item.quantity} ${item.unit} x Rs. ${item.unitPrice.toFixed(2)}) = Rs. ${item.lineTotal.toFixed(2)}`
      );
    }
  }

  lines.push(
    "",
    `Subtotal: Rs. ${order.subtotal.toFixed(2)}`,
    `Discount: -Rs. ${order.discountAmount.toFixed(2)}`,
    `Tax: +Rs. ${order.taxAmount.toFixed(2)}`,
    `*Grand Total: Rs. ${order.totalAmount.toFixed(2)}*`
  );

  if (storeConfig.receiptFooter) {
    lines.push("", storeConfig.receiptFooter);
  }

  const phoneDigits = normalizeWhatsAppPhone(order.customerPhone);
  const encodedText = encodeURIComponent(lines.join("\n"));
  return phoneDigits
    ? `https://wa.me/${phoneDigits}?text=${encodedText}`
    : `https://wa.me/?text=${encodedText}`;
}

export function OrdersClient({
  orders,
  storeConfig,
}: {
  orders: SaleOrderView[];
  storeConfig: OrdersStoreConfig;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(
    orders[0]?.id ?? null
  );
  const [printingOrderId, setPrintingOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (!printingOrderId) return;

    const handleAfterPrint = () => {
      setPrintingOrderId(null);
    };

    window.addEventListener("afterprint", handleAfterPrint);
    const timer = window.setTimeout(() => {
      window.print();
    }, 60);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", handleAfterPrint);
    };
  }, [printingOrderId]);

  const printingOrder = useMemo(
    () => orders.find((o) => o.id === printingOrderId) ?? null,
    [orders, printingOrderId]
  );

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (
        methodFilter !== "ALL" &&
        order.paymentMethod.toLowerCase() !== methodFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      const invoiceMatch = order.invoiceNumber.toLowerCase().includes(q);
      const customerMatch =
        (order.customerName ?? "").toLowerCase().includes(q) ||
        (order.customerPhone ?? "").toLowerCase().includes(q);
      const itemMatch = order.items.some(
        (line) =>
          line.productName.toLowerCase().includes(q) ||
          line.sku.toLowerCase().includes(q)
      );
      return invoiceMatch || customerMatch || itemMatch;
    });
  }, [orders, searchQuery, methodFilter]);

  const filteredRevenue = useMemo(
    () => filteredOrders.reduce((sum, o) => sum + o.totalAmount, 0),
    [filteredOrders]
  );

  return (
    <>
      <div className="no-print space-y-6">
        <SurfaceCard>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex items-center gap-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2 text-xs text-[#1C2120]">
                <Search className="h-4 w-4 shrink-0 text-[#5C6662]" aria-hidden="true" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search invoice #, customer, item, or SKU..."
                  className="w-full bg-transparent text-xs text-[#1C2120] placeholder:text-[#5C6662] focus:outline-none"
                />
              </label>

              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                aria-label="Filter by payment method"
                className="rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2 text-xs text-[#1C2120] focus:outline-none"
              >
                <option value="ALL">All Payment Methods</option>
                <option value="cash">CASH</option>
                <option value="upi">UPI</option>
                <option value="card">CARD</option>
                <option value="other">OTHER</option>
              </select>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="text-[#5C6662]">
                Showing <strong className="font-mono text-[#1C2120]">{filteredOrders.length}</strong>{" "}
                bills
              </span>
              <StatusBadge
                label={`Rs. ${filteredRevenue.toFixed(2)}`}
                tone="gold"
              />
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="mt-4">
              <EmptyStateBox
                icon={ReceiptText}
                title={
                  orders.length === 0
                    ? "No Invoices Recorded Yet"
                    : "No Matching Invoices Found"
                }
                description={
                  orders.length === 0
                    ? "Completed counter bills from Billing / POS will appear here automatically."
                    : "Try clearing or adjusting your invoice search or payment method filter."
                }
                minHeightClass="min-h-44"
              />
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {filteredOrders.map((order) => {
                const isOpen = expandedId === order.id;
                const customerLabel = order.customerName
                  ? order.customerPhone
                    ? `${order.customerName} (${order.customerPhone})`
                    : order.customerName
                  : "Walk-in Customer";

                return (
                  <div
                    key={order.id}
                    className="rounded-xl border border-[#E5DFD3] bg-[#FAF8F3]/60"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId((prev) => (prev === order.id ? null : order.id))
                      }
                      className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#FAF8F3]"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#1C2120]">
                            {order.invoiceNumber}
                          </span>
                          <StatusBadge
                            label={order.paymentMethod.toUpperCase()}
                            tone="neutral"
                          />
                          <span className="text-xs font-medium text-[#1C2120]">
                            · {customerLabel}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5C6662]">
                          {formatDateTime(order.soldAt)} · {order.items.length}{" "}
                          line item{order.items.length === 1 ? "" : "s"}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm font-semibold text-[#1C2120]">
                          Rs. {order.totalAmount.toFixed(2)}
                        </span>
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4 text-[#5C6662]" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-[#5C6662]" />
                        )}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="border-t border-[#E5DFD3] bg-white px-4 py-3 text-xs">
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FAF8F3] px-3 py-2 text-[11px] text-[#5C6662]">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span>
                              <strong className="font-semibold text-[#1C2120]">Customer:</strong>{" "}
                              {customerLabel}
                            </span>
                            <span>
                              <strong className="font-semibold text-[#1C2120]">Store:</strong>{" "}
                              {storeConfig.storeName}
                              {storeConfig.phone ? ` (${storeConfig.phone})` : ""}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                            <span>
                              <strong className="font-semibold text-[#1C2120]">Payment:</strong>{" "}
                              {order.paymentMethod.toUpperCase()}
                            </span>
                            <button
                              type="button"
                              onClick={() => setPrintingOrderId(order.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1C2120] hover:bg-[#F3EFE6]"
                            >
                              <Printer className="h-3 w-3" aria-hidden="true" />
                              <span>Print Receipt</span>
                            </button>
                            {storeConfig.whatsappInvoicesEnabled && (
                              <a
                                href={buildWhatsAppInvoiceUrl(order, storeConfig)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-[#0B3B2E] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#092F24]"
                              >
                                <Share2 className="h-3 w-3" aria-hidden="true" />
                                <span>Share on WhatsApp</span>
                              </a>
                            )}
                          </div>
                        </div>

                        {order.items.length > 0 ? (
                          <div className="overflow-x-auto">
                            <table className="w-full min-w-[520px] border-collapse text-left">
                              <thead>
                                <tr className="border-b border-[#F3EFE6] text-[11px] uppercase text-[#5C6662]">
                                  <th className="py-1.5 pr-3">Item</th>
                                  <th className="px-3 py-1.5">SKU</th>
                                  <th className="px-3 py-1.5">Qty</th>
                                  <th className="px-3 py-1.5">Rate</th>
                                  <th className="py-1.5 pl-3 text-right">Line Total</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#F3EFE6]">
                                {order.items.map((line) => (
                                  <tr key={line.id}>
                                    <td className="py-2 pr-3 font-medium text-[#1C2120]">
                                      {line.productName}
                                    </td>
                                    <td className="px-3 py-2 font-mono text-[#5C6662]">
                                      {line.sku}
                                    </td>
                                    <td className="px-3 py-2 font-mono text-[#1C2120]">
                                      {line.quantity} {line.unit}
                                    </td>
                                    <td className="px-3 py-2 font-mono text-[#5C6662]">
                                      Rs. {line.unitPrice.toFixed(2)}
                                    </td>
                                    <td className="py-2 pl-3 text-right font-mono font-semibold text-[#1C2120]">
                                      Rs. {line.lineTotal.toFixed(2)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className="text-[#5C6662]">
                            No itemized lines recorded for this invoice.
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center justify-end gap-4 border-t border-[#F3EFE6] pt-2.5 font-mono text-[11px] text-[#5C6662]">
                          <span>Subtotal: Rs. {order.subtotal.toFixed(2)}</span>
                          <span>Discount: -Rs. {order.discountAmount.toFixed(2)}</span>
                          <span>Tax: +Rs. {order.taxAmount.toFixed(2)}</span>
                          <span className="text-xs font-semibold text-[#1C2120]">
                            Total: Rs. {order.totalAmount.toFixed(2)}
                          </span>
                        </div>

                        {storeConfig.receiptFooter && (
                          <p className="mt-2.5 rounded-lg bg-[#FAF8F3] px-3 py-2 text-[11px] text-[#5C6662]">
                            <strong className="font-semibold text-[#1C2120]">Receipt Note:</strong>{" "}
                            {storeConfig.receiptFooter}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </SurfaceCard>
      </div>

      {printingOrder && (
        <div
          id="printable-invoice-sheet"
          className="hidden print:block mx-auto max-w-[80mm] bg-white p-3 font-mono text-[11px] leading-relaxed text-black"
        >
          <div className="border-b border-dashed border-black pb-2 text-center">
            <p className="text-sm font-bold">{storeConfig.storeName}</p>
            {storeConfig.phone && <p>Tel: {storeConfig.phone}</p>}
            <p className="mt-1 text-[10px]">TAX / COUNTER RECEIPT</p>
          </div>

          <div className="space-y-0.5 border-b border-dashed border-black py-2 text-[10px]">
            <div className="flex justify-between">
              <span>Invoice:</span>
              <span className="font-bold">{printingOrder.invoiceNumber}</span>
            </div>
            <div className="flex justify-between">
              <span>Date:</span>
              <span>{formatDateTime(printingOrder.soldAt)}</span>
            </div>
            <div className="flex justify-between">
              <span>Customer:</span>
              <span>
                {printingOrder.customerName
                  ? printingOrder.customerPhone
                    ? `${printingOrder.customerName} (${printingOrder.customerPhone})`
                    : printingOrder.customerName
                  : "Walk-in Customer"}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Payment:</span>
              <span>{printingOrder.paymentMethod.toUpperCase()}</span>
            </div>
          </div>

          <div className="border-b border-dashed border-black py-2">
            {printingOrder.items.map((line) => (
              <div key={line.id} className="mb-1.5 last:mb-0">
                <p className="font-semibold">{line.productName}</p>
                <div className="flex justify-between text-[10px]">
                  <span>
                    {line.quantity} {line.unit} x Rs. {line.unitPrice.toFixed(2)}
                  </span>
                  <span>Rs. {line.lineTotal.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-0.5 border-b border-dashed border-black py-2 text-[10px]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>Rs. {printingOrder.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Discount</span>
              <span>-Rs. {printingOrder.discountAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tax</span>
              <span>+Rs. {printingOrder.taxAmount.toFixed(2)}</span>
            </div>
            <div className="mt-1 flex justify-between border-t border-black pt-1 text-xs font-bold">
              <span>GRAND TOTAL</span>
              <span>Rs. {printingOrder.totalAmount.toFixed(2)}</span>
            </div>
          </div>

          <div className="pt-2 text-center text-[10px]">
            <p>{storeConfig.receiptFooter || "Thank you for shopping with us!"}</p>
          </div>
        </div>
      )}
    </>
  );
}