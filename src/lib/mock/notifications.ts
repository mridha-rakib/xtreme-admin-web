import { hasEffectivePermission } from "@/lib/permissions/effective-permissions";
import {
  type AuthorizedActor,
  NOTIFICATION_EVENT_KEYS,
  type NotificationControlFilterOptions,
  type NotificationEventKey,
  type NotificationTypeControl,
  type SimulatedNotificationAudit,
  type UpdateNotificationControlInput,
} from "@/types";

export class NotificationValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotificationValidationError";
  }
}

export class UnauthorizedNotificationAccessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnauthorizedNotificationAccessError";
  }
}

export class StaleNotificationVersionConflictError extends Error {
  constructor(expected: number, actual: number) {
    super(
      `Stale notification control conflict (409): Expected version ${expected}, authoritative version is ${actual}.`,
    );
    this.name = "StaleNotificationVersionConflictError";
  }
}

const VALID_EVENT_KEY_SET = new Set<string>(NOTIFICATION_EVENT_KEYS);

/**
 * Authoritative 19 seeded notification event types aligned with SRS §13.1 & NTF-001.
 * Push is the primary real-time channel across Customer, Staff/Driver, Vendor, and Concierge/Admin.
 */
export const INITIAL_NOTIFICATION_CONTROLS: NotificationTypeControl[] = [
  {
    id: "ntf_01",
    eventKey: "booking.created",
    description: "New booking or concierge-assisted request created",
    recipientRoles: ["CUSTOMER", "VENDOR", "CONCIERGE", "ADMIN"],
    channels: ["PUSH", "EMAIL"],
    enabled: true,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_02",
    eventKey: "booking.confirmed",
    description: "Booking confirmed by XTREME Command Center operations",
    recipientRoles: ["CUSTOMER", "VENDOR", "CONCIERGE"],
    channels: ["PUSH", "EMAIL"],
    enabled: true,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_03",
    eventKey: "booking.rejected",
    description: "Booking rejected or declined during operational review",
    recipientRoles: ["CUSTOMER", "CONCIERGE"],
    channels: ["PUSH", "EMAIL"],
    enabled: true,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_04",
    eventKey: "booking.cancelled",
    description: "Confirmed booking cancelled under cancellation workflow",
    recipientRoles: ["CUSTOMER", "VENDOR", "DRIVER", "CONCIERGE"],
    channels: ["PUSH", "EMAIL"],
    enabled: true,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_05",
    eventKey: "booking.modified",
    description: "Booking modification change request approved by operations",
    recipientRoles: ["CUSTOMER", "VENDOR", "DRIVER", "CONCIERGE"],
    channels: ["PUSH", "EMAIL"],
    enabled: true,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_06",
    eventKey: "payment.received",
    description: "Full or installment payment settled via Stripe",
    recipientRoles: ["CUSTOMER", "ADMIN"],
    channels: ["PUSH", "EMAIL"],
    enabled: true,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_07",
    eventKey: "deposit.received",
    description: "Initial booking deposit payment received",
    recipientRoles: ["CUSTOMER", "CONCIERGE", "ADMIN"],
    channels: ["PUSH", "EMAIL"],
    enabled: true,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_08",
    eventKey: "balance.due",
    description: "Remaining payment balance due notice before service execution",
    recipientRoles: ["CUSTOMER", "CONCIERGE"],
    channels: ["PUSH", "EMAIL"],
    enabled: true,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_09",
    eventKey: "payment.reminder",
    description: "Automated follow-up reminder for unpaid due balance",
    recipientRoles: ["CUSTOMER"],
    channels: ["PUSH", "EMAIL", "SMS"],
    enabled: false,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_10",
    eventKey: "assignment.created",
    description: "New operational or driver assignment dispatched to field staff",
    recipientRoles: ["DRIVER", "STAFF", "VENDOR"],
    channels: ["PUSH"],
    enabled: true,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_11",
    eventKey: "assignment.changed",
    description: "Operational assignment schedule, asset, or staff reassigned",
    recipientRoles: ["DRIVER", "STAFF", "VENDOR", "CONCIERGE"],
    channels: ["PUSH"],
    enabled: true,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_12",
    eventKey: "driver.en_route",
    description: "Assigned chauffeur or captain reported en route to pickup",
    recipientRoles: ["CUSTOMER", "CONCIERGE"],
    channels: ["PUSH"],
    enabled: true,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_13",
    eventKey: "driver.arrived",
    description: "Assigned driver or operational escort arrived on site",
    recipientRoles: ["CUSTOMER", "CONCIERGE"],
    channels: ["PUSH", "SMS"],
    enabled: true,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_14",
    eventKey: "service.started",
    description: "Assigned service execution started in field app",
    recipientRoles: ["CUSTOMER", "CONCIERGE", "VENDOR"],
    channels: ["PUSH"],
    enabled: true,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_15",
    eventKey: "service.completed",
    description: "Assigned service execution marked completed",
    recipientRoles: ["CUSTOMER", "VENDOR", "CONCIERGE", "ADMIN"],
    channels: ["PUSH", "EMAIL"],
    enabled: true,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_16",
    eventKey: "itinerary.changed",
    description: "Linked trip or booking schedule/pickup itinerary updated",
    recipientRoles: ["CUSTOMER", "DRIVER", "STAFF", "CONCIERGE"],
    channels: ["PUSH", "EMAIL"],
    enabled: true,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_17",
    eventKey: "concierge.message",
    description: "New message posted in Customer–Concierge conversation thread",
    recipientRoles: ["CUSTOMER", "CONCIERGE"],
    channels: ["PUSH"],
    enabled: true,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_18",
    eventKey: "vendor.booking_new",
    description: "New vendor booking request awaiting vendor decision",
    recipientRoles: ["VENDOR"],
    channels: ["PUSH", "EMAIL"],
    enabled: true,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
  {
    id: "ntf_19",
    eventKey: "operations.alert",
    description: "Urgent SLA escalation or operational status exception",
    recipientRoles: ["ADMIN", "SUPER_ADMIN", "CONCIERGE"],
    channels: ["PUSH"],
    enabled: false,
    version: 1,
    updatedAt: "2026-11-20T08:00:00Z",
    updatedBy: "Victoria Vance",
  },
];

export class NotificationRepository {
  private controls: NotificationTypeControl[] = [];
  private dispatchAudit: SimulatedNotificationAudit[] = [];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.resetDefaults();
  }

  public resetDefaults(): void {
    this.controls = structuredClone(INITIAL_NOTIFICATION_CONTROLS);
    this.dispatchAudit = [];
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
        console.error("NotificationRepository listener error:", err);
      }
    }
  }

  private checkNotificationManagePermission(
    actor: AuthorizedActor | null | undefined,
  ): AuthorizedActor {
    if (!actor || !actor.role || actor.status === "SUSPENDED") {
      throw new UnauthorizedNotificationAccessError(
        "Authentication required: Active actor context required for notification controls.",
      );
    }
    if (!hasEffectivePermission(actor, "notification.manage")) {
      throw new UnauthorizedNotificationAccessError(
        `Actor "${actor.name || actor.role}" lacks canonical permission "notification.manage" required to access Notification Type Control.`,
      );
    }
    return actor;
  }

  public listControls(
    actor: AuthorizedActor | null | undefined,
    filters: NotificationControlFilterOptions = {},
  ): NotificationTypeControl[] {
    this.checkNotificationManagePermission(actor);

    return this.controls
      .filter((c) => {
        if (filters.enabled !== undefined && filters.enabled !== "ALL") {
          if (c.enabled !== filters.enabled) return false;
        }
        if (filters.channel && filters.channel !== "ALL") {
          if (!c.channels.includes(filters.channel)) return false;
        }
        if (filters.recipientRole && filters.recipientRole !== "ALL") {
          if (!c.recipientRoles.includes(filters.recipientRole)) return false;
        }
        if (filters.search?.trim()) {
          const q = filters.search.toLowerCase().trim();
          const matchKey = c.eventKey.toLowerCase().includes(q);
          const matchDesc = c.description.toLowerCase().includes(q);
          const matchRoles = c.recipientRoles.some((r) => r.toLowerCase().includes(q));
          if (!matchKey && !matchDesc && !matchRoles) return false;
        }
        return true;
      })
      .map((c) => structuredClone(c));
  }

  public getControlByKey(
    actor: AuthorizedActor | null | undefined,
    eventKey: NotificationEventKey | string,
  ): NotificationTypeControl | undefined {
    this.checkNotificationManagePermission(actor);
    const found = this.controls.find((c) => c.eventKey === eventKey);
    return found ? structuredClone(found) : undefined;
  }

  public toggleNotificationEnabled(
    actor: AuthorizedActor | null | undefined,
    input: UpdateNotificationControlInput,
  ): NotificationTypeControl {
    const authActor = this.checkNotificationManagePermission(actor);

    if (!input.eventKey || !VALID_EVENT_KEY_SET.has(input.eventKey)) {
      throw new NotificationValidationError(
        `Unknown or unsupported notification event key "${input.eventKey}". Only seeded canonical events may be managed.`,
      );
    }

    const index = this.controls.findIndex((c) => c.eventKey === input.eventKey);
    if (index === -1) {
      throw new NotificationValidationError(
        `Notification event type "${input.eventKey}" was not found.`,
      );
    }

    const current = this.controls[index];

    if (
      input.expectedVersion === undefined ||
      input.expectedVersion === null ||
      !Number.isInteger(input.expectedVersion)
    ) {
      throw new NotificationValidationError(
        "Authoritative expectedVersion is required to toggle notification controls.",
      );
    }

    if (current.version !== input.expectedVersion) {
      throw new StaleNotificationVersionConflictError(input.expectedVersion, current.version);
    }

    const now = new Date().toISOString();
    const updated: NotificationTypeControl = {
      ...structuredClone(current),
      enabled: Boolean(input.enabled),
      version: current.version + 1,
      updatedAt: now,
      updatedBy: authActor.name || authActor.role,
    };

    this.controls[index] = updated;
    this.notify();
    return structuredClone(updated);
  }

  /**
   * Simulates operational event dispatch strictly locally (no external provider).
   * Respects disabled toggle state by recording a clean suppression audit entry.
   */
  public simulateEventDispatch(
    eventKey: NotificationEventKey,
    context?: { bookingId?: string; assignmentId?: string },
  ): SimulatedNotificationAudit {
    if (!VALID_EVENT_KEY_SET.has(eventKey)) {
      throw new NotificationValidationError(`Unsupported notification event key "${eventKey}".`);
    }

    const control = this.controls.find((c) => c.eventKey === eventKey);
    if (!control) {
      throw new NotificationValidationError(`Seeded control missing for "${eventKey}".`);
    }

    const audit: SimulatedNotificationAudit = {
      id: `sim_ntf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      eventKey,
      bookingId: context?.bookingId,
      assignmentId: context?.assignmentId,
      channels: [...control.channels],
      recipientRoles: [...control.recipientRoles],
      suppressed: !control.enabled,
      reason: control.enabled
        ? "Simulated notification dispatch recorded locally (no real gateway execution)."
        : `Dispatch suppressed cleanly because "${eventKey}" is disabled in Notification Type Control.`,
      timestamp: new Date().toISOString(),
    };

    this.dispatchAudit.unshift(audit);
    this.notify();
    return structuredClone(audit);
  }

  public listDispatchAudit(
    actor: AuthorizedActor | null | undefined,
  ): SimulatedNotificationAudit[] {
    this.checkNotificationManagePermission(actor);
    return structuredClone(this.dispatchAudit);
  }
}

export const notificationRepository = new NotificationRepository();
