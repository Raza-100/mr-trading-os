import { redirect } from "next/navigation";
import { getCurrentUserContext } from "./auth/session";
import {
  getDefaultRouteForRole,
  hasRoleAccess,
  OWNER_ROLES,
  STAFF_ROLES,
  type AppRole,
} from "./rbac";

export async function requireAuthenticatedUser() {
  const ctx = await getCurrentUserContext();

  if (!ctx.isConfigured) {
    return ctx;
  }

  if (ctx.userId && !ctx.role && ctx.workerApprovalStatus) {
    redirect("/pending-approval");
  }

  if (!ctx.userId || !ctx.profile || !ctx.role) {
    redirect("/login");
  }

  return ctx;
}

export async function requireRole(allowedRoles: readonly AppRole[]) {
  const ctx = await requireAuthenticatedUser();

  if (!ctx.isConfigured) {
    return ctx;
  }

  if (!hasRoleAccess(ctx.role, allowedRoles)) {
    redirect(getDefaultRouteForRole(ctx.role));
  }

  return ctx;
}

export async function requireStaffAccess() {
  return requireRole(STAFF_ROLES);
}

export async function requireOwnerAccess() {
  return requireRole(OWNER_ROLES);
}