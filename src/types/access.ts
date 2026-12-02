export const CANONICAL_PERMISSION_KEYS = [
  "access.manage",
  "asset.manage",
  "assignment.create",
  "assignment.manage",
  "availability.manage",
  "booking.cancel",
  "booking.change.resolve",
  "booking.complete",
  "booking.confirm",
  "booking.override",
  "booking.reassign_vendor",
  "booking.reject",
  "catalog.manage",
  "catalog.manage_fields",
  "catalog.view",
  "fx.override",
  "geography.manage",
  "notification.manage",
  "pricing.manage",
  "refund.create",
  "refund.view",
  "report.finance.view",
  "vendor.manage",
  "vendor.view",
  "vendor_payable.manage",
  "vendor_rate.approve",
] as const;

export type CanonicalPermission = (typeof CANONICAL_PERMISSION_KEYS)[number];

export const OPERATIONAL_ROLE_CODES = [
  "SUPER_ADMIN",
  "ADMIN",
  "CONCIERGE",
  "VENDOR",
  "DRIVER",
  "STAFF",
] as const;

export type OperationalRoleCode = (typeof OPERATIONAL_ROLE_CODES)[number];

export const OPERATIONAL_USER_STATUSES = ["ACTIVE", "SUSPENDED", "DISABLED"] as const;
export type OperationalUserStatus = (typeof OPERATIONAL_USER_STATUSES)[number];

export const PERMISSION_EFFECTS = ["ALLOW", "DENY"] as const;
export type PermissionEffect = (typeof PERMISSION_EFFECTS)[number];

export interface PermissionOverride {
  permission: CanonicalPermission;
  effect: PermissionEffect;
}

export type OperationalTeam = "Operations" | "Concierge" | "Vendor Ops" | "Finance" | "Executive";

export interface OperationalUserRecord {
  id: string;
  name: string;
  email: string;
  phoneE164?: string;
  preferredLanguage: "en" | "fr";
  role: OperationalRoleCode;
  roles: OperationalRoleCode[];
  roleTitle: string;
  team: OperationalTeam;
  vendorId?: string;
  status: OperationalUserStatus;
  permissionOverrides: PermissionOverride[];
  createdAt: string;
  updatedAt: string;
}

export interface OperationalUserWithPermissions extends OperationalUserRecord {
  effectivePermissions: CanonicalPermission[];
  allowCount: number;
  denyCount: number;
}

export interface AccessDirectoryFilterOptions {
  search?: string;
  role?: OperationalRoleCode | "ALL";
  status?: OperationalUserStatus | "ALL";
  team?: OperationalTeam | "ALL";
  overrideFilter?: "ALL" | "NONE" | "HAS_ALLOW" | "HAS_DENY" | "ANY";
  sortBy?: "name" | "email" | "overrides" | "permissions";
  sortOrder?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface ProvisionOperationalUserInput {
  name: string;
  email?: string;
  phoneE164?: string;
  preferredLanguage: "en" | "fr";
  roles: string[]; // Intentionally unnarrowed so invalid CUSTOMER roles can be rejected at runtime
  roleTitle?: string;
  team?: OperationalTeam;
  vendorId?: string;
}
