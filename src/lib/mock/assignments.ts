import { assetAllocationService } from "@/lib/mock/allocation";
import { assetRepository } from "@/lib/mock/assets";
import { bookingRepository, getVendorIdForBooking } from "@/lib/mock/bookings";
import { customerRepository } from "@/lib/mock/customers";
import { vendorStaffRepository } from "@/lib/mock/vendor-staff";
import { hasEffectivePermission } from "@/lib/permissions/effective-permissions";
import {
  APPROVED_ASSIGNMENT_STATUSES,
  APPROVED_ASSIGNMENT_TYPES,
  APPROVED_NOTE_VISIBILITY_SCOPES,
  type AddAssignmentNoteInput,
  type Assignment,
  type AssignmentFilterOptions,
  type AssignmentStatus,
  type AssignmentView,
  type AuthorizedActor,
  type CreateAssignmentInput,
  type OperationalNote,
  type UpdateAssignmentInput,
} from "@/types";

export class AssignmentValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AssignmentValidationError";
  }
}

export class UnauthorizedAssignmentAccessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnauthorizedAssignmentAccessError";
  }
}

export class StaleAssignmentVersionConflictError extends Error {
  constructor(expected: number, actual: number) {
    super(
      `Stale assignment version conflict (409): Expected version ${expected}, but authoritative record is at version ${actual}. Please reload before saving.`,
    );
    this.name = "StaleAssignmentVersionConflictError";
  }
}

const SYSTEM_READ_ACTOR: AuthorizedActor = {
  id: "__system_assignment_resolver__",
  name: "System Assignment Verifier",
  role: "SUPER_ADMIN",
  status: "ACTIVE",
};

const ACTIVE_CONTACT_ELIGIBLE_BOOKING_STATES = new Set(["CONFIRMED", "IN_PROGRESS"]);
const ACTIVE_ASSIGNMENT_STATES = new Set<AssignmentStatus>([
  "ASSIGNED",
  "ACCEPTED",
  "EN_ROUTE",
  "ARRIVED",
  "IN_PROGRESS",
]);

function isValidIanaTimezone(tz: string): boolean {
  if (!tz || !tz.trim()) return false;
  const trimmed = tz.trim();
  if (trimmed !== "UTC" && !trimmed.includes("/")) return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: trimmed });
    return true;
  } catch {
    return false;
  }
}

function formatScheduleDisplay(startsAt: string, timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(startsAt));
  } catch {
    return startsAt;
  }
}

