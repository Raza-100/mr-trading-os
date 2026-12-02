"use client";

import React, { useActionState } from "react";
import { Store } from "lucide-react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  saveStoreSettingsAction,
  type SettingsActionState,
} from "./actions";

export interface StoreSettingsView {
  id: number;
  store_name: string;
  tagline: string;
  phone: string | null;
  address: string | null;
  receipt_footer: string | null;
  default_low_stock_threshold: number;
  whatsapp_invoices_enabled: boolean;
}

const INITIAL_STATE: SettingsActionState = { ok: false, message: "" };

export function SettingsClient({
  settings,
}: {
  settings: StoreSettingsView;
}) {
  const [state, formAction, isPending] = useActionState(
    saveStoreSettingsAction,
    INITIAL_STATE
  );

  return (
    <SurfaceCard className="max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3EFE6] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-[#FAF8F3] p-2 text-[#0B3B2E] border border-[#E5DFD3]">
            <Store className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#1C2120]">
              Store Profile & POS Preferences
            </h2>
            <p className="text-xs text-[#5C6662]">
              Persisted in <code className="font-mono">public.store_settings</code>
            </p>
          </div>
        </div>
        <StatusBadge label="Store Config" tone="gold" />
      </div>

      {state.message && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            state.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-900"
          }`}
        >
          {state.message}
        </div>
      )}

      <form action={formAction} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="store_name"
              className="block font-semibold text-[#1C2120]"
            >
              Store Name *
            </label>
            <input
              id="store_name"
              name="store_name"
              type="text"
              required
              defaultValue={settings.store_name}
              className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2.5 text-xs text-[#1C2120]"
            />
          </div>

          <div>
            <label
              htmlFor="tagline"
              className="block font-semibold text-[#1C2120]"
            >
              Tagline *
            </label>
            <input
              id="tagline"
              name="tagline"
              type="text"
              required
              defaultValue={settings.tagline}
              className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2.5 text-xs text-[#1C2120]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="phone"
              className="block font-semibold text-[#1C2120]"
            >
              Store Phone
            </label>
            <input
              id="phone"
              name="phone"
              type="text"
              defaultValue={settings.phone ?? ""}
              placeholder="+91 98450..."
              className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2.5 text-xs text-[#1C2120]"
            />
          </div>

          <div>
            <label
              htmlFor="default_low_stock_threshold"
              className="block font-semibold text-[#1C2120]"
            >
              Default Low Stock Threshold *
            </label>
            <input
              id="default_low_stock_threshold"
              name="default_low_stock_threshold"
              type="number"
              step="0.01"
              min="0"
              required
              defaultValue={String(settings.default_low_stock_threshold)}
              className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2.5 font-mono text-xs text-[#1C2120]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="address"
            className="block font-semibold text-[#1C2120]"
          >
            Store Address
          </label>
          <input
            id="address"
            name="address"
            type="text"
            defaultValue={settings.address ?? ""}
            placeholder="Street, market area, city..."
            className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2.5 text-xs text-[#1C2120]"
          />
        </div>

        <div>
          <label
            htmlFor="receipt_footer"
            className="block font-semibold text-[#1C2120]"
          >
            Receipt Footer Note
          </label>
          <textarea
            id="receipt_footer"
            name="receipt_footer"
            rows={2}
            defaultValue={settings.receipt_footer ?? ""}
            placeholder="Thank you for shopping with us..."
            className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2.5 text-xs text-[#1C2120]"
          />
        </div>

        <div>
          <label
            htmlFor="whatsapp_invoices_enabled"
            className="block font-semibold text-[#1C2120]"
          >
            WhatsApp Invoices
          </label>
          <select
            id="whatsapp_invoices_enabled"
            name="whatsapp_invoices_enabled"
            defaultValue={settings.whatsapp_invoices_enabled ? "true" : "false"}
            className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2.5 text-xs text-[#1C2120] sm:w-64"
          >
            <option value="true">Enabled</option>
            <option value="false">Disabled</option>
          </select>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isPending}
            className="rounded-xl bg-[#0B3B2E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#092F24] disabled:opacity-50"
          >
            {isPending ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </SurfaceCard>
  );
}