"use client";

import React, { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { Search, Truck, Building2 } from "lucide-react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyStateBox } from "@/components/ui/EmptyStateBox";
import {
  createSupplierAction,
  type SupplierActionState,
} from "./actions";

export interface SupplierRecord {
  id: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
}

const INITIAL_STATE: SupplierActionState = { ok: false, message: "" };

export function SuppliersClient({
  suppliers,
}: {
  suppliers: SupplierRecord[];
}) {
  const [query, setQuery] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, isPending] = useActionState(
    createSupplierAction,
    INITIAL_STATE
  );

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
    }
  }, [state.ok]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.contact_person ?? "").toLowerCase().includes(q) ||
        (s.phone ?? "").toLowerCase().includes(q) ||
        (s.email ?? "").toLowerCase().includes(q) ||
        (s.address ?? "").toLowerCase().includes(q) ||
        (s.notes ?? "").toLowerCase().includes(q)
    );
  }, [suppliers, query]);

  return (
    <div className="space-y-6">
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SurfaceCard className="space-y-4 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-[#F3EFE6] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[#1C2120]">
                Add Supplier
              </h2>
              <p className="text-xs text-[#5C6662]">
                Register wholesale vendors and distributor contacts
              </p>
            </div>
            <Truck className="h-4 w-4 text-[#0B3B2E]" />
          </div>

          <form ref={formRef} action={formAction} className="space-y-3">
            <div>
              <label
                htmlFor="name"
                className="block text-xs font-semibold text-[#1C2120]"
              >
                Supplier Name *
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                placeholder="e.g. Deccan Agro Mills"
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label
                htmlFor="contact_person"
                className="block text-xs font-semibold text-[#1C2120]"
              >
                Contact Person
              </label>
              <input
                id="contact_person"
                name="contact_person"
                type="text"
                placeholder="e.g. Suresh Kulkarni"
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="phone"
                  className="block text-xs font-semibold text-[#1C2120]"
                >
                  Phone
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="text"
                  placeholder="+91 98450..."
                  className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
                />
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold text-[#1C2120]"
                >
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="optional"
                  className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="address"
                className="block text-xs font-semibold text-[#1C2120]"
              >
                Address
              </label>
              <input
                id="address"
                name="address"
                type="text"
                placeholder="Warehouse / market address"
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <div>
              <label
                htmlFor="notes"
                className="block text-xs font-semibold text-[#1C2120]"
              >
                Notes
              </label>
              <textarea
                id="notes"
                name="notes"
                rows={2}
                placeholder="Payment terms, delivery days..."
                className="mt-1 w-full rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3 py-2 text-xs text-[#1C2120]"
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-xl bg-[#0B3B2E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#092F24] disabled:opacity-50"
            >
              {isPending ? "Saving Supplier..." : "Save Supplier"}
            </button>
          </form>
        </SurfaceCard>

        <SurfaceCard className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3EFE6] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[#1C2120]">
                Supplier Directory
              </h2>
              <p className="text-xs text-[#5C6662]">
                Live wholesale suppliers stored in Supabase PostgreSQL
              </p>
            </div>
            <StatusBadge
              label={`${filtered.length} supplier${filtered.length === 1 ? "" : "s"}`}
              tone="neutral"
            />
          </div>

          <label className="flex items-center gap-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F3] px-3.5 py-2 text-xs text-[#1C2120]">
            <Search className="h-4 w-4 shrink-0 text-[#5C6662]" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by supplier, contact person, phone, or notes..."
              className="w-full bg-transparent text-xs text-[#1C2120] placeholder:text-[#5C6662] focus:outline-none"
            />
          </label>

          {filtered.length === 0 ? (
            <EmptyStateBox
              icon={Building2}
              title={
                suppliers.length === 0
                  ? "No Suppliers Added Yet"
                  : "No Matching Suppliers"
              }
              description={
                suppliers.length === 0
                  ? "Use the Add Supplier form to register your first vendor."
                  : "Try clearing or refining your search query."
              }
              minHeightClass="min-h-40"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5DFD3] bg-[#FAF8F3] text-[11px] uppercase text-[#5C6662]">
                    <th className="px-3 py-2.5">Supplier</th>
                    <th className="px-3 py-2.5">Contact</th>
                    <th className="px-3 py-2.5">Phone / Email</th>
                    <th className="px-3 py-2.5">Address & Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EFE6]">
                  {filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-[#FAF8F3]/70">
                      <td className="px-3 py-2.5 font-semibold text-[#1C2120]">
                        {s.name}
                      </td>
                      <td className="px-3 py-2.5 text-[#5C6662]">
                        {s.contact_person || "—"}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[#1C2120]">
                        <div>{s.phone || "—"}</div>
                        {s.email && (
                          <div className="font-sans text-[11px] text-[#5C6662]">
                            {s.email}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-[#5C6662]">
                        <div>{s.address || "—"}</div>
                        {s.notes && (
                          <div className="text-[11px] text-[#5C6662]">
                            {s.notes}
                          </div>
                        )}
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