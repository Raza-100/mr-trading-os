export type AppRole = "owner" | "worker" | "customer";

export type StockMovementType =
  | "stock_entry"
  | "purchase"
  | "sale"
  | "order"
  | "adjustment"
  | "return";

export type FulfillmentType = "pickup" | "home_delivery";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "packed"
  | "out_for_delivery"
  | "completed"
  | "cancelled";

export type PaymentMethod = "cash" | "upi" | "card" | "other";

export interface ProfileRow {
  id: string;
  role: AppRole;
  full_name: string;
  phone: string | null;
  is_active: boolean;
  assigned_task: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductRow {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  category: string;
  unit: string;
  cost_price: number;
  selling_price: number;
  stock_quantity: number;
  reorder_level: number;
  is_published_online: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StoreSettingsRow {
  id: number;
  store_name: string;
  tagline: string;
  phone: string | null;
  address: string | null;
  receipt_footer: string | null;
  default_low_stock_threshold: number;
  whatsapp_invoices_enabled: boolean;
  updated_at: string;
}