export const INITIAL_ASSIGNMENTS: Assignment[] = [
  {
    id: "asg_001",
    code: "ASG-410",
    bookingId: "bkg_014",
    bookingReference: "XC-261124-014",
    vendorId: "vnd_aerojet_99",
    serviceId: "srv_vip_meet",
    serviceName: "VIP Airport Meet & Greet",
    staffId: "stf_005",
    staffName: "Elena Rostova",
    staffRoleLabel: "Security Escort · OPERATIONAL",
    assetId: "ast_001",
    assetName: "Cessna Citation Latitude",
    assetCode: "AST-AJ-01",
    assignmentType: "OPERATIONAL",
    status: "ASSIGNED",
    startsAt: "2026-11-26T14:00:00Z",
    endsAt: "2026-11-26T17:00:00Z",
    scheduleDisplay: "Nov 26 · 14:00",
    timezone: "America/New_York",
    pickupLocation: "Teterboro FBO Hangar 4",
    dropoffLocation: "Aman New York, 5th Ave",
    flightInfo: "N789XC",
    customerId: "cus_005",
    customerName: "Charlotte Vance",
    notes: [
      {
        id: "anote_001",
        assignmentId: "asg_001",
        authorId: "usr_admin_01",
        authorName: "Marcus Reynolds",
        authorRole: "ADMIN",
        note: "VIP customs fast-track badge cleared for tarmac Gate B.",
        visibilityScope: "ASSIGNED_STAFF",
        createdAt: "2026-11-23T15:30:00Z",
      },
    ],
    version: 1,
    createdAt: "2026-11-23T15:00:00Z",
    updatedAt: "2026-11-23T15:30:00Z",
  },
  {
    id: "asg_002",
    code: "ASG-411",
    bookingId: "bkg_016",
    bookingReference: "XC-261124-016",
    vendorId: "vnd_azure_01",
    serviceId: "srv_yacht",
    serviceName: "Yacht Charter · Hudson",
    staffId: "stf_008",
    staffName: "Claire Delacroix",
    staffRoleLabel: "Marine Coordinator · OPERATIONAL",
    assetId: "ast_003",
    assetName: "Sunseeker Predator 74",
    assetCode: "AST-CY-01",
    assignmentType: "OPERATIONAL",
    status: "ASSIGNED",
    startsAt: "2026-11-25T10:00:00Z",
    endsAt: "2026-11-25T14:00:00Z",
    scheduleDisplay: "Nov 25 · 10:00",
    timezone: "America/New_York",
    pickupLocation: "Chelsea Piers Pier 59",
    dropoffLocation: "Chelsea Piers Pier 59",
    customerId: "cus_003",
    customerName: "Sophia Reed",
    notes: [],
    version: 1,
    createdAt: "2026-11-23T10:15:00Z",
    updatedAt: "2026-11-23T10:15:00Z",
  },
  {
    id: "asg_003",
    code: "ASG-412",
    bookingId: "bkg_014",
    bookingReference: "XC-261124-014",
    vendorId: "vnd_aerojet_99",
    serviceId: "srv_vip_meet",
    serviceName: "VIP Airport Meet & Greet",
    staffId: "stf_006",
    staffName: "Alexander Wright",
    staffRoleLabel: "Lead Pilot · DRIVER",
    assetId: "ast_005",
    assetName: "Mercedes-Maybach S680",
    assetCode: "AST-XT-01",
    assignmentType: "DRIVER",
    status: "COMPLETED",
    startsAt: "2026-11-24T09:00:00Z",
    endsAt: "2026-11-24T11:00:00Z",
    scheduleDisplay: "Nov 24 · 09:00",
    timezone: "America/New_York",
    pickupLocation: "Manhattan Heliport",
    dropoffLocation: "Teterboro Airport (TEB)",
    flightInfo: "N789XC",
    customerId: "cus_005",
    customerName: "Charlotte Vance",
    notes: [],
    version: 2,
    createdAt: "2026-11-21T09:00:00Z",
    updatedAt: "2026-11-24T11:10:00Z",
  },
];

export class AssignmentRepository {
  private assignments: Assignment[] = [];
  private listeners: Set<() => void> = new Set();
  private nextSequence = 413;

  constructor() {
    this.resetDefaults();
  }

