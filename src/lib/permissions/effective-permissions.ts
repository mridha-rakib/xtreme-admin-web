import {
  type AuthorizedActor,
  CANONICAL_PERMISSION_KEYS,
  type CanonicalPermission,
  OPERATIONAL_ROLE_CODES,
  type OperationalRoleCode,
  type OperationalUserStatus,
  type PermissionOverride,
} from "@/types";

export const CANONICAL_PERMISSION_SET = new Set<string>(CANONICAL_PERMISSION_KEYS);
export const OPERATIONAL_ROLE_SET = new Set<string>(OPERATIONAL_ROLE_CODES);

/**
 * Authoritative default canonical permissions mapped by role per SRS & Endpoint Matrix v1.0.
 * - SUPER_ADMIN holds all 26 explicit OpenAPI permission keys.
 * - ADMIN holds daily operational permissions ONLY (no assumed Super Admin/reporting blanket bundle).
 * - CONCIERGE holds role-scoped workflow access without privileged Admin x-permissions.
 * - VENDOR holds organization-scoped asset, availability, and assignment permissions only.
 * - DRIVER / STAFF hold assignment execution scope without administrative permissions.
 */
export const ROLE_CANONICAL_PERMISSIONS: Record<
  OperationalRoleCode,
  readonly CanonicalPermission[]
> = {
  SUPER_ADMIN: [...CANONICAL_PERMISSION_KEYS],
  ADMIN: [
    "asset.manage",
    "assignment.create",
    "assignment.manage",
    "availability.manage",
    "booking.cancel",
    "booking.change.resolve",
    "booking.complete",
    "booking.confirm",
    "booking.reassign_vendor",
    "booking.reject",
    "catalog.manage",
    "catalog.view",
    "refund.create",
    "refund.view",
    "vendor.manage",
    "vendor.view",
  ],
  CONCIERGE: [],
  VENDOR: ["asset.manage", "availability.manage", "assignment.create", "assignment.manage"],
  DRIVER: [],
  STAFF: [],
} as const;

export interface EffectivePermissionInput {
  status?: OperationalUserStatus | string | null;
  roles?: readonly (OperationalRoleCode | string)[] | null;
  overrides?: readonly { permission: string; effect: string }[] | null;
}

/**
 * Evaluates effective canonical permissions strictly using fail-closed RBAC + override precedence:
 * 1. Missing, SUSPENDED, DISABLED, or unknown identity status -> 0 permissions.
 * 2. Missing roles or any invalid/non-operational role (e.g. CUSTOMER) -> fail closed (0 permissions).
 * 3. Start from union of role-derived canonical permissions.
 * 4. Apply valid explicit ALLOW overrides (ignoring unknown permission keys).
 * 5. Apply explicit DENY overrides (DENY always overrides role defaults and ALLOW grants).
 * 6. Conflicting ALLOW + DENY on the same permission fails closed (DENY wins).
 */
export function evaluateEffectivePermissions(
  input: EffectivePermissionInput | null | undefined,
): CanonicalPermission[] {
  if (!input) return [];
  if (input.status !== "ACTIVE") {
    return [];
  }

  if (!input.roles || input.roles.length === 0) {
    return [];
  }

  for (const r of input.roles) {
    if (!OPERATIONAL_ROLE_SET.has(r)) {
      return [];
    }
  }

  const granted = new Set<CanonicalPermission>();

  for (const r of input.roles) {
    const defaults = ROLE_CANONICAL_PERMISSIONS[r as OperationalRoleCode];
    if (defaults) {
      for (const perm of defaults) {
        granted.add(perm);
      }
    }
  }

  const denied = new Set<CanonicalPermission>();
  if (input.overrides && input.overrides.length > 0) {
    for (const ov of input.overrides) {
      if (!CANONICAL_PERMISSION_SET.has(ov.permission)) {
        // Unknown permission key cannot grant; fail closed on invalid grant
        continue;
      }
      const perm = ov.permission as CanonicalPermission;
      if (ov.effect === "DENY") {
        denied.add(perm);
      } else if (ov.effect === "ALLOW") {
        granted.add(perm);
      } else {
        // Unknown override effect -> fail closed by treating conflicting/unknown as denied
        denied.add(perm);
      }
    }
  }

  for (const perm of denied) {
    granted.delete(perm);
  }

  return Array.from(granted).sort();
}

export type ActorIdentityRecordLookup = (actorId: string) =>
  | {
      status: OperationalUserStatus;
      roles: OperationalRoleCode[];
      permissionOverrides: PermissionOverride[];
      vendorId?: string;
    }
  | undefined;

let registeredIdentityLookup: ActorIdentityRecordLookup | null = null;

export function registerOperationalIdentityLookup(lookup: ActorIdentityRecordLookup): void {
  registeredIdentityLookup = lookup;
}

export function resolveActorEffectivePermissions(
  actor: AuthorizedActor | null | undefined,
): CanonicalPermission[] {
  if (!actor || !actor.role) return [];

  // Explicit actor-level status check fails closed immediately
  if (actor.status && actor.status !== "ACTIVE") {
    return [];
  }

  // If the actor matches a tracked operational user in the identity registry, combine/respect registry state
  if (actor.id && registeredIdentityLookup) {
    const tracked = registeredIdentityLookup(actor.id);
    if (tracked) {
      if (tracked.status !== "ACTIVE") {
        return [];
      }
      const mergedOverrides = [
        ...tracked.permissionOverrides,
        ...(actor.permissionOverrides || []),
      ];
      return evaluateEffectivePermissions({
        status: tracked.status,
        roles: actor.roles && actor.roles.length > 0 ? actor.roles : tracked.roles,
        overrides: mergedOverrides,
      });
    }
  }

  const roles: (OperationalRoleCode | string)[] =
    actor.roles && actor.roles.length > 0 ? actor.roles : [actor.role];

  return evaluateEffectivePermissions({
    status: actor.status || "ACTIVE",
    roles,
    overrides: actor.permissionOverrides || [],
  });
}

export function hasEffectivePermission(
  actor: AuthorizedActor | null | undefined,
  permission: CanonicalPermission | string,
): boolean {
  if (!actor || !CANONICAL_PERMISSION_SET.has(permission)) {
    return false;
  }
  const effective = resolveActorEffectivePermissions(actor);
  return effective.includes(permission as CanonicalPermission);
}
