import {
  LayoutDashboard,
  Boxes,
  ScanBarcode,
  ReceiptText,
  ShoppingBag,
  Users,
  Truck,
  BarChart3,
  UserCog,
  Settings,
  type LucideIcon,
} from "lucide-react";
import type { AppRole } from "@/lib/rbac";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  sectionGroup: "Core" | "Operations" | "Insights & Admin";
  roles: readonly AppRole[];
}

const STAFF: readonly AppRole[] = ["owner", "worker"];
const OWNER_ONLY: readonly AppRole[] = ["owner"];
const ALL_ROLES: readonly AppRole[] = ["owner", "worker", "customer"];

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard, sectionGroup: "Core", roles: ALL_ROLES },
  { label: "Inventory", href: "/inventory", icon: Boxes, sectionGroup: "Core", roles: STAFF },
  { label: "Stock Entry", href: "/stock-entry", icon: ScanBarcode, sectionGroup: "Core", roles: STAFF },
  { label: "Billing / POS", href: "/billing", icon: ReceiptText, sectionGroup: "Operations", roles: STAFF },
  { label: "Orders", href: "/orders", icon: ShoppingBag, sectionGroup: "Operations", roles: ALL_ROLES },
  { label: "Customers", href: "/customers", icon: Users, sectionGroup: "Operations", roles: STAFF },
  { label: "Suppliers", href: "/suppliers", icon: Truck, sectionGroup: "Operations", roles: OWNER_ONLY },
  { label: "Analytics", href: "/analytics", icon: BarChart3, sectionGroup: "Insights & Admin", roles: OWNER_ONLY },
  { label: "Workers", href: "/workers", icon: UserCog, sectionGroup: "Insights & Admin", roles: OWNER_ONLY },
  { label: "Settings", href: "/settings", icon: Settings, sectionGroup: "Insights & Admin", roles: OWNER_ONLY },
];
