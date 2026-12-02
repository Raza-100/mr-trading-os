export type AppRole = 'owner' | 'worker' | 'customer';

export const STAFF_ROLES: AppRole[] = ['owner', 'worker'];
export const OWNER_ROLES: AppRole[] = ['owner'];

export function hasRoleAccess(
  role: AppRole | null | undefined,
  allowedRoles: readonly AppRole[]
): boolean {
  if (!role) return false;
  return allowedRoles.includes(role);
}

export function getDefaultRouteForRole(role: AppRole | null | undefined): string {
  switch (role) {
    case 'owner':
    case 'worker':
      return '/';
    case 'customer':
      return '/';
    default:
      return '/login';
  }
}
