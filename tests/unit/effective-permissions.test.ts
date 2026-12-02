import { UnauthorizedGeographyAccessError, geographyRepository } from "@/lib/mock/geography";
import {
  AccessDirectoryValidationError,
  UnauthorizedAccessDirectoryError,
  operationalUserRepository,
} from "@/lib/mock/operational-users";
import { UnauthorizedRefundRoleError, paymentRepository } from "@/lib/mock/payments";
import {
  UnauthorizedPayableAccessError,
  vendorPayableRepository,
} from "@/lib/mock/vendor-payables";
import {
  ROLE_CANONICAL_PERMISSIONS,
  evaluateEffectivePermissions,
  hasEffectivePermission,
  resolveActorEffectivePermissions,
} from "@/lib/permissions";
import { CANONICAL_PERMISSION_KEYS, type CommandCenterUser } from "@/types";
import { beforeEach, describe, expect, it } from "vitest";

const superAdminUser: CommandCenterUser = {
  id: "usr_super_01",
  email: "v.vance@xtreme.concierge",
  name: "Victoria Vance",
  role: "SUPER_ADMIN",
};

const adminUser: CommandCenterUser = {
  id: "usr_admin_01",
  email: "m.reynolds@xtreme.concierge",
  name: "Marcus Reynolds",
  role: "ADMIN",
};

describe("Canonical Effective Permission Evaluator & Operational User Provisioning", () => {
  beforeEach(() => {
    operationalUserRepository.resetDefaults();
    geographyRepository.reset();
    vendorPayableRepository.resetDefaults();
    paymentRepository.resetDefaults();
  });

  it("evaluates role-default permissions and restricts Admin from Super Admin keys by default", () => {
    const superPerms = evaluateEffectivePermissions({
      status: "ACTIVE",
      roles: ["SUPER_ADMIN"],
    });
    expect(superPerms.length).toBe(CANONICAL_PERMISSION_KEYS.length);

    const adminPerms = evaluateEffectivePermissions({
      status: "ACTIVE",
      roles: ["ADMIN"],
    });
    expect(adminPerms.length).toBe(ROLE_CANONICAL_PERMISSIONS.ADMIN.length);
    expect(adminPerms).toContain("catalog.manage");
    expect(adminPerms).not.toContain("access.manage");
    expect(adminPerms).not.toContain("geography.manage");
    expect(adminPerms).not.toContain("notification.manage");
    expect(adminPerms).not.toContain("catalog.manage_fields");
    expect(adminPerms).not.toContain("report.finance.view");
    expect(adminPerms).not.toContain("vendor_payable.manage");
    expect(adminPerms).not.toContain("fx.override");
  });

  it("applies ALLOW overrides, enforces DENY precedence over role defaults and ALLOW conflicts", () => {
    const perms = evaluateEffectivePermissions({
      status: "ACTIVE",
      roles: ["ADMIN"],
      overrides: [
        { permission: "geography.manage", effect: "ALLOW" },
        { permission: "refund.create", effect: "DENY" }, // revokes ADMIN default
        { permission: "notification.manage", effect: "ALLOW" },
        { permission: "notification.manage", effect: "DENY" }, // conflict -> DENY wins
      ],
    });

    expect(perms).toContain("geography.manage");
    expect(perms).not.toContain("refund.create");
    expect(perms).not.toContain("notification.manage");

    const grantedAdmin: CommandCenterUser = {
      ...adminUser,
      permissionOverrides: [{ permission: "geography.manage", effect: "ALLOW" }],
    };
    expect(hasEffectivePermission(grantedAdmin, "geography.manage")).toBe(true);

    const deniedRefundAdmin: CommandCenterUser = {
      ...adminUser,
      permissionOverrides: [{ permission: "refund.create", effect: "DENY" }],
    };
    expect(() =>
      paymentRepository.initiateRefund(
        {
          paymentId: "pmt_018_1",
          amount: 25,
          reason: "Denied override check",
          requestedByRole: "ADMIN",
        },
        deniedRefundAdmin,
      ),
    ).toThrow(UnauthorizedRefundRoleError);
  });

  it("fails closed for SUSPENDED accounts, unknown roles, and CUSTOMER role", () => {
    expect(
      evaluateEffectivePermissions({
        status: "SUSPENDED",
        roles: ["SUPER_ADMIN"],
        overrides: [{ permission: "access.manage", effect: "ALLOW" }],
      }),
    ).toEqual([]);

    expect(
      evaluateEffectivePermissions({
        status: "ACTIVE",
        roles: ["CUSTOMER"],
      }),
    ).toEqual([]);

    // Persisted suspended user in directory (Elena Petrova) fails closed even if caller passes ADMIN role
    const suspendedElena: CommandCenterUser = {
      id: "op_usr_elena_petrova",
      email: "elena.petrova@example.com",
      name: "Elena Petrova",
      role: "ADMIN",
    };
    expect(resolveActorEffectivePermissions(suspendedElena)).toEqual([]);
  });

  it("enforces operational user provisioning rules and rejects CUSTOMER role assignment", () => {
    expect(() => operationalUserRepository.listOperationalUsers(adminUser)).toThrow(
      UnauthorizedAccessDirectoryError,
    );

    const directory = operationalUserRepository.listOperationalUsers(superAdminUser);
    expect(directory.items.length).toBeGreaterThanOrEqual(5);

    const marcus = directory.items.find((u) => u.id === "op_usr_marcus_chen");
    expect(marcus?.effectivePermissions.length).toBe(16);

    const james = directory.items.find((u) => u.id === "op_usr_james_whitaker");
    expect(james?.effectivePermissions.length).toBe(19); // 16 ADMIN + 3 ALLOW overrides

    const liam = directory.items.find((u) => u.id === "op_usr_liam_hayes");
    expect(liam?.effectivePermissions.length).toBe(3); // 4 VENDOR - 1 DENY override

    expect(() =>
      operationalUserRepository.provisionOperationalUser(superAdminUser, {
        name: "Invalid Customer Account",
        email: "cust@example.com",
        preferredLanguage: "en",
        roles: ["CUSTOMER" as unknown as "STAFF"],
      }),
    ).toThrow(AccessDirectoryValidationError);
  });

  it("enforces UI-API-02 restriction on vendorPayables when caller lacks report.finance.view and scoping filters", () => {
    // Admin without report.finance.view or vendor_payable.manage is denied
    expect(() => vendorPayableRepository.listPayables(adminUser)).toThrow(
      UnauthorizedPayableAccessError,
    );

    // Admin with vendor_payable.manage ONLY must supply vendorId or bookingId scope
    const payableAdmin: CommandCenterUser = {
      ...adminUser,
      permissionOverrides: [{ permission: "vendor_payable.manage", effect: "ALLOW" }],
    };
    expect(() => vendorPayableRepository.listPayables(payableAdmin)).toThrow(
      UnauthorizedPayableAccessError,
    );

    const scoped = vendorPayableRepository.listPayables(payableAdmin, { vendorId: "vnd_005" });
    expect(scoped.length).toBeGreaterThan(0);
    expect(scoped.every((p) => p.vendorId === "vnd_005")).toBe(true);
  });

  it("denies geography mutations for plain ADMIN without explicit geography.manage override", () => {
    expect(() => geographyRepository.listCountries(adminUser)).toThrow(
      UnauthorizedGeographyAccessError,
    );
  });
});
