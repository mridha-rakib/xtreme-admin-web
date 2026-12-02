import {
  evaluateEffectivePermissions,
  hasEffectivePermission,
  registerOperationalIdentityLookup,
} from "@/lib/permissions/effective-permissions";
import {
  type AccessDirectoryFilterOptions,
  type AuthorizedActor,
  CANONICAL_PERMISSION_KEYS,
  type CanonicalPermission,
  OPERATIONAL_ROLE_CODES,
  type OperationalRoleCode,
  type OperationalTeam,
  type OperationalUserRecord,
  type OperationalUserStatus,
  type OperationalUserWithPermissions,
  type PermissionOverride,
  type ProvisionOperationalUserInput,
} from "@/types";

export class AccessDirectoryValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AccessDirectoryValidationError";
  }
}

export class UnauthorizedAccessDirectoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnauthorizedAccessDirectoryError";
  }
}

/**
 * Authoritative seeded operational users for the Command Center and operational workflows.
 * Note: Initial 5 fixtures preserve exact Figma CC-ACC-01 names/emails while computing
 * real effective permissions dynamically from assigned roles + permission overrides + status.
 */
export const INITIAL_OPERATIONAL_USERS: OperationalUserRecord[] = [
  {
    id: "op_usr_marcus_chen",
    name: "Marcus Chen",
    email: "marcus.chen@example.com",
    phoneE164: "+12125550101",
    preferredLanguage: "en",
    role: "ADMIN",
    roles: ["ADMIN"],
    roleTitle: "Operations Lead",
    team: "Operations",
    status: "ACTIVE",
    permissionOverrides: [],
    createdAt: "2026-01-10T09:00:00Z",
    updatedAt: "2026-11-15T10:00:00Z",
  },
  {
    id: "op_usr_sofia_laurent",
    name: "Sofia Laurent",
    email: "sofia.laurent@example.com",
    phoneE164: "+33142685501",
    preferredLanguage: "fr",
    role: "CONCIERGE",
    roles: ["CONCIERGE"],
    roleTitle: "Concierge",
    team: "Concierge",
    status: "ACTIVE",
    permissionOverrides: [{ permission: "booking.change.resolve", effect: "ALLOW" }],
    createdAt: "2026-01-12T09:00:00Z",
    updatedAt: "2026-11-16T11:00:00Z",
  },
  {
    id: "op_usr_liam_hayes",
    name: "Liam Hayes",
    email: "liam.hayes@example.com",
    phoneE164: "+442079460101",
    preferredLanguage: "en",
    role: "VENDOR",
    roles: ["VENDOR"],
    roleTitle: "Vendor Manager",
    team: "Vendor Ops",
    vendorId: "vnd_aerojet_99",
    status: "ACTIVE",
    permissionOverrides: [{ permission: "assignment.create", effect: "DENY" }],
    createdAt: "2026-01-15T09:00:00Z",
    updatedAt: "2026-11-18T14:00:00Z",
  },
  {
    id: "op_usr_james_whitaker",
    name: "James Whitaker",
    email: "james.whitaker@example.com",
    phoneE164: "+442079460102",
    preferredLanguage: "en",
    role: "ADMIN",
    roles: ["ADMIN"],
    roleTitle: "Finance Admin",
    team: "Finance",
    status: "ACTIVE",
    permissionOverrides: [
      { permission: "report.finance.view", effect: "ALLOW" },
      { permission: "vendor_payable.manage", effect: "ALLOW" },
      { permission: "pricing.manage", effect: "ALLOW" },
    ],
    createdAt: "2026-01-18T09:00:00Z",
    updatedAt: "2026-11-20T09:00:00Z",
  },
  {
    id: "op_usr_elena_petrova",
    name: "Elena Petrova",
    email: "elena.petrova@example.com",
    phoneE164: "+33142685502",
    preferredLanguage: "en",
    role: "CONCIERGE",
    roles: ["CONCIERGE"],
    roleTitle: "Trip Coordinator",
    team: "Operations",
    status: "SUSPENDED",
    permissionOverrides: [],
    createdAt: "2026-01-20T09:00:00Z",
    updatedAt: "2026-11-22T12:00:00Z",
  },
  // System Personas linked to active session authentication
  {
    id: "usr_super_01",
    name: "Victoria Vance",
    email: "victoria.vance@xtremeconcierge.internal",
    phoneE164: "+12125550100",
    preferredLanguage: "en",
    role: "SUPER_ADMIN",
    roles: ["SUPER_ADMIN"],
    roleTitle: "Super Admin",
    team: "Executive",
    status: "ACTIVE",
    permissionOverrides: [],
    createdAt: "2026-01-01T08:00:00Z",
    updatedAt: "2026-11-24T08:00:00Z",
  },
  {
    id: "usr_admin_01",
    name: "Marcus Reynolds",
    email: "marcus.reynolds@xtremeconcierge.internal",
    phoneE164: "+12125550110",
    preferredLanguage: "en",
    role: "ADMIN",
    roles: ["ADMIN"],
    roleTitle: "Operations & Fleet Admin",
    team: "Operations",
    status: "ACTIVE",
    permissionOverrides: [],
    createdAt: "2026-01-02T08:00:00Z",
    updatedAt: "2026-11-24T08:00:00Z",
  },
  {
    id: "usr_concierge_01",
    name: "Elena Rostova",
    email: "elena.rostova@xtremeconcierge.internal",
    phoneE164: "+33142685510",
    preferredLanguage: "fr",
    role: "CONCIERGE",
    roles: ["CONCIERGE"],
    roleTitle: "VIP Guest Experience",
    team: "Concierge",
    status: "ACTIVE",
    permissionOverrides: [],
    createdAt: "2026-01-03T08:00:00Z",
    updatedAt: "2026-11-24T08:00:00Z",
  },
  {
    id: "usr_vendor_01",
    name: "Arman K.",
    email: "ops@aerojet-partners.internal",
    phoneE164: "+12125550190",
    preferredLanguage: "en",
    role: "VENDOR",
    roles: ["VENDOR"],
    roleTitle: "AeroJet Aviation Ops",
    team: "Vendor Ops",
    vendorId: "vnd_aerojet_99",
    status: "ACTIVE",
    permissionOverrides: [],
    createdAt: "2026-01-04T08:00:00Z",
    updatedAt: "2026-11-24T08:00:00Z",
  },
  {
    id: "usr_vendor_02",
    name: "Claire Delacroix",
    email: "charters@cotedazur-marine.internal",
    phoneE164: "+33493550199",
    preferredLanguage: "fr",
    role: "VENDOR",
    roles: ["VENDOR"],
    roleTitle: "Riviera Maritime Ops",
    team: "Vendor Ops",
    vendorId: "vnd_azure_01",
    status: "ACTIVE",
    permissionOverrides: [],
    createdAt: "2026-01-05T08:00:00Z",
    updatedAt: "2026-11-24T08:00:00Z",
  },
];

