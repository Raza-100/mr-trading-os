"use client";

import React from "react";
import Link from "next/link";
import { X, ShieldCheck, LogIn, UserPlus } from "lucide-react";
import { NAV_ITEMS, type NavItem } from "./nav-items";
import { SignOutButton } from "./auth/SignOutButton";
import type { CurrentUserContext } from "@/lib/auth/session";
import type { AppRole } from "@/lib/rbac";

interface SidebarProps {
  pathname: string;
  userContext: CurrentUserContext;
  onNavigate?: () => void;
  onCloseMobile?: () => void;
  isMobileDrawer?: boolean;
}

const GROUPS: Array<NavItem["sectionGroup"]> = [
  "Core",
  "Operations",
  "Insights & Admin",
];

function formatRoleBadge(role: AppRole | null): string {
  if (!role) return "Guest";
  return role.charAt(0).toUpperCase() + role.slice(1);
}

function StoreMark() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="h-10 w-10 shrink-0 rounded-xl ring-1 ring-[#C8A96E]/40"
    >
      <rect width="64" height="64" rx="16" fill="#0B3B2E" />
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="13"
        stroke="#C8A96E"
        strokeOpacity="0.45"
        strokeWidth="2"
      />
      <path
        d="M18 24H46L43 44H21L18 24Z"
        stroke="#FAF8F3"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M25 24V20C25 16.6863 27.6863 14 31 14H33C36.3137 14 39 16.6863 39 20V24"
        stroke="#C8A96E"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="32" cy="34" r="2.5" fill="#C8A96E" />
    </svg>
  );
}

export function Sidebar({
  pathname,
  userContext,
  onNavigate,
  onCloseMobile,
  isMobileDrawer = false,
}: SidebarProps) {
  const effectiveRole: AppRole = userContext.role ?? "customer";
  const isSignedIn = Boolean(userContext.userId && userContext.profile);
  const displayName =
    userContext.profile?.full_name?.trim() ||
    userContext.email ||
    "Guest Visitor";

  const isItemActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="flex h-full flex-col bg-[#0B3B2E] text-[#FAF8F3]">
      <div className="border-b border-white/10 px-5 py-5">
        <div className="flex items-start justify-between gap-3">
          <Link
            href="/"
            onClick={onNavigate}
            className="flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96E]"
          >
            <StoreMark />
            <div className="min-w-0">
              <p className="truncate text-base font-semibold tracking-tight text-white">
                MR Trading Co.
              </p>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C8A96E]" />
                <p className="truncate font-mono text-[10px] font-semibold tracking-widest text-[#C8A96E] uppercase">
                  Retail OS
                </p>
              </div>
            </div>
          </Link>

          {isMobileDrawer && onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 text-[#FAF8F3]/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#C8A96E]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[#FAF8F3]/75">
          Your neighborhood store. Now smarter.
        </p>
      </div>

      <nav
        aria-label="Store navigation"
        className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
      >
        {GROUPS.map((group) => {
          const groupItems = NAV_ITEMS.filter(
            (item) =>
              item.sectionGroup === group && item.roles.includes(effectiveRole)
          );

          if (groupItems.length === 0) {
            return null;
          }

          return (
            <div key={group} className="space-y-1">
              <p className="px-3 pb-1 font-mono text-[10px] font-semibold tracking-widest text-[#C8A96E]/80 uppercase">
                {group}
              </p>
              {groupItems.map((item) => {
                const Icon = item.icon;
                const active = isItemActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={`group relative flex min-h-10 items-center justify-between rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-150 ${
                      active
                        ? "border border-[#C8A96E]/45 bg-[#134E3E] text-white shadow-xs"
                        : "border border-transparent text-[#FAF8F3]/80 hover:bg-white/8 hover:text-white"
                    } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96E]`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      {active && (
                        <span
                          aria-hidden="true"
                          className="h-4 w-1 shrink-0 rounded-full bg-[#C8A96E]"
                        />
                      )}
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          active
                            ? "text-[#C8A96E]"
                            : "text-[#FAF8F3]/65 group-hover:text-[#C8A96E]"
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.label}</span>
                    </span>

                    <span
                      className={`font-mono text-[10px] transition-opacity ${
                        active
                          ? "text-[#C8A96E] opacity-100"
                          : "text-[#FAF8F3]/40 opacity-0 group-hover:opacity-100"
                      }`}
                    >
                      -&gt;
                    </span>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl border border-[#C8A96E]/35 bg-[#134E3E]/80 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-semibold text-white">
              {displayName}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#C8A96E]/45 bg-[#0B3B2E] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#C8A96E] uppercase">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              {formatRoleBadge(userContext.role)}
            </span>
          </div>

          {userContext.email && (
            <p className="mt-1 truncate text-[11px] text-[#FAF8F3]/70">
              {userContext.email}
            </p>
          )}

          <div className="mt-3 flex items-center gap-2">
            {isSignedIn ? (
              <SignOutButton />
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={onNavigate}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#C8A96E] px-2.5 py-1.5 text-xs font-semibold text-[#0B3B2E] transition hover:bg-[#d6b982]"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign in</span>
                </Link>
                <Link
                  href="/signup"
                  onClick={onNavigate}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/10"
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign up</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
