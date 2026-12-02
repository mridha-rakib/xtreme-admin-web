export const APPROVED_NOTIFICATION_CHANNELS = ["PUSH", "EMAIL", "SMS"] as const;
export type NotificationChannel = (typeof APPROVED_NOTIFICATION_CHANNELS)[number];

/**
 * Complete seeded set of 19 canonical notification event types (SRS §13.1 & NTF-001).
 */
export const NOTIFICATION_EVENT_KEYS = [
  "booking.created",
  "booking.confirmed",
  "booking.rejected",
  "booking.cancelled",
  "booking.modified",
  "payment.received",
  "deposit.received",
  "balance.due",
  "payment.reminder",
  "assignment.created",
  "assignment.changed",
  "driver.en_route",
  "driver.arrived",
  "service.started",
  "service.completed",
  "itinerary.changed",
  "concierge.message",
  "vendor.booking_new",
  "operations.alert",
] as const;

export type NotificationEventKey = (typeof NOTIFICATION_EVENT_KEYS)[number];

export interface NotificationTypeControl {
  id: string;
  eventKey: NotificationEventKey;
  description: string;
  recipientRoles: string[];
  channels: NotificationChannel[];
  enabled: boolean;
  version: number;
  updatedAt: string;
  updatedBy?: string;
}

export interface NotificationControlFilterOptions {
  search?: string;
  channel?: NotificationChannel | "ALL";
  recipientRole?: string | "ALL";
  enabled?: boolean | "ALL";
}

export interface UpdateNotificationControlInput {
  eventKey: NotificationEventKey | string;
  enabled: boolean;
  expectedVersion: number;
}

export interface SimulatedNotificationAudit {
  id: string;
  eventKey: NotificationEventKey;
  bookingId?: string;
  assignmentId?: string;
  channels: NotificationChannel[];
  recipientRoles: string[];
  suppressed: boolean;
  reason: string;
  timestamp: string;
}
