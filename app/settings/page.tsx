import { connection } from "next/server";
import { requireOwnerAccess } from "@/lib/guards";
import { createClient } from "@/lib/supabase/server";
import { SettingsClient, type StoreSettingsView } from "./SettingsClient";

const DEFAULT_SETTINGS: StoreSettingsView = {
  id: 1,
  store_name: "MR Trading Co.",
  tagline: "Your neighborhood store. Now smarter.",
  phone: null,
  address: null,
  receipt_footer: null,
  default_low_stock_threshold: 5,
  whatsapp_invoices_enabled: false,
};

export default async function SettingsPage() {
  await connection();
  await requireOwnerAccess();
  const supabase = await createClient();

  let settings: StoreSettingsView = DEFAULT_SETTINGS;

  if (supabase) {
    const { data, error } = await supabase
      .from("store_settings")
      .select(
        "id, store_name, tagline, phone, address, receipt_footer, default_low_stock_threshold, whatsapp_invoices_enabled"
      )
      .eq("id", 1)
      .maybeSingle();

    if (!error && data) {
      settings = {
        id: Number(data.id ?? 1),
        store_name: String(data.store_name ?? DEFAULT_SETTINGS.store_name),
        tagline: String(data.tagline ?? DEFAULT_SETTINGS.tagline),
        phone: data.phone ? String(data.phone) : null,
        address: data.address ? String(data.address) : null,
        receipt_footer: data.receipt_footer ? String(data.receipt_footer) : null,
        default_low_stock_threshold: Number(
          data.default_low_stock_threshold ?? DEFAULT_SETTINGS.default_low_stock_threshold
        ),
        whatsapp_invoices_enabled: Boolean(data.whatsapp_invoices_enabled),
      };
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[#1C2120]">
          Store Settings
        </h1>
        <p className="text-sm text-[#5C6662]">
          Configure store branding, contact details, low-stock threshold, and invoice options.
        </p>
      </div>

      <SettingsClient settings={settings} />
    </div>
  );
}