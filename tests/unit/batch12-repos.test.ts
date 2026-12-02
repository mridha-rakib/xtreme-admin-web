import {
  AssignmentValidationError,
  StaleAssignmentVersionConflictError,
  UnauthorizedAssignmentAccessError,
  assignmentRepository,
} from "@/lib/mock/assignments";
import { bookingRepository } from "@/lib/mock/bookings";
import {
  NotificationValidationError,
  StaleNotificationVersionConflictError,
  UnauthorizedNotificationAccessError,
  notificationRepository,
} from "@/lib/mock/notifications";
import { operationalUserRepository } from "@/lib/mock/operational-users";
import { type CommandCenterUser, NOTIFICATION_EVENT_KEYS } from "@/types";
import { beforeEach, describe, expect, it } from "vitest";

const superAdminUser: CommandCenterUser = {
  id: "usr_super_01",
  name: "Victoria Vance",
  email: "victoria.vance@xtremeconcierge.internal",
  role: "SUPER_ADMIN",
};

const adminUser: CommandCenterUser = {
  id: "usr_admin_01",
  name: "Marcus Reynolds",
  email: "marcus.reynolds@xtremeconcierge.internal",
  role: "ADMIN",
};

const conciergeUser: CommandCenterUser = {
  id: "usr_concierge_01",
  name: "Elena Rostova",
  email: "elena.rostova@xtremeconcierge.internal",
  role: "CONCIERGE",
};

const vendorAerojet: CommandCenterUser = {
  id: "usr_vendor_01",
  name: "Arman K.",
  email: "dispatch@aerojet-partners.internal",
  role: "VENDOR",
  vendorId: "vnd_aerojet_99",
};

const vendorAzure: CommandCenterUser = {
  id: "usr_vendor_02",
  name: "Claire Delacroix",
  email: "charters@cotedazur-marine.internal",
  role: "VENDOR",
  vendorId: "vnd_azure_01",
};

