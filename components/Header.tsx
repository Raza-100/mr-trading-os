"use client";

import React from "react";
import Link from "next/link";
import { Menu, Bell, UserCircle2, Command, LogIn } from "lucide-react";
import { StatusBadge } from "./ui/StatusBadge";
import { SignOutButton } from "./auth/SignOutButton";
import type { CurrentUserContext } from "@/lib/auth/session";

interface HeaderProps {
  currentPageTitle: string;
  userContext: CurrentUserContext;
  onOpenMobileMenu: () => void;
}

export function Header({
  currentPageTitle,
  userContext,
  onOpenMobileMenu,
}: HeaderProps) {
  const isSignedIn = Boolean(userContext.userId && userContext.profile);
  const roleLabel = userContext.role ? userContext.role.toUpperCase() : "GUEST";
  const isCustomer = userContext.role === "customer";
  const accountLabel =
    userContext.profile?.full_name?.trim() ||
    userContext.email ||
    "Signed out";

  return (
    <header className="sticky top-0 z-20 border-b border-[#E5DFD3] bg-[#FAF8F3]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5DFD3] bg-white text-[#1C2120] shadow-2xs transition-colors hover:border-[#C8A96E] hover:bg-[#F3EFE6] focus-visible:outline-2 focus-visible:outline-[#0B3B2E] lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs">
              <span className="truncate font-semibold text-[#0B3B2E]">
                MR Trading Co.
              </span>
              <span aria-hidden="true" className="font-mono text-[#C8A96E]">
                {"//"}
              </span>
              <span className="truncate font-semibold text-[#1C2120]">
                {currentPageTitle}
              </span>
            </div>
            <p className="hidden truncate text-[11px] text-[#5C6662] sm:block">
              Your neighborhood store. Now smarter.
            </p>
          </div>
        </div>

        {!isCustomer && (
          <div
            title="Quick command & barcode search arrives in future milestones"
            className="hidden items-center justify-between gap-4 rounded-full border border-[#E5DFD3] bg-white px-3.5 py-1.5 text-xs text-[#5C6662] shadow-2xs xl:flex xl:w-64"
          >
            <span className="truncate">Command & SKU lookup</span>
            <span className="inline-flex items-center gap-0.5 rounded-md border border-[#E5DFD3] bg-[#FAF8F3] px-1.5 py-0.5 font-mono text-[10px] text-[#1C2120]">
              <Command className="h-2.5 w-2.5" aria-hidden="true" />K
            </span>
          </div>
        )}

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <StatusBadge
            label={userContext.isConfigured ? `Role: ${roleLabel}` : "Supabase Unconfigured"}
            tone={userContext.isConfigured ? "emerald" : "neutral"}
          />

          <button
            type="button"
            disabled
            title="Live store alerts arrive once inventory rules connect"
            aria-label="Notifications (coming soon)"
            className="hidden h-9 w-9 cursor-not-allowed items-center justify-center rounded-xl border border-[#E5DFD3] bg-white text-[#5C6662]/55 sm:inline-flex"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="hidden items-center gap-2 rounded-xl border border-[#C8A96E]/45 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C2120] shadow-2xs md:inline-flex">
            <UserCircle2 className="h-4 w-4 text-[#0B3B2E]" aria-hidden="true" />
            <span className="max-w-36 truncate">{accountLabel}</span>
          </div>

          {isSignedIn ? (
            <SignOutButton />
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B3B2E] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#134E3E]"
            >
              <LogIn className="h-3.5 w-3.5 text-[#C8A96E]" aria-hidden="true" />
              <span>Login</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}