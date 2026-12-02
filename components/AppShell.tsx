"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Boxes, ScanBarcode, ReceiptText } from "lucide-react";
import { NAV_ITEMS } from "./nav-items";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import type { CurrentUserContext } from "@/lib/auth/session";
import type { AppRole } from "@/lib/rbac";

interface AppShellProps {
  children: React.ReactNode;
  userContext: CurrentUserContext;
}

interface MobileDockItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  roles: readonly AppRole[];
}

const MOBILE_DOCK_ITEMS: readonly MobileDockItem[] = [
  { label: "Home", href: "/", icon: LayoutDashboard, roles: ["owner", "worker", "customer"] },
  { label: "Inventory", href: "/inventory", icon: Boxes, roles: ["owner", "worker"] },
  { label: "Stock", href: "/stock-entry", icon: ScanBarcode, roles: ["owner", "worker"] },
  { label: "POS", href: "/billing", icon: ReceiptText, roles: ["owner", "worker"] },
];

export function AppShell({ children, userContext }: AppShellProps) {
  const pathname = usePathname();
  const [prevPathname, setPrevPathname] = useState(pathname);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const effectiveRole: AppRole = userContext.role ?? "customer";
  const visibleDockItems = MOBILE_DOCK_ITEMS.filter((item) =>
    item.roles.includes(effectiveRole)
  );

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (mobileMenuOpen) {
      setMobileMenuOpen(false);
    }
  }

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const activeNav =
    NAV_ITEMS.find((item) =>
      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
    ) ?? NAV_ITEMS[0];

  return (
    <div className="retail-grid-bg min-h-screen overflow-x-clip bg-[#FAF8F3] text-[#1C2120]">
      <aside
        aria-label="Desktop sidebar"
        className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-68 lg:flex-col lg:border-r lg:border-[#0B3B2E]/20"
      >
        <Sidebar
          pathname={pathname}
          userContext={userContext}
          onNavigate={() => setMobileMenuOpen(false)}
        />
      </aside>

      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#1C2120]/55"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] shadow-xl">
            <Sidebar
              pathname={pathname}
              userContext={userContext}
              isMobileDrawer
              onNavigate={() => setMobileMenuOpen(false)}
              onCloseMobile={() => setMobileMenuOpen(false)}
            />
          </aside>
        </div>
      )}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:pl-68">
        <Header
          currentPageTitle={activeNav.label}
          userContext={userContext}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="mx-auto w-full max-w-7xl min-w-0 flex-1 px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>

        <nav
          aria-label="Mobile quick navigation"
          className="fixed inset-x-0 bottom-0 z-20 border-t border-[#E5DFD3] bg-[#FAF8F3]/95 backdrop-blur-md lg:hidden"
        >
          <div
            className={`mx-auto grid max-w-md gap-1 px-2 py-1.5 ${
              visibleDockItems.length >= 4
                ? "grid-cols-4"
                : visibleDockItems.length === 2
                  ? "grid-cols-2"
                  : "grid-cols-1"
            }`}
          >
            {visibleDockItems.map((dock) => {
              const Icon = dock.icon;
              const isActive =
                dock.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(dock.href);
              return (
                <Link
                  key={dock.href}
                  href={dock.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex flex-col items-center justify-center rounded-xl py-1.5 text-[11px] font-medium transition-colors ${
                    isActive
                      ? "bg-[#0B3B2E] text-[#FAF8F3]"
                      : "text-[#5C6662] hover:bg-[#F3EFE6] hover:text-[#1C2120]"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${isActive ? "text-[#C8A96E]" : ""}`}
                    aria-hidden="true"
                  />
                  <span className="mt-0.5">{dock.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}