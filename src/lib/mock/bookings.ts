import { customerRepository } from "@/lib/mock/customers";
import { geographyRepository } from "@/lib/mock/geography";
import { serviceCustomFieldRepository } from "@/lib/mock/service-custom-fields";
import { serviceRepository } from "@/lib/mock/services";
import {
  type AssetAllocationData,
  type AuthorizedActor,
  type Booking,
  type BookingChangeRequest,
  type BookingFilterOptions,
  type BookingLifecycleStatus,
  type BookingListResult,
  type CreateBookingParams,
  type CreateChangeRequestParams,
  type ResolveChangeRequestParams,
  hasCommandCenterPermission,
} from "@/types";

export class BookingValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BookingValidationError";
  }
}

export class StaleVersionConflictError extends Error {
  currentVersion: number;
  expectedVersion: number;

  constructor(expected: number, current: number) {
    super(
      `Stale version conflict (409): Expected booking version ${expected}, but current authoritative record is at version ${current}. Please reload authoritative record before resolving.`,
    );
    this.name = "StaleVersionConflictError";
    this.expectedVersion = expected;
    this.currentVersion = current;
  }
}

export class UnauthorizedBookingAccessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnauthorizedBookingAccessError";
  }
}

export class BookingAllocationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BookingAllocationError";
  }
}

const INITIAL_BOOKINGS: Booking[] = [
  {
    id: "bkg_018",
    reference: "XC-261124-018",
    version: 3,
    lifecycleStatus: "PENDING_ADMIN",
    vendorDecision: "ACCEPTED",
    paymentStatus: "PAYMENT_DUE",
    changeRequestStatus: "PENDING_MODIFICATION",
    assignmentStatus: "UNASSIGNED",
    bookingMode: "CONCIERGE_ASSISTED",
    customerId: "cus_001",
    customerName: "Olivia Carter",
    customerEmail: "olivia.carter@demo.com",
    customerLocation: "New York",
    serviceId: "srv_airport",
    serviceName: "Airport Transfer · JFK",
    serviceCategory: "chauffeur",
    vendorServiceId: "vs_sedan_pickup",
    vendorServiceName: "Executive Sedan Pickup",
    tripId: "TRIP-261124-04",
    destination: "JFK Airport → Manhattan",
    schedule: "2026-11-24T07:30:00",
    scheduleDisplay: "Nov 24, 2026 · 07:30 EST",
    priceAmount: 185,
    currency: "USD",
    paymentSummaryDisplay: "USD 185 · Payment due",
    dynamicFields: {
      passengers: "2 passengers",
      luggage: "2 suitcases",
      flightNumber: "AF006",
    },
    customerNotes: "Meet at arrivals with name sign",
    createdAt: "2026-11-23T18:00:00Z",
    updatedAt: "2026-11-24T06:15:00Z",
  },
  {
    id: "bkg_017",
    reference: "XC-261124-017",
    version: 1,
    lifecycleStatus: "CONFIRMED",
    vendorDecision: "ACCEPTED",
    paymentStatus: "AUTHORIZED",
    changeRequestStatus: "NONE",
    assignmentStatus: "ASSIGNED",
    assignedStaffName: "Chef Antoine Dupont",
    bookingMode: "CONCIERGE_ASSISTED",
    customerId: "cus_002",
    customerName: "Ethan Mitchell",
    customerEmail: "ethan.mitchell@demo.com",
    customerLocation: "Southampton, NY",
    serviceId: "srv_chef",
    serviceName: "Private Chef · Hamptons",
    serviceCategory: "dining",
    vendorServiceId: "vs_french_dinner",
    vendorServiceName: "French Haute Cuisine Dinner",
    tripId: "TRIP-261124-02",
    destination: "Meadow Lane Estate, Southampton",
    schedule: "2026-11-24T19:00:00",
    scheduleDisplay: "Nov 24 · 19:00",
    priceAmount: 650,
    currency: "USD",
    paymentSummaryDisplay: "USD 650 · Authorized",
    dynamicFields: {
      guests: "4 guests",
      courses: "5 course tasting",
      dietary: "Gluten free for 1 guest",
    },
    customerNotes: "Sommelier wine pairing requested",
    createdAt: "2026-11-22T14:30:00Z",
    updatedAt: "2026-11-23T10:00:00Z",
  },
  {
    id: "bkg_016",
    reference: "XC-261124-016",
    version: 1,
    lifecycleStatus: "PENDING_ADMIN",
    vendorDecision: "PENDING",
    paymentStatus: "PAYMENT_DUE",
    changeRequestStatus: "NONE",
    assignmentStatus: "UNASSIGNED",
    bookingMode: "CONCIERGE_ASSISTED",
    customerId: "cus_003",
    customerName: "Sophia Reed",
    customerEmail: "sophia.reed@demo.com",
    customerLocation: "Manhattan",
    serviceId: "srv_yacht",
    serviceName: "Yacht Charter · Hudson",
    serviceCategory: "yacht",
    vendorServiceId: "vs_sunset_cruise",
    vendorServiceName: "Hudson River Sunset Cruise",
    destination: "Chelsea Piers Pier 59",
    schedule: "2026-11-25T10:00:00",
    scheduleDisplay: "Nov 25 · 10:00",
    priceAmount: 2400,
    currency: "USD",
    paymentSummaryDisplay: "USD 2,400 · Payment due",
    dynamicFields: {
      duration: "4 hours",
      passengers: "6 guests",
    },
    customerNotes: "Champagne welcome upon boarding",
    createdAt: "2026-11-23T09:15:00Z",
    updatedAt: "2026-11-23T09:15:00Z",
  },
  {
    id: "bkg_015",
    reference: "XC-261124-015",
    version: 1,
    lifecycleStatus: "CONFIRMED",
    vendorDecision: "ACCEPTED",
    paymentStatus: "CAPTURED",
    changeRequestStatus: "NONE",
    assignmentStatus: "ASSIGNED",
    assignedStaffName: "Marcus Concierge Lead",
    bookingMode: "CUSTOMER_DIRECT",
    customerId: "cus_004",
    customerName: "Liam Hayes",
    customerEmail: "liam.hayes@demo.com",
    customerLocation: "Brooklyn",
    serviceId: "srv_dining",
    serviceName: "Fine Dining · Manhattan",
    serviceCategory: "dining",
    vendorServiceId: "vs_chef_table",
    vendorServiceName: "Chef's Table VIP Reservation",
    destination: "Le Bernardin, Midtown",
    schedule: "2026-11-25T20:00:00",
    scheduleDisplay: "Nov 25 · 20:00",
    priceAmount: 340,
    currency: "USD",
    paymentSummaryDisplay: "USD 340 · Paid",
    dynamicFields: {
      guests: "2 guests",
      seating: "Main dining room window",
    },
    customerNotes: "Anniversary celebration",
    createdAt: "2026-11-22T11:20:00Z",
    updatedAt: "2026-11-22T16:00:00Z",
  },
  {
    id: "bkg_014",
    reference: "XC-261124-014",
    version: 1,
    lifecycleStatus: "CONFIRMED",
    vendorDecision: "ACCEPTED",
    paymentStatus: "CAPTURED",
    changeRequestStatus: "NONE",
    assignmentStatus: "ASSIGNED",
    assignedStaffName: "Elena Rostova",
    bookingMode: "CONCIERGE_ASSISTED",
    customerId: "cus_005",
    customerName: "Emma Davis",
    customerEmail: "emma.davis@demo.com",
    customerLocation: "Queens",
    serviceId: "srv_vip_meet",
    serviceName: "VIP Airport Meet & Greet",
    serviceCategory: "aviation",
    vendorServiceId: "vs_tarmac_escort",
    vendorServiceName: "Tarmac Escort & Fast Track",
    destination: "Teterboro Airport (TEB)",
    schedule: "2026-11-26T14:00:00",
    scheduleDisplay: "Nov 26 · 14:00",
    priceAmount: 450,
    currency: "USD",
    paymentSummaryDisplay: "USD 450 · Paid",
    dynamicFields: {
      tailNumber: "N789XC",
      luggagePieces: "4 bags",
    },
    customerNotes: "Private jet customs assistance",
    createdAt: "2026-11-21T08:00:00Z",
    updatedAt: "2026-11-21T12:00:00Z",
  },
];

const INITIAL_CHANGE_REQUESTS: BookingChangeRequest[] = [
  {
    id: "cr_018_1",
    bookingId: "bkg_018",
    type: "MODIFICATION",
    requestedChanges:
      "Reschedule pickup time from 07:30 EST to 09:30 EST due to flight itinerary update.",
    vendorDecision: "ACCEPTED",
    vendorNotes: "Driver vehicle re-allocated for 09:30 slot.",
    status: "PENDING_ADMIN",
    createdAt: "2026-11-24T06:15:00Z",
    createdDisplay: "Nov 24 · 06:15",
    proposedSchedule: "2026-11-24T09:30:00",
    proposedScheduleDisplay: "Nov 24, 2026 · 09:30 EST",
  },
  {
    id: "cr_018_2",
    bookingId: "bkg_018",
    type: "CANCELLATION",
    requestedChanges: "Guest emergency cancellation standby request due to meeting postponement.",
    vendorDecision: "ACCEPTED",
    vendorNotes: "Cancellation terms reviewed. No vendor penalty fee assessed.",
    status: "PENDING_ADMIN",
    createdAt: "2026-11-24T06:45:00Z",
    createdDisplay: "Nov 24 · 06:45",
  },
];

export interface VendorServiceOffering {
  id: string;
  serviceId: string;
  serviceName: string;
  serviceCategory: Booking["serviceCategory"];
  vendorId: string;
  name: string;
  priceAmount: number;
  currency: string;
  active: boolean;
}

export const VENDOR_SERVICE_REGISTRY: VendorServiceOffering[] = [
  {
    id: "vs_sedan_pickup",
    serviceId: "srv_airport",
    serviceName: "Airport Transfer · JFK",
    serviceCategory: "chauffeur",
    vendorId: "vnd_005",
    name: "Executive Sedan Pickup",
    priceAmount: 185,
    currency: "USD",
    active: true,
  },
  {
    id: "vs_french_dinner",
    serviceId: "srv_chef",
    serviceName: "Private Chef · Hamptons",
    serviceCategory: "dining",
    vendorId: "vnd_riviera_02",
    name: "French Haute Cuisine Dinner",
    priceAmount: 650,
    currency: "USD",
    active: true,
  },
  {
    id: "vs_sunset_cruise",
    serviceId: "srv_yacht",
    serviceName: "Yacht Charter · Hudson",
    serviceCategory: "yacht",
    vendorId: "vnd_azure_01",
    name: "Hudson River Sunset Cruise",
    priceAmount: 2400,
    currency: "USD",
    active: true,
  },
  {
    id: "vs_chef_table",
    serviceId: "srv_dining",
    serviceName: "Fine Dining · Manhattan",
    serviceCategory: "dining",
    vendorId: "vnd_riviera_02",
    name: "Chef's Table VIP Reservation",
    priceAmount: 340,
    currency: "USD",
    active: true,
  },
  {
    id: "vs_tarmac_escort",
    serviceId: "srv_vip_meet",
    serviceName: "VIP Airport Meet & Greet",
    serviceCategory: "aviation",
    vendorId: "vnd_aerojet_99",
    name: "Tarmac Escort & Fast Track",
    priceAmount: 450,
    currency: "USD",
    active: true,
  },
  {
    id: "vs_aerojet_heavy",
    serviceId: "srv_aviation_01",
    serviceName: "Private Jet Charter · Europe",
    serviceCategory: "aviation",
    vendorId: "vnd_aerojet_99",
    name: "Super-Midsize European Jet Charter",
    priceAmount: 14500,
    currency: "EUR",
    active: true,
  },
  {
    id: "vs_alps_heli",
    serviceId: "srv_heli_01",
    serviceName: "Alpine Helicopter Transfer",
    serviceCategory: "aviation",
    vendorId: "vnd_alps_02",
    name: "Twin-Engine Alpine Helicopter Shuttle",
    priceAmount: 3200,
    currency: "EUR",
    active: true,
  },
  {
    id: "vs_monaco_sedan",
    serviceId: "srv_chauffeur_01",
    serviceName: "Executive Chauffeur Transfer",
    serviceCategory: "chauffeur",
    vendorId: "vnd_005",
    name: "Maybach S-Class Chauffeur Service",
    priceAmount: 320,
    currency: "EUR",
    active: true,
  },
  {
    id: "vs_azure_predator",
    serviceId: "srv_yacht_01",
    serviceName: "French Riviera Yacht Charter",
    serviceCategory: "yacht",
    vendorId: "vnd_azure_01",
    name: "Sunseeker Predator Day Charter",
    priceAmount: 9800,
    currency: "EUR",
    active: true,
  },
];

export function resolveVendorServiceOffering(
  vendorServiceId: string,
): VendorServiceOffering | undefined {
  return VENDOR_SERVICE_REGISTRY.find(
    (entry) => entry.id.toLowerCase() === vendorServiceId.trim().toLowerCase(),
  );
}

/**
 * Authoritative booking->vendor resolution without substring heuristics or arbitrary default fallbacks.
 * Returns undefined if vendor ownership cannot be verified cleanly.
 */
export function getVendorIdForBooking(booking: Booking): string | undefined {
  if (booking.vendorId) return booking.vendorId;
  if (booking.dynamicFields?.vendorId) return booking.dynamicFields.vendorId;
  if (booking.allocation?.vendorId) return booking.allocation.vendorId;
  if (booking.dynamicFields?.allocatedAssetVendorId) {
    return booking.dynamicFields.allocatedAssetVendorId;
  }
  const offering = booking.vendorServiceId
    ? resolveVendorServiceOffering(booking.vendorServiceId)
    : undefined;
  return offering?.vendorId;
}

export class BookingRepository {
  private bookings: Booking[] = [];
  private changeRequests: BookingChangeRequest[] = [];
  private listeners: Set<() => void> = new Set();
  private nextSequence = 19;

  constructor() {
    this.resetDefaults();
  }