  public resetDefaults(): void {
    this.assignments = structuredClone(INITIAL_ASSIGNMENTS);
    this.nextSequence = 413;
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
        console.error("AssignmentRepository listener error:", err);
      }
    }
  }

  private requireActiveActor(actor: AuthorizedActor | null | undefined): AuthorizedActor {
    if (!actor || !actor.role || actor.status === "SUSPENDED") {
      throw new UnauthorizedAssignmentAccessError(
        "Authentication required: Active actor context missing or suspended.",
      );
    }
    if ((actor.role as string) === "CUSTOMER") {
      throw new UnauthorizedAssignmentAccessError(
        "Customers cannot access internal operational assignments.",
      );
    }
    return actor;
  }

  private ensureCanViewAssignment(actor: AuthorizedActor, assignment: Assignment): void {
    const roleStr = actor.role as string;
    if (roleStr === "VENDOR") {
      if (!actor.vendorId) {
        throw new UnauthorizedAssignmentAccessError(
          "Vendor actor has no associated vendor organization membership.",
        );
      }
      if (assignment.vendorId.toLowerCase() !== actor.vendorId.toLowerCase()) {
        throw new UnauthorizedAssignmentAccessError(
          "Unauthorized: Vendor cannot inspect assignments belonging to another organization.",
        );
      }
      return;
    }

    if (roleStr === "DRIVER" || roleStr === "STAFF") {
      if (actor.id !== assignment.staffId) {
        throw new UnauthorizedAssignmentAccessError(
          "Unauthorized: Field staff may only view their own active assignments.",
        );
      }
      return;
    }

    if (
      roleStr !== "SUPER_ADMIN" &&
      roleStr !== "ADMIN" &&
      roleStr !== "CONCIERGE" &&
      !hasEffectivePermission(actor, "assignment.manage") &&
      !hasEffectivePermission(actor, "assignment.create")
    ) {
      throw new UnauthorizedAssignmentAccessError(
        `Role "${actor.role}" is not permitted to inspect operational assignments.`,
      );
    }
  }

  /**
   * Projects an assignment record with strict customer contact privacy and zero booking finance leakage.
   */
  private projectAssignmentView(assignment: Assignment, actor: AuthorizedActor): AssignmentView {
    const clone = structuredClone(assignment);
    const booking = bookingRepository.getBookingById(clone.bookingId);
    const bookingConfirmed =
      booking !== undefined && ACTIVE_CONTACT_ELIGIBLE_BOOKING_STATES.has(booking.lifecycleStatus);
    const assignmentActive = ACTIVE_ASSIGNMENT_STATES.has(clone.status);

    const roleStr = actor.role as string;
    const callerMaySeeContact =
      roleStr === "SUPER_ADMIN" ||
      roleStr === "ADMIN" ||
      roleStr === "CONCIERGE" ||
      (roleStr === "VENDOR" &&
        Boolean(actor.vendorId) &&
        actor.vendorId?.toLowerCase() === clone.vendorId.toLowerCase() &&
        (hasEffectivePermission(actor, "assignment.manage") ||
          hasEffectivePermission(actor, "assignment.create"))) ||
      ((roleStr === "DRIVER" || roleStr === "STAFF") && actor.id === clone.staffId);

    const customer = customerRepository.getCustomerById(clone.customerId);
    const rawPhone = customer?.phone?.trim();

    if (callerMaySeeContact && bookingConfirmed && assignmentActive && rawPhone) {
      const normalized = rawPhone.replace(/[^\d+]/g, "");
      const waDigits = normalized.replace(/^\+/, "");
      return {
        ...clone,
        customerPhone: rawPhone,
        tapToCallUri: `tel:${normalized}`,
        whatsappUri: `https://wa.me/${waDigits}`,
        contactAuthorized: true,
      };
    }

    let contactRestrictedReason =
      "Customer contact actions are withheld until operationally authorized.";
    if (!bookingConfirmed) {
      contactRestrictedReason = `Customer phone & contact actions withheld: Booking is "${booking?.lifecycleStatus || "UNKNOWN"}" (requires CONFIRMED or IN_PROGRESS).`;
    } else if (!assignmentActive) {
      contactRestrictedReason = `Customer phone & contact actions redacted: Assignment status is "${clone.status}".`;
    } else if (!callerMaySeeContact) {
      contactRestrictedReason =
        "Customer phone & contact actions withheld under role/permission policy.";
    }

    return {
      ...clone,
      contactAuthorized: false,
      contactRestrictedReason,
    };
  }

  public listAssignments(
    actor: AuthorizedActor | null | undefined,
    filters: AssignmentFilterOptions = {},
  ): AssignmentView[] {
    const authActor = this.requireActiveActor(actor);
    const roleStr = authActor.role as string;

    if (roleStr === "VENDOR" && !authActor.vendorId) {
      throw new UnauthorizedAssignmentAccessError(
        "Vendor actor has no associated vendor organization membership.",
      );
    }

    return this.assignments
      .filter((a) => {
        if (roleStr === "VENDOR") {
          if (a.vendorId.toLowerCase() !== authActor.vendorId?.toLowerCase()) return false;
        } else if (roleStr === "DRIVER" || roleStr === "STAFF") {
          if (a.staffId !== authActor.id) return false;
        } else if (
          roleStr !== "SUPER_ADMIN" &&
          roleStr !== "ADMIN" &&
          roleStr !== "CONCIERGE" &&
          !hasEffectivePermission(authActor, "assignment.manage") &&
          !hasEffectivePermission(authActor, "assignment.create")
        ) {
          throw new UnauthorizedAssignmentAccessError(
            `Role "${authActor.role}" cannot list assignments.`,
          );
        }

        if (filters.vendorId && a.vendorId.toLowerCase() !== filters.vendorId.toLowerCase()) {
          return false;
        }
        if (filters.bookingId && a.bookingId !== filters.bookingId) {
          return false;
        }
        if (filters.staffId && a.staffId !== filters.staffId) {
          return false;
        }
        if (filters.status && filters.status !== "ALL" && a.status !== filters.status) {
          return false;
        }
        if (
          filters.assignmentType &&
          filters.assignmentType !== "ALL" &&
          a.assignmentType !== filters.assignmentType
        ) {
          return false;
        }
        if (filters.search?.trim()) {
          const q = filters.search.toLowerCase().trim();
          const matchCode = a.code.toLowerCase().includes(q);
          const matchBkg = a.bookingReference.toLowerCase().includes(q);
          const matchStaff = a.staffName.toLowerCase().includes(q);
          const matchAsset = (a.assetName || "").toLowerCase().includes(q);
          const matchCust = a.customerName.toLowerCase().includes(q);
          if (!matchCode && !matchBkg && !matchStaff && !matchAsset && !matchCust) return false;
        }
        return true;
      })
      .sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt))
      .map((a) => this.projectAssignmentView(a, authActor));
  }

  public getAssignmentById(
    actor: AuthorizedActor | null | undefined,
    assignmentId: string,
  ): AssignmentView | undefined {
    const authActor = this.requireActiveActor(actor);
    const found = this.assignments.find((a) => a.id === assignmentId);
    if (!found) return undefined;
    this.ensureCanViewAssignment(authActor, found);
    return this.projectAssignmentView(found, authActor);
  }

  private validateAndResolveDependencies(
    actor: AuthorizedActor,
    params: {
      bookingId: string;
      staffId: string;
      assetId?: string | null;
      assignmentType: string;
      startsAt: string;
      endsAt: string;
      timezone: string;
      excludeAssignmentId?: string;
    },
  ) {
    const booking = bookingRepository.getBookingById(params.bookingId);
    if (!booking) {
      throw new AssignmentValidationError(`Booking "${params.bookingId}" was not found.`);
    }

    if (
      booking.lifecycleStatus === "CANCELLED" ||
      booking.lifecycleStatus === "REJECTED" ||
      booking.lifecycleStatus === "DRAFT"
    ) {
      throw new AssignmentValidationError(
        `Cannot assign operational staff to booking in "${booking.lifecycleStatus}" status.`,
      );
    }

    const bookingVendorId = getVendorIdForBooking(booking);
    if (!bookingVendorId) {
      throw new AssignmentValidationError(
        `Booking "${booking.reference}" has no authoritative vendor organization relationship.`,
      );
    }

    if (actor.role === "VENDOR") {
      if (!actor.vendorId || actor.vendorId.toLowerCase() !== bookingVendorId.toLowerCase()) {
        throw new UnauthorizedAssignmentAccessError(
          "Unauthorized: Vendor cannot create or edit assignments for another vendor's booking.",
        );
      }
    }

    if (
      !APPROVED_ASSIGNMENT_TYPES.includes(params.assignmentType as Assignment["assignmentType"])
    ) {
      throw new AssignmentValidationError(
        `Invalid assignmentType "${params.assignmentType}". Expected DRIVER or OPERATIONAL.`,
      );
    }

    const allStaff = vendorStaffRepository.listStaff(SYSTEM_READ_ACTOR);
    const staff = allStaff.find((s) => s.id === params.staffId);
    if (!staff) {
      throw new AssignmentValidationError(`Target staff user "${params.staffId}" was not found.`);
    }
    if (!staff.active) {
      throw new AssignmentValidationError(
        `Target staff user "${staff.name}" is INACTIVE and cannot receive operational assignments.`,
      );
    }
    if (staff.vendorId.toLowerCase() !== bookingVendorId.toLowerCase()) {
      throw new AssignmentValidationError(
        `Staff user "${staff.name}" belongs to vendor "${staff.vendorId}" and cannot be assigned to booking "${booking.reference}" (${bookingVendorId}).`,
      );
    }

    if (actor.role === "VENDOR" && actor.vendorId) {
      if (staff.vendorId.toLowerCase() !== actor.vendorId.toLowerCase()) {
        throw new UnauthorizedAssignmentAccessError(
          "Unauthorized: Vendor cannot assign staff belonging to another organization.",
        );
      }
    }

    if (!isValidIanaTimezone(params.timezone)) {
      throw new AssignmentValidationError(
        `Invalid IANA timezone "${params.timezone}". Expected e.g. "America/New_York" or "Europe/Paris".`,
      );
    }

    const startMs = Date.parse(params.startsAt);
    const endMs = Date.parse(params.endsAt);
    if (Number.isNaN(startMs) || Number.isNaN(endMs) || startMs >= endMs) {
      throw new AssignmentValidationError(
        "Valid assignment schedule is required with start time strictly before end time.",
      );
    }

    // Staff overlap conflict guard
    const staffConflict = this.assignments.find((existing) => {
      if (params.excludeAssignmentId && existing.id === params.excludeAssignmentId) return false;
      if (existing.staffId !== staff.id) return false;
      if (existing.status === "COMPLETED" || existing.status === "UNABLE_TO_COMPLETE") return false;
      const exStart = Date.parse(existing.startsAt);
      const exEnd = Date.parse(existing.endsAt);
      return startMs < exEnd && endMs > exStart;
    });
    if (staffConflict) {
      throw new AssignmentValidationError(
        `Staff conflict: "${staff.name}" is already assigned (${staffConflict.code}) during this time window.`,
      );
    }

    let resolvedAsset:
      | {
          id: string;
          name: string;
          code: string;
        }
      | undefined;

    if (params.assetId?.trim()) {
      const asset = assetRepository.getAssetById(SYSTEM_READ_ACTOR, params.assetId.trim());
      if (!asset) {
        throw new AssignmentValidationError(`Selected asset "${params.assetId}" was not found.`);
      }
      if (asset.status !== "ACTIVE") {
        throw new AssignmentValidationError(
          `Asset "${asset.name}" (${asset.code}) is currently "${asset.status}" and unavailable for assignment.`,
        );
      }
      if (
        asset.ownerType === "VENDOR" &&
        (!asset.vendorId || asset.vendorId.toLowerCase() !== bookingVendorId.toLowerCase())
      ) {
        throw new AssignmentValidationError(
          `Asset "${asset.name}" belongs to vendor "${asset.vendorId}" and cannot be assigned to booking vendor "${bookingVendorId}".`,
        );
      }
      if (
        actor.role === "VENDOR" &&
        asset.ownerType === "VENDOR" &&
        asset.vendorId?.toLowerCase() !== actor.vendorId?.toLowerCase()
      ) {
        throw new UnauthorizedAssignmentAccessError(
          "Unauthorized: Vendor cannot assign another organization's physical asset.",
        );
      }

      // Check existing assignment interval conflicts for the asset
      const assetConflict = this.assignments.find((existing) => {
        if (params.excludeAssignmentId && existing.id === params.excludeAssignmentId) return false;
        if (existing.assetId !== asset.id) return false;
        if (existing.status === "COMPLETED" || existing.status === "UNABLE_TO_COMPLETE") {
          return false;
        }
        const exStart = Date.parse(existing.startsAt);
        const exEnd = Date.parse(existing.endsAt);
        return startMs < exEnd && endMs > exStart;
      });
      if (assetConflict) {
        throw new AssignmentValidationError(
          `Asset conflict: "${asset.name}" is already scheduled on assignment ${assetConflict.code} during this window.`,
        );
      }

      // Verify booking allocation / availability eligibility if actor can inspect asset
      const eligibility = assetAllocationService.checkAssetEligibility(
        SYSTEM_READ_ACTOR,
        asset.id,
        1,
        { startsAt: params.startsAt, endsAt: params.endsAt },
      );
      if (!eligibility.eligible) {
        throw new AssignmentValidationError(
          eligibility.reason || `Asset "${asset.name}" is ineligible for the requested schedule.`,
        );
      }

      resolvedAsset = { id: asset.id, name: asset.name, code: asset.code };
    }

    return {
      booking,
      bookingVendorId,
      staff,
      resolvedAsset,
    };
  }

  public createAssignment(
    actor: AuthorizedActor | null | undefined,
    input: CreateAssignmentInput,
  ): AssignmentView {
    const authActor = this.requireActiveActor(actor);
    if (!hasEffectivePermission(authActor, "assignment.create")) {
      throw new UnauthorizedAssignmentAccessError(
        `Actor "${authActor.name || authActor.role}" lacks "assignment.create" permission.`,
      );
    }

    const { booking, bookingVendorId, staff, resolvedAsset } = this.validateAndResolveDependencies(
      authActor,
      {
        bookingId: input.bookingId,
        staffId: input.staffId,
        assetId: input.assetId,
        assignmentType: input.assignmentType,
        startsAt: input.startsAt,
        endsAt: input.endsAt,
        timezone: input.timezone,
      },
    );

    const now = new Date().toISOString();
    const seq = this.nextSequence++;
    const newAssignment: Assignment = {
      id: `asg_${seq}`,
      code: `ASG-${seq}`,
      bookingId: booking.id,
      bookingReference: booking.reference,
      vendorId: bookingVendorId,
      serviceId: booking.serviceId,
      serviceName: booking.serviceName,
      staffId: staff.id,
      staffName: staff.name,
      staffRoleLabel: `${staff.staffType} · ${input.assignmentType}`,
      assetId: resolvedAsset?.id,
      assetName: resolvedAsset?.name,
      assetCode: resolvedAsset?.code,
      assignmentType: input.assignmentType,
      status: "ASSIGNED",
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      scheduleDisplay: formatScheduleDisplay(input.startsAt, input.timezone),
      timezone: input.timezone.trim(),
      pickupLocation: input.pickupLocation?.trim() || undefined,
      dropoffLocation: input.dropoffLocation?.trim() || undefined,
      flightInfo: input.flightInfo?.trim() || undefined,
      customerId: booking.customerId,
      customerName: booking.customerName,
      notes: [],
      version: 1,
      createdAt: now,
      updatedAt: now,
    };

    this.assignments.unshift(newAssignment);
    this.notify();
    return this.projectAssignmentView(newAssignment, authActor);
  }

  public updateAssignment(
    actor: AuthorizedActor | null | undefined,
    input: UpdateAssignmentInput,
  ): AssignmentView {
    const authActor = this.requireActiveActor(actor);
    if (!hasEffectivePermission(authActor, "assignment.manage")) {
      throw new UnauthorizedAssignmentAccessError(
        `Actor "${authActor.name || authActor.role}" lacks "assignment.manage" permission.`,
      );
    }

    const index = this.assignments.findIndex((a) => a.id === input.assignmentId);
    if (index === -1) {
      throw new AssignmentValidationError(`Assignment "${input.assignmentId}" was not found.`);
    }

    const current = this.assignments[index];
    this.ensureCanViewAssignment(authActor, current);

    if (
      input.expectedVersion === undefined ||
      input.expectedVersion === null ||
      !Number.isInteger(input.expectedVersion)
    ) {
      throw new AssignmentValidationError(
        "Authoritative expectedVersion is required to update an assignment.",
      );
    }

    if (current.version !== input.expectedVersion) {
      throw new StaleAssignmentVersionConflictError(input.expectedVersion, current.version);
    }

    if (input.status !== undefined && !APPROVED_ASSIGNMENT_STATUSES.includes(input.status)) {
      throw new AssignmentValidationError(`Invalid assignment status "${input.status}".`);
    }

    const nextStaffId = input.staffId !== undefined ? input.staffId : current.staffId;
    const nextAssetId =
      input.assetId === null
        ? undefined
        : input.assetId !== undefined
          ? input.assetId
          : current.assetId;
    const nextType =
      input.assignmentType !== undefined ? input.assignmentType : current.assignmentType;
    const nextStartsAt = input.startsAt !== undefined ? input.startsAt : current.startsAt;
    const nextEndsAt = input.endsAt !== undefined ? input.endsAt : current.endsAt;
    const nextTimezone = input.timezone !== undefined ? input.timezone : current.timezone;

    const { staff, resolvedAsset } = this.validateAndResolveDependencies(authActor, {
      bookingId: current.bookingId,
      staffId: nextStaffId,
      assetId: nextAssetId,
      assignmentType: nextType,
      startsAt: nextStartsAt,
      endsAt: nextEndsAt,
      timezone: nextTimezone,
      excludeAssignmentId: current.id,
    });

    const now = new Date().toISOString();
    const candidate: Assignment = structuredClone(current);
    candidate.staffId = staff.id;
    candidate.staffName = staff.name;
    candidate.staffRoleLabel = `${staff.staffType} · ${nextType}`;
    candidate.assetId = resolvedAsset?.id;
    candidate.assetName = resolvedAsset?.name;
    candidate.assetCode = resolvedAsset?.code;
    candidate.assignmentType = nextType;
    candidate.status = input.status !== undefined ? input.status : current.status;
    candidate.startsAt = nextStartsAt;
    candidate.endsAt = nextEndsAt;
    candidate.timezone = nextTimezone.trim();
    candidate.scheduleDisplay = formatScheduleDisplay(nextStartsAt, nextTimezone);
    if (input.pickupLocation !== undefined) {
      candidate.pickupLocation = input.pickupLocation.trim() || undefined;
    }
    if (input.dropoffLocation !== undefined) {
      candidate.dropoffLocation = input.dropoffLocation.trim() || undefined;
    }
    if (input.flightInfo !== undefined) {
      candidate.flightInfo = input.flightInfo.trim() || undefined;
    }
    candidate.version += 1;
    candidate.updatedAt = now;

    this.assignments[index] = candidate;
    this.notify();
    return this.projectAssignmentView(candidate, authActor);
  }

  public addOperationalNote(
    actor: AuthorizedActor | null | undefined,
    input: AddAssignmentNoteInput,
  ): OperationalNote {
    const authActor = this.requireActiveActor(actor);
    const roleStr = authActor.role as string;

    const index = this.assignments.findIndex((a) => a.id === input.assignmentId);
    if (index === -1) {
      throw new AssignmentValidationError(`Assignment "${input.assignmentId}" was not found.`);
    }
    const target = this.assignments[index];
    this.ensureCanViewAssignment(authActor, target);

    const canWriteNote =
      roleStr === "CONCIERGE" ||
      ((roleStr === "DRIVER" || roleStr === "STAFF") && authActor.id === target.staffId) ||
      hasEffectivePermission(authActor, "assignment.manage") ||
      hasEffectivePermission(authActor, "assignment.create");

    if (!canWriteNote) {
      throw new UnauthorizedAssignmentAccessError(
        `Actor "${authActor.name || authActor.role}" is not permitted to append operational notes.`,
      );
    }

    const body = input.note?.trim() || "";
    if (!body) {
      throw new AssignmentValidationError("Operational note body cannot be empty.");
    }
    if (body.length > 4000) {
      throw new AssignmentValidationError(
        "Operational note body exceeds maximum allowed length of 4000 characters.",
      );
    }
    if (!APPROVED_NOTE_VISIBILITY_SCOPES.includes(input.visibilityScope)) {
      throw new AssignmentValidationError(`Invalid visibility scope "${input.visibilityScope}".`);
    }

    if (roleStr === "VENDOR" && input.visibilityScope === "INTERNAL") {
      throw new UnauthorizedAssignmentAccessError(
        "Vendor actors cannot author XTREME INTERNAL-only operational notes.",
      );
    }

    const authorKey = authActor.id || authActor.role;
    const latestNote = target.notes[0];
    if (
      latestNote &&
      latestNote.authorId === authorKey &&
      latestNote.note === body &&
      latestNote.visibilityScope === input.visibilityScope
    ) {
      throw new AssignmentValidationError(
        "Duplicate consecutive operational note submission detected.",
      );
    }

    const now = new Date().toISOString();
    const newNote: OperationalNote = {
      id: `anote_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      assignmentId: target.id,
      authorId: authorKey,
      authorName: authActor.name || authActor.role,
      authorRole: authActor.role,
      note: body,
      visibilityScope: input.visibilityScope,
      createdAt: now,
    };

    target.notes.unshift(newNote);
    target.updatedAt = now;
    this.notify();
    return structuredClone(newNote);
  }
}

export const assignmentRepository = new AssignmentRepository();