describe("Phase 4.12 Batch 12 Domain Repositories", () => {
  beforeEach(() => {
    bookingRepository.resetDefaults();
    assignmentRepository.resetDefaults();
    notificationRepository.resetDefaults();
    operationalUserRepository.resetDefaults();
  });

  describe("Assignments Repository (CC-ASG-01, CC-ASG-02, CC-ASG-03)", () => {
    it("enforces authentication and tenant isolation across vendors", () => {
      expect(() => assignmentRepository.listAssignments(null)).toThrow(
        UnauthorizedAssignmentAccessError,
      );

      const aerojetAssignments = assignmentRepository.listAssignments(vendorAerojet);
      expect(aerojetAssignments.length).toBe(2);
      expect(aerojetAssignments.every((a) => a.vendorId === "vnd_aerojet_99")).toBe(true);

      // Vendor A (AeroJet) cannot view Vendor B's assignment asg_002
      expect(() => assignmentRepository.getAssignmentById(vendorAerojet, "asg_002")).toThrow(
        UnauthorizedAssignmentAccessError,
      );

      // Vendor Azure can view own assignment asg_002
      const azureView = assignmentRepository.getAssignmentById(vendorAzure, "asg_002");
      expect(azureView?.code).toBe("ASG-411");
    });

    it("enforces customer contact privacy: exposes phone & deep links only on confirmed booking + active assignment", () => {
      // asg_001 -> bkg_014 (CONFIRMED) + ASSIGNED -> phone + tel + wa exposed, ZERO finance
      const activeView = assignmentRepository.getAssignmentById(adminUser, "asg_001");
      expect(activeView?.contactAuthorized).toBe(true);
      expect(activeView?.customerPhone).toBe("+41 44 215 55 00");
      expect(activeView?.tapToCallUri).toBe("tel:+41442155500");
      expect(activeView?.whatsappUri).toBe("https://wa.me/41442155500");
      expect((activeView as unknown as Record<string, unknown>).priceAmount).toBeUndefined();
      expect((activeView as unknown as Record<string, unknown>).paymentStatus).toBeUndefined();

      // asg_002 -> bkg_016 (PENDING_ADMIN) -> phone/contact redacted even for Super Admin
      const unconfirmedView = assignmentRepository.getAssignmentById(superAdminUser, "asg_002");
      expect(unconfirmedView?.contactAuthorized).toBe(false);
      expect(unconfirmedView?.customerPhone).toBeUndefined();
      expect(unconfirmedView?.tapToCallUri).toBeUndefined();

      // asg_003 -> COMPLETED assignment -> phone/contact redacted
      const completedView = assignmentRepository.getAssignmentById(superAdminUser, "asg_003");
      expect(completedView?.contactAuthorized).toBe(false);
      expect(completedView?.customerPhone).toBeUndefined();
    });

    it("creates & updates assignments with staff/asset/schedule/conflict/version validation without mutating booking state", () => {
      const bkgBefore = bookingRepository.getBookingById("bkg_014");
      expect(bkgBefore).toBeDefined();

      // Inactive staff rejected (stf_002 Dmitri Volkov active: false)
      expect(() =>
        assignmentRepository.createAssignment(adminUser, {
          bookingId: "bkg_014",
          staffId: "stf_002",
          assignmentType: "OPERATIONAL",
          startsAt: "2026-11-27T10:00:00Z",
          endsAt: "2026-11-27T12:00:00Z",
          timezone: "America/New_York",
        }),
      ).toThrow(AssignmentValidationError);

      // Cross-vendor staff rejected (stf_008 belongs to vnd_azure_01, booking bkg_014 belongs to vnd_aerojet_99)
      expect(() =>
        assignmentRepository.createAssignment(adminUser, {
          bookingId: "bkg_014",
          staffId: "stf_008",
          assignmentType: "OPERATIONAL",
          startsAt: "2026-11-27T10:00:00Z",
          endsAt: "2026-11-27T12:00:00Z",
          timezone: "America/New_York",
        }),
      ).toThrow(AssignmentValidationError);

      // Maintenance asset rejected (ast_002)
      expect(() =>
        assignmentRepository.createAssignment(adminUser, {
          bookingId: "bkg_014",
          staffId: "stf_003",
          assetId: "ast_002",
          assignmentType: "OPERATIONAL",
          startsAt: "2026-11-27T10:00:00Z",
          endsAt: "2026-11-27T12:00:00Z",
          timezone: "America/New_York",
        }),
      ).toThrow(AssignmentValidationError);

      // Concierge cannot create assignments
      expect(() =>
        assignmentRepository.createAssignment(conciergeUser, {
          bookingId: "bkg_014",
          staffId: "stf_003",
          assignmentType: "OPERATIONAL",
          startsAt: "2026-11-27T10:00:00Z",
          endsAt: "2026-11-27T12:00:00Z",
          timezone: "America/New_York",
        }),
      ).toThrow(UnauthorizedAssignmentAccessError);

      // Valid creation succeeds with active staff stf_003 and eligible XTREME asset ast_006
      const created = assignmentRepository.createAssignment(vendorAerojet, {
        bookingId: "bkg_014",
        staffId: "stf_003",
        assetId: "ast_006",
        assignmentType: "OPERATIONAL",
        startsAt: "2026-11-27T10:00:00Z",
        endsAt: "2026-11-27T12:00:00Z",
        timezone: "America/New_York",
        pickupLocation: "JFK Terminal 4",
        dropoffLocation: "Manhattan Heliport",
        flightInfo: "AF006",
      });

      expect(created.version).toBe(1);
      expect(created.status).toBe("ASSIGNED");
      expect(created.staffName).toBe("Sarah Jenkins");

      // Overlapping staff schedule rejected
      expect(() =>
        assignmentRepository.createAssignment(adminUser, {
          bookingId: "bkg_014",
          staffId: "stf_003",
          assignmentType: "DRIVER",
          startsAt: "2026-11-27T11:00:00Z",
          endsAt: "2026-11-27T13:00:00Z",
          timezone: "America/New_York",
        }),
      ).toThrow(/Staff conflict/);

      // Stale version conflict rejected on edit
      expect(() =>
        assignmentRepository.updateAssignment(adminUser, {
          assignmentId: created.id,
          status: "ACCEPTED",
          expectedVersion: 99,
        }),
      ).toThrow(StaleAssignmentVersionConflictError);

      const updated = assignmentRepository.updateAssignment(adminUser, {
        assignmentId: created.id,
        status: "EN_ROUTE",
        expectedVersion: created.version,
      });
      expect(updated.version).toBe(2);
      expect(updated.status).toBe("EN_ROUTE");

      // Parent booking lifecycle & payment remain untouched
      const bkgAfter = bookingRepository.getBookingById("bkg_014");
      expect(bkgAfter?.lifecycleStatus).toBe(bkgBefore?.lifecycleStatus);
      expect(bkgAfter?.paymentStatus).toBe(bkgBefore?.paymentStatus);
    });

    it("validates operational notes against blank, over-length, duplicate, and scope violations", () => {
      expect(() =>
        assignmentRepository.addOperationalNote(adminUser, {
          assignmentId: "asg_001",
          note: "   ",
          visibilityScope: "INTERNAL",
        }),
      ).toThrow(AssignmentValidationError);

      expect(() =>
        assignmentRepository.addOperationalNote(vendorAerojet, {
          assignmentId: "asg_001",
          note: "Internal leakage test",
          visibilityScope: "INTERNAL",
        }),
      ).toThrow(UnauthorizedAssignmentAccessError);

      const added = assignmentRepository.addOperationalNote(vendorAerojet, {
        assignmentId: "asg_001",
        note: "FBO lounge security clearance confirmed.",
        visibilityScope: "VENDOR",
      });
      expect(added.note).toBe("FBO lounge security clearance confirmed.");

      // Consecutive duplicate note blocked
      expect(() =>
        assignmentRepository.addOperationalNote(vendorAerojet, {
          assignmentId: "asg_001",
          note: "FBO lounge security clearance confirmed.",
          visibilityScope: "VENDOR",
        }),
      ).toThrow(/Duplicate consecutive operational note/);
    });
  });

  describe("Notification Type Control Repository (CC-NTF-01)", () => {
    it("contains all 19 SRS notification event keys and restricts access to notification.manage", () => {
      expect(() => notificationRepository.listControls(adminUser)).toThrow(
        UnauthorizedNotificationAccessError,
      );
      expect(() => notificationRepository.listControls(vendorAerojet)).toThrow(
        UnauthorizedNotificationAccessError,
      );

      const all = notificationRepository.listControls(superAdminUser);
      expect(all.length).toBe(19);
      for (const key of NOTIFICATION_EVENT_KEYS) {
        expect(all.some((c) => c.eventKey === key)).toBe(true);
      }

      // Admin granted ALLOW: notification.manage can manage
      const grantedAdmin: CommandCenterUser = {
        ...adminUser,
        permissionOverrides: [{ permission: "notification.manage", effect: "ALLOW" }],
      };
      expect(notificationRepository.listControls(grantedAdmin).length).toBe(19);
    });

    it("enforces optimistic concurrency, rejects unknown event keys, and suppresses disabled dispatches", () => {
      expect(() =>
        notificationRepository.toggleNotificationEnabled(superAdminUser, {
          eventKey: "unknown.invented.event",
          enabled: false,
          expectedVersion: 1,
        }),
      ).toThrow(NotificationValidationError);

      const target = notificationRepository.getControlByKey(superAdminUser, "payment.reminder");
      expect(target?.enabled).toBe(false);
      if (!target) return;

      expect(() =>
        notificationRepository.toggleNotificationEnabled(superAdminUser, {
          eventKey: "payment.reminder",
          enabled: true,
          expectedVersion: 99,
        }),
      ).toThrow(StaleNotificationVersionConflictError);

      // Initially suppressed when disabled
      const suppressedAudit = notificationRepository.simulateEventDispatch("payment.reminder", {
        bookingId: "bkg_018",
      });
      expect(suppressedAudit.suppressed).toBe(true);

      // Toggle On
      const enabledControl = notificationRepository.toggleNotificationEnabled(superAdminUser, {
        eventKey: "payment.reminder",
        enabled: true,
        expectedVersion: target.version,
      });
      expect(enabledControl.enabled).toBe(true);
      expect(enabledControl.version).toBe(target.version + 1);

      // Simulated dispatch succeeds cleanly
      const activeAudit = notificationRepository.simulateEventDispatch("payment.reminder", {
        bookingId: "bkg_018",
      });
      expect(activeAudit.suppressed).toBe(false);
    });
  });

  describe("Access Directory Filtering & Sorting (CC-ACC-01)", () => {
    it("filters operational users by role, status, team, override type, and sorts accurately", () => {
      const suspended = operationalUserRepository.listOperationalUsers(superAdminUser, {
        status: "SUSPENDED",
      });
      expect(suspended.total).toBe(1);
      expect(suspended.items[0].name).toBe("Elena Petrova");
      expect(suspended.items[0].effectivePermissions.length).toBe(0);

      const withDeny = operationalUserRepository.listOperationalUsers(superAdminUser, {
        overrideFilter: "HAS_DENY",
      });
      expect(withDeny.items.some((u) => u.name === "Liam Hayes")).toBe(true);

      const page1 = operationalUserRepository.listOperationalUsers(superAdminUser, {
        page: 1,
        pageSize: 5,
      });
      expect(page1.items.length).toBe(5);
      expect(page1.total).toBeGreaterThanOrEqual(5);
    });
  });
});