  public resetDefaults(): void {
    this.bookings = JSON.parse(JSON.stringify(INITIAL_BOOKINGS));
    this.changeRequests = JSON.parse(JSON.stringify(INITIAL_CHANGE_REQUESTS));
    this.nextSequence = 19;
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const listener of this.listeners) {
      try {
        listener();
      } catch (err) {
        console.error("BookingRepository listener error:", err);
      }
    }
  }

  public listBookings(options: BookingFilterOptions = {}): BookingListResult {
    const {
      search = "",
      status = "All",
      serviceCategory = "All",
      page = 1,
      pageSize = 10,
    } = options;

    let filtered = [...this.bookings];

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (b) =>
          b.reference.toLowerCase().includes(q) ||
          b.customerName.toLowerCase().includes(q) ||
          b.serviceName.toLowerCase().includes(q) ||
          b.destination.toLowerCase().includes(q),
      );
    }

    if (status !== "All") {
      filtered = filtered.filter((b) => b.lifecycleStatus === status);
    }

    if (serviceCategory !== "All") {
      filtered = filtered.filter((b) => b.serviceCategory === serviceCategory);
    }

    const totalCount = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const validPage = Math.min(Math.max(1, page), totalPages);
    const start = (validPage - 1) * pageSize;
    const items = filtered.slice(start, start + pageSize);

    return {
      items,
      totalCount,
      page: validPage,
      pageSize,
      totalPages,
    };
  }

  public getBookingById(id: string): Booking | undefined {
    return this.bookings.find((b) => b.id === id || b.reference === id);
  }

  public getBookingByReference(reference: string): Booking | undefined {
    return this.bookings.find((b) => b.reference.toLowerCase() === reference.toLowerCase());
  }

  public createBooking(params: CreateBookingParams): Booking {
    const customer = customerRepository.getCustomerById(params.customerId);
    if (!customer) {
      throw new BookingValidationError(
        `Customer "${params.customerId}" does not exist in the authoritative directory.`,
      );
    }

    if (!params.serviceId || !params.serviceId.trim()) {
      throw new BookingValidationError("Service ID is required.");
    }

    if (!params.vendorServiceId || !params.vendorServiceId.trim()) {
      throw new BookingValidationError("Vendor service offering ID is required.");
    }

    const offering = resolveVendorServiceOffering(params.vendorServiceId);
    if (!offering || !offering.active) {
      throw new BookingValidationError(
        `Vendor service offering "${params.vendorServiceId}" is unknown or inactive.`,
      );
    }

    if (offering.serviceId !== params.serviceId) {
      throw new BookingValidationError(
        `Vendor service offering "${offering.id}" belongs to service "${offering.serviceId}", not "${params.serviceId}".`,
      );
    }

    const catalogService = serviceRepository.getServiceById(params.serviceId);
    if (catalogService && !catalogService.active) {
      throw new BookingValidationError(`Catalog service "${catalogService.name}" is inactive.`);
    }

    if (!params.destination || !params.destination.trim()) {
      throw new BookingValidationError("Destination is required.");
    }

    if (params.destinationId) {
      const dest = geographyRepository.getActiveDestinationById(params.destinationId);
      if (!dest) {
        throw new BookingValidationError(
          `Destination "${params.destinationId}" is not found or is inactive.`,
        );
      }
    }

    if (!params.schedule || Number.isNaN(Date.parse(params.schedule))) {
      throw new BookingValidationError("A valid booking schedule date/time is required.");
    }

    // Validate required custom fields when configured on the service
    const requiredBookingFields = serviceCustomFieldRepository
      .listPublicFieldsByService(params.serviceId, { usage: "BOOKING_FORM" })
      .filter((f) => f.required);

    for (const reqField of requiredBookingFields) {
      const provided = params.dynamicFields?.[reqField.fieldKey];
      if (provided === undefined || String(provided).trim() === "") {
        throw new BookingValidationError(
          `Required booking field "${reqField.label}" (${reqField.fieldKey}) is missing.`,
        );
      }
    }

    const seqStr = String(this.nextSequence++).padStart(3, "0");
    const today = new Date();
    const yy = String(today.getFullYear()).slice(-2);
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    const reference = `XC-${yy}${mm}${dd}-${seqStr}`;

    const bookingCurrency = params.currency || offering.currency;
    const priceAmount = offering.priceAmount;

    const newBooking: Booking = {
      id: `bkg_${seqStr}`,
      reference,
      version: 1,
      lifecycleStatus: "PENDING_ADMIN",
      vendorDecision: "ACCEPTED",
      paymentStatus: "PAYMENT_DUE",
      changeRequestStatus: "NONE",
      assignmentStatus: "UNASSIGNED",
      bookingMode: "CONCIERGE_ASSISTED",
      customerId: customer.id,
      customerName: `${customer.firstName} ${customer.lastName}`,
      customerEmail: customer.email,
      customerLocation: customer.location,
      serviceId: offering.serviceId,
      serviceName: catalogService?.name || offering.serviceName,
      serviceCategory: offering.serviceCategory,
      vendorId: offering.vendorId,
      vendorServiceId: offering.id,
      vendorServiceName: offering.name,
      tripId: params.tripId,
      destination: params.destination.trim(),
      schedule: params.schedule,
      scheduleDisplay: new Date(params.schedule).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      priceAmount,
      currency: bookingCurrency,
      paymentSummaryDisplay: `${bookingCurrency} ${priceAmount.toLocaleString()} · Payment due`,
      dynamicFields: { ...(params.dynamicFields || {}), vendorId: offering.vendorId },
      customerNotes: params.customerNotes,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.bookings.unshift(newBooking);
    this.notify();
    return structuredClone(newBooking);
  }

  public confirmBooking(id: string, expectedVersion: number): Booking {
    const booking = this.getBookingById(id);
    if (!booking) {
      throw new Error(`Booking not found: ${id}`);
    }

    if (booking.version !== expectedVersion) {
      throw new StaleVersionConflictError(expectedVersion, booking.version);
    }

    booking.lifecycleStatus = "CONFIRMED";
    booking.version += 1;
    booking.updatedAt = new Date().toISOString();

    this.notify();
    return booking;
  }

  public updateBookingStatus(
    id: string,
    status: BookingLifecycleStatus,
    expectedVersion: number,
  ): Booking {
    const booking = this.getBookingById(id);
    if (!booking) {
      throw new Error(`Booking not found: ${id}`);
    }

    if (booking.version !== expectedVersion) {
      throw new StaleVersionConflictError(expectedVersion, booking.version);
    }

    booking.lifecycleStatus = status;
    booking.version += 1;
    booking.updatedAt = new Date().toISOString();

    this.notify();
    return booking;
  }

  public listChangeRequests(bookingId: string): BookingChangeRequest[] {
    const resolvedBooking = this.getBookingById(bookingId);
    const targetId = resolvedBooking?.id || bookingId;
    return this.changeRequests.filter((cr) => cr.bookingId === targetId);
  }

  public hasPendingChangeRequest(bookingId: string): boolean {
    const list = this.listChangeRequests(bookingId);
    return list.some((cr) => cr.status === "PENDING_ADMIN");
  }

  public getPendingChangeRequest(bookingId: string): BookingChangeRequest | undefined {
    const list = this.listChangeRequests(bookingId);
    return list.find((cr) => cr.status === "PENDING_ADMIN");
  }

  public createChangeRequest(params: CreateChangeRequestParams): BookingChangeRequest {
    const booking = this.getBookingById(params.bookingId);
    if (!booking) {
      throw new Error(`Booking not found: ${params.bookingId}`);
    }

    if (this.hasPendingChangeRequest(booking.id)) {
      throw new Error(
        `A pending change or cancellation request already exists for booking ${booking.reference}. Duplicate pending requests are strictly prevented.`,
      );
    }

    if (!params.requestedChanges?.trim() && !params.reason?.trim()) {
      throw new Error("Request details or reason are required.");
    }

    const now = new Date();
    const requestId = `cr_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`;
    const createdDisplay = now.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const newRequest: BookingChangeRequest = {
      id: requestId,
      bookingId: booking.id,
      type: params.type,
      requestedChanges: params.requestedChanges?.trim() || params.reason?.trim(),
      vendorDecision: "PENDING",
      vendorNotes: `Created on behalf by ${params.submittedByRole || "Concierge"}: ${params.reason}`,
      status: "PENDING_ADMIN",
      createdAt: now.toISOString(),
      createdDisplay,
      proposedSchedule: params.proposedSchedule?.trim(),
      proposedScheduleDisplay: params.proposedSchedule?.trim(),
      proposedDestination: params.proposedDestination?.trim(),
    };

    this.changeRequests.unshift(newRequest);
    booking.changeRequestStatus =
      params.type === "MODIFICATION" ? "PENDING_MODIFICATION" : "PENDING_CANCELLATION";
    booking.updatedAt = now.toISOString();

    this.notify();
    return newRequest;
  }

  public getChangeRequest(bookingId: string, requestId: string): BookingChangeRequest | undefined {
    const resolvedBooking = this.getBookingById(bookingId);
    const targetId = resolvedBooking?.id || bookingId;
    return this.changeRequests.find((cr) => cr.bookingId === targetId && cr.id === requestId);
  }

  public resolveChangeRequest(params: ResolveChangeRequestParams): {
    booking: Booking;
    changeRequest: BookingChangeRequest;
  } {
    const booking = this.getBookingById(params.bookingId);
    if (!booking) {
      throw new Error(`Booking not found: ${params.bookingId}`);
    }

    const changeRequest = this.getChangeRequest(booking.id, params.requestId);
    if (!changeRequest) {
      throw new Error(`Change request not found: ${params.requestId}`);
    }

    if (changeRequest.status !== "PENDING_ADMIN") {
      throw new Error(
        `Change request ${params.requestId} is already resolved (${changeRequest.status}).`,
      );
    }

    // Verify optimistic concurrency / authoritative version
    if (booking.version !== params.expectedVersion) {
      throw new StaleVersionConflictError(params.expectedVersion, booking.version);
    }

    const now = new Date().toISOString();

    if (params.decision === "APPROVE") {
      if (changeRequest.type === "MODIFICATION") {
        // Atomic modification application
        if (changeRequest.proposedSchedule) {
          booking.schedule = changeRequest.proposedSchedule;
          booking.scheduleDisplay =
            changeRequest.proposedScheduleDisplay || booking.scheduleDisplay;
        }
        if (changeRequest.proposedDestination) {
          booking.destination = changeRequest.proposedDestination;
        }
        booking.version += 1;
        booking.changeRequestStatus = "RESOLVED";
        booking.updatedAt = now;

        changeRequest.status = "RESOLVED";
        changeRequest.resolution = {
          decision: "APPROVE",
          reason: params.reason,
          resolvedBy: params.resolvedByRole,
          resolvedAt: now,
        };
      } else if (changeRequest.type === "CANCELLATION") {
        // Atomic cancellation application
        booking.lifecycleStatus = "CANCELLED";
        booking.assignmentStatus = "UNASSIGNED";
        booking.assignedStaffName = undefined;
        booking.version += 1;
        booking.changeRequestStatus = "RESOLVED";
        booking.updatedAt = now;
        // IMPORTANT: Payment state is intentionally isolated from cancellation!
        // No automatic refund calculation or trigger.

        changeRequest.status = "RESOLVED";
        changeRequest.resolution = {
          decision: "APPROVE",
          reason: params.reason,
          resolvedBy: params.resolvedByRole,
          resolvedAt: now,
        };
      }
    } else {
      // REJECT
      changeRequest.status = "REJECTED";
      changeRequest.resolution = {
        decision: "REJECT",
        reason: params.reason,
        resolvedBy: params.resolvedByRole,
        resolvedAt: now,
      };
      booking.changeRequestStatus = "REJECTED";
      booking.updatedAt = now;
    }

    this.notify();
    return { booking, changeRequest };
  }

  public allocateAssetToBooking(
    actor: AuthorizedActor | null | undefined,
    bookingId: string,
    assetAllocationData: AssetAllocationData,
    expectedVersion: number,
  ): Booking {
    if (!actor || !actor.role) {
      throw new UnauthorizedBookingAccessError("Authentication required: Actor context missing.");
    }

    if (
      !hasCommandCenterPermission(actor.role, "manage:bookings") &&
      !hasCommandCenterPermission(actor.role, "manage:assets") &&
      actor.role !== "VENDOR"
    ) {
      throw new UnauthorizedBookingAccessError(
        `Actor role "${actor.role}" does not have permission to allocate assets to bookings.`,
      );
    }

    const booking = this.getBookingById(bookingId);
    if (!booking) {
      throw new BookingAllocationError(`Booking "${bookingId}" was not found.`);
    }

    const bookingVendorId = getVendorIdForBooking(booking);

    if (actor.role === "VENDOR") {
      if (!actor.vendorId) {
        throw new UnauthorizedBookingAccessError(
          "Vendor actor has no associated vendor organization membership.",
        );
      }
      if (!bookingVendorId || bookingVendorId.toLowerCase() !== actor.vendorId.toLowerCase()) {
        throw new UnauthorizedBookingAccessError(
          "Unauthorized: Vendor actor cannot allocate assets to bookings of other vendor organizations.",
        );
      }
      if (
        assetAllocationData.vendorId &&
        assetAllocationData.vendorId.toLowerCase() !== actor.vendorId.toLowerCase()
      ) {
        throw new UnauthorizedBookingAccessError(
          "Unauthorized: Vendor actor cannot allocate assets belonging to another organization.",
        );
      }
    }

    if (expectedVersion === undefined || expectedVersion === null) {
      throw new BookingAllocationError(
        "Expected booking version is required for authoritative concurrency control.",
      );
    }

    if (booking.version !== expectedVersion) {
      throw new StaleVersionConflictError(expectedVersion, booking.version);
    }

    if (!assetAllocationData.allocatedStartsAt || !assetAllocationData.allocatedEndsAt) {
      throw new BookingAllocationError(
        "Allocation scheduling interval (allocatedStartsAt and allocatedEndsAt) is required.",
      );
    }

    const allowedStates: BookingLifecycleStatus[] = ["PENDING_ADMIN", "CONFIRMED", "IN_PROGRESS"];
    if (!allowedStates.includes(booking.lifecycleStatus)) {
      throw new BookingAllocationError(
        `Cannot allocate asset to booking ${booking.reference} in lifecycle status "${booking.lifecycleStatus}". Allowed states: ${allowedStates.join(", ")}.`,
      );
    }

    // Never silently overwrite an existing confirmed commitment to a different asset
    if (
      booking.dynamicFields?.allocatedAssetId &&
      booking.dynamicFields.allocatedAssetId !== assetAllocationData.assetId &&
      booking.lifecycleStatus === "CONFIRMED"
    ) {
      throw new BookingAllocationError(
        `Booking ${booking.reference} already has a confirmed allocation to asset "${booking.dynamicFields.allocatedAssetCode || booking.dynamicFields.allocatedAssetId}". Existing commitments require explicit operations deallocation before reassignment.`,
      );
    }

    const now = new Date().toISOString();
    booking.allocation = {
      assetId: assetAllocationData.assetId,
      assetCode: assetAllocationData.assetCode,
      assetName: assetAllocationData.assetName,
      vendorId: assetAllocationData.vendorId || bookingVendorId,
      allocatedStartsAt: assetAllocationData.allocatedStartsAt,
      allocatedEndsAt: assetAllocationData.allocatedEndsAt,
      requestedCapacity: assetAllocationData.requestedCapacity || 1,
      notes: assetAllocationData.notes,
    };
    booking.dynamicFields = {
      ...booking.dynamicFields,
      allocatedAssetId: assetAllocationData.assetId,
      allocatedAssetCode: assetAllocationData.assetCode,
      allocatedAssetName: assetAllocationData.assetName,
      allocatedAssetVendorId: assetAllocationData.vendorId || bookingVendorId || "",
      allocatedStartsAt: assetAllocationData.allocatedStartsAt,
      allocatedEndsAt: assetAllocationData.allocatedEndsAt,
      allocatedCapacity: String(assetAllocationData.requestedCapacity || 1),
    };
    booking.assignmentStatus = "ASSIGNED";
    booking.version += 1;
    booking.updatedAt = now;

    this.notify();
    return structuredClone(booking);
  }
}

export const bookingRepository = new BookingRepository();
