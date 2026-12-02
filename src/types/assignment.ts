export const APPROVED_ASSIGNMENT_TYPES = ["DRIVER", "OPERATIONAL"] as const;
export type AssignmentType = (typeof APPROVED_ASSIGNMENT_TYPES)[number];

export const APPROVED_ASSIGNMENT_STATUSES = [
  "ASSIGNED",
  "ACCEPTED",
  "EN_ROUTE",
  "ARRIVED",
  "IN_PROGRESS",
  "COMPLETED",
  "UNABLE_TO_COMPLETE",
] as const;
export type AssignmentStatus = (typeof APPROVED_ASSIGNMENT_STATUSES)[number];

export const APPROVED_NOTE_VISIBILITY_SCOPES = [
  "INTERNAL",
  "CONCIERGE",
  "ASSIGNED_STAFF",
  "VENDOR",
] as const;
export type NoteVisibilityScope = (typeof APPROVED_NOTE_VISIBILITY_SCOPES)[number];

export interface OperationalNote {
  id: string;
  assignmentId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  note: string;
  visibilityScope: NoteVisibilityScope;
  createdAt: string;
}

export interface Assignment {
  id: string;
  code: string;
  bookingId: string;
  bookingReference: string;
  vendorId: string;
  serviceId: string;
  serviceName: string;
  staffId: string;
  staffName: string;
  staffRoleLabel: string;
  assetId?: string;
  assetName?: string;
  assetCode?: string;
  assignmentType: AssignmentType;
  status: AssignmentStatus;
  startsAt: string;
  endsAt: string;
  scheduleDisplay: string;
  timezone: string;
  pickupLocation?: string;
  dropoffLocation?: string;
  flightInfo?: string;
  customerId: string;
  customerName: string;
  notes: OperationalNote[];
  version: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Authorized assignment read projection.
 * Customer phone / Tap-to-Call / WhatsApp deep links are populated ONLY when:
 * - Caller is authorized, AND
 * - Booking is CONFIRMED or IN_PROGRESS, AND
 * - Assignment is in an active operational status.
 * Zero internal booking finance / pricing / payable fields are ever exposed here.
 */
export interface AssignmentView extends Assignment {
  customerPhone?: string;
  tapToCallUri?: string;
  whatsappUri?: string;
  contactAuthorized: boolean;
  contactRestrictedReason?: string;
}

export interface AssignmentFilterOptions {
  search?: string;
  status?: AssignmentStatus | "ALL";
  assignmentType?: AssignmentType | "ALL";
  vendorId?: string;
  bookingId?: string;
  staffId?: string;
}

export interface CreateAssignmentInput {
  bookingId: string;
  staffId: string;
  assetId?: string;
  assignmentType: AssignmentType;
  startsAt: string;
  endsAt: string;
  timezone: string;
  pickupLocation?: string;
  dropoffLocation?: string;
  flightInfo?: string;
}

export interface UpdateAssignmentInput {
  assignmentId: string;
  staffId?: string;
  assetId?: string | null;
  assignmentType?: AssignmentType;
  status?: AssignmentStatus;
  startsAt?: string;
  endsAt?: string;
  timezone?: string;
  pickupLocation?: string;
  dropoffLocation?: string;
  flightInfo?: string;
  expectedVersion: number;
}

export interface AddAssignmentNoteInput {
  assignmentId: string;
  note: string;
  visibilityScope: NoteVisibilityScope;
}