export class OperationalUserRepository {
  private users: OperationalUserRecord[] = [];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.resetDefaults();
    registerOperationalIdentityLookup((actorId) => {
      const u = this.users.find((item) => item.id === actorId);
      if (!u) return undefined;
      return {
        status: u.status,
        roles: [...u.roles],
        permissionOverrides: structuredClone(u.permissionOverrides),
        vendorId: u.vendorId,
      };
    });
  }

  public resetDefaults(): void {
    this.users = structuredClone(INITIAL_OPERATIONAL_USERS);
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    for (const fn of this.listeners) {
      try {
        fn();
      } catch (err) {
        console.error("OperationalUserRepository listener error:", err);
      }
    }
  }

  private checkAccessDirectoryPermission(
    actor: AuthorizedActor | null | undefined,
  ): AuthorizedActor {
    if (!actor || !actor.role) {
      throw new UnauthorizedAccessDirectoryError("Authentication required: Actor context missing.");
    }
    if (!hasEffectivePermission(actor, "access.manage")) {
      throw new UnauthorizedAccessDirectoryError(
        `Actor "${actor.name || actor.role}" is not authorized to view or manage operational access directory. Permission "access.manage" required.`,
      );
    }
    return actor;
  }

  private enrichWithPermissions(user: OperationalUserRecord): OperationalUserWithPermissions {
    const effectivePermissions = evaluateEffectivePermissions({
      status: user.status,
      roles: user.roles,
      overrides: user.permissionOverrides,
    });
    const allowCount = user.permissionOverrides.filter((o) => o.effect === "ALLOW").length;
    const denyCount = user.permissionOverrides.filter((o) => o.effect === "DENY").length;
    return {
      ...structuredClone(user),
      effectivePermissions,
      allowCount,
      denyCount,
    };
  }

  public listOperationalUsers(
    actor: AuthorizedActor | null | undefined,
    filters: AccessDirectoryFilterOptions = {},
  ): { items: OperationalUserWithPermissions[]; total: number; page: number; pageSize: number } {
    this.checkAccessDirectoryPermission(actor);

    let result = this.users.map((u) => this.enrichWithPermissions(u));

    if (filters.role && filters.role !== "ALL") {
      const targetRole = filters.role;
      result = result.filter((u) => u.roles.includes(targetRole));
    }

    if (filters.status && filters.status !== "ALL") {
      result = result.filter((u) => u.status === filters.status);
    }

    if (filters.team && filters.team !== "ALL") {
      result = result.filter((u) => u.team === filters.team);
    }

    if (filters.overrideFilter && filters.overrideFilter !== "ALL") {
      if (filters.overrideFilter === "NONE") {
        result = result.filter((u) => u.allowCount === 0 && u.denyCount === 0);
      } else if (filters.overrideFilter === "HAS_ALLOW") {
        result = result.filter((u) => u.allowCount > 0);
      } else if (filters.overrideFilter === "HAS_DENY") {
        result = result.filter((u) => u.denyCount > 0);
      } else if (filters.overrideFilter === "ANY") {
        result = result.filter((u) => u.allowCount > 0 || u.denyCount > 0);
      }
    }

    if (filters.search?.trim()) {
      const q = filters.search.toLowerCase().trim();
      result = result.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.roleTitle.toLowerCase().includes(q) ||
          u.roles.some((r) => r.toLowerCase().includes(q)) ||
          u.team.toLowerCase().includes(q),
      );
    }

    if (filters.sortBy) {
      const dir = filters.sortOrder === "desc" ? -1 : 1;
      result.sort((a, b) => {
        if (filters.sortBy === "name") return a.name.localeCompare(b.name) * dir;
        if (filters.sortBy === "email") return a.email.localeCompare(b.email) * dir;
        if (filters.sortBy === "overrides") {
          return (a.allowCount + a.denyCount - (b.allowCount + b.denyCount)) * dir;
        }
        if (filters.sortBy === "permissions") {
          return (a.effectivePermissions.length - b.effectivePermissions.length) * dir;
        }
        return 0;
      });
    }

    const total = result.length;
    const pageSize = Math.max(1, filters.pageSize || 10);
    const page = Math.max(1, filters.page || 1);
    const paginated = result.slice((page - 1) * pageSize, page * pageSize);

    return { items: paginated, total, page, pageSize };
  }

  public getOperationalUserById(
    actor: AuthorizedActor | null | undefined,
    userId: string,
  ): OperationalUserWithPermissions | undefined {
    this.checkAccessDirectoryPermission(actor);
    const user = this.users.find((u) => u.id === userId);
    return user ? this.enrichWithPermissions(user) : undefined;
  }

  /**
   * Provisions an operational account (ALIGN-04: rejects CUSTOMER role structurally).
   * Note: In Batch 12, UI creation remains guarded for CC-ACC-02, while the repository enforces full validation.
   */
  public provisionOperationalUser(
    actor: AuthorizedActor | null | undefined,
    input: ProvisionOperationalUserInput,
  ): OperationalUserWithPermissions {
    this.checkAccessDirectoryPermission(actor);

    if (!input.name?.trim()) {
      throw new AccessDirectoryValidationError("Operational user name is required.");
    }
    if (!input.email?.trim() && !input.phoneE164?.trim()) {
      throw new AccessDirectoryValidationError(
        "At least one contact method (email or phone_e164) is required.",
      );
    }
    if (input.email?.trim()) {
      const emailLower = input.email.trim().toLowerCase();
      if (this.users.some((u) => u.email.toLowerCase() === emailLower)) {
        throw new AccessDirectoryValidationError(`Email "${input.email}" is already provisioned.`);
      }
    }
    if (!input.roles || input.roles.length === 0) {
      throw new AccessDirectoryValidationError("At least one operational role is required.");
    }
    for (const r of input.roles) {
      if (r === "CUSTOMER") {
        throw new AccessDirectoryValidationError(
          "CUSTOMER accounts cannot be provisioned via operational access provisioning (ALIGN-04).",
        );
      }
      if (!OPERATIONAL_ROLE_CODES.includes(r as OperationalRoleCode)) {
        throw new AccessDirectoryValidationError(`Unsupported operational role "${r}".`);
      }
    }

    const roles = input.roles as OperationalRoleCode[];
    const now = new Date().toISOString();
    const record: OperationalUserRecord = {
      id: `op_usr_${Date.now().toString(36)}`,
      name: input.name.trim(),
      email: input.email?.trim() || `${Date.now().toString(36)}@xtreme.internal`,
      phoneE164: input.phoneE164?.trim(),
      preferredLanguage: input.preferredLanguage === "fr" ? "fr" : "en",
      role: roles[0],
      roles,
      roleTitle: input.roleTitle?.trim() || roles[0],
      team: input.team || "Operations",
      vendorId: input.vendorId?.trim(),
      status: "ACTIVE",
      permissionOverrides: [],
      createdAt: now,
      updatedAt: now,
    };

    this.users.push(record);
    this.notify();
    return this.enrichWithPermissions(record);
  }

  public updatePermissionOverrides(
    actor: AuthorizedActor | null | undefined,
    userId: string,
    overrides: PermissionOverride[],
  ): OperationalUserWithPermissions {
    this.checkAccessDirectoryPermission(actor);

    const idx = this.users.findIndex((u) => u.id === userId);
    if (idx === -1) {
      throw new AccessDirectoryValidationError(`Operational user "${userId}" not found.`);
    }

    for (const ov of overrides) {
      if (!CANONICAL_PERMISSION_KEYS.includes(ov.permission)) {
        throw new AccessDirectoryValidationError(`Unknown permission key "${ov.permission}".`);
      }
      if (ov.effect !== "ALLOW" && ov.effect !== "DENY") {
        throw new AccessDirectoryValidationError(`Invalid override effect "${ov.effect}".`);
      }
    }

    const candidate = structuredClone(this.users[idx]);
    candidate.permissionOverrides = structuredClone(overrides);
    candidate.updatedAt = new Date().toISOString();
    this.users[idx] = candidate;
    this.notify();
    return this.enrichWithPermissions(candidate);
  }

  public updateUserStatus(
    actor: AuthorizedActor | null | undefined,
    userId: string,
    status: OperationalUserStatus,
  ): OperationalUserWithPermissions {
    this.checkAccessDirectoryPermission(actor);

    const idx = this.users.findIndex((u) => u.id === userId);
    if (idx === -1) {
      throw new AccessDirectoryValidationError(`Operational user "${userId}" not found.`);
    }

    if (status !== "ACTIVE" && status !== "SUSPENDED" && status !== "DISABLED") {
      throw new AccessDirectoryValidationError(`Invalid user status "${status}".`);
    }

    const candidate = structuredClone(this.users[idx]);
    candidate.status = status;
    candidate.updatedAt = new Date().toISOString();
    this.users[idx] = candidate;
    this.notify();
    return this.enrichWithPermissions(candidate);
  }
}

export const operationalUserRepository = new OperationalUserRepository();
