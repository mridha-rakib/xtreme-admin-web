"use client";

import { useSession } from "@/lib/auth/session";
import { assetRepository } from "@/lib/mock/assets";
import { assignmentRepository } from "@/lib/mock/assignments";
import { bookingRepository, getVendorIdForBooking } from "@/lib/mock/bookings";
import { vendorStaffRepository } from "@/lib/mock/vendor-staff";
import {
  APPROVED_ASSIGNMENT_STATUSES,
  APPROVED_ASSIGNMENT_TYPES,
  type Asset,
  type AssignmentStatus,
  type AssignmentType,
  type AssignmentView,
  type Booking,
  type VendorStaff,
} from "@/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useMemo, useState } from "react";

interface AssignmentFormProps {
  mode: "create" | "edit";
  initialAssignment?: AssignmentView;
  initialBookingId?: string;
}

function toInputDateTime(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 16);
}

function fromInputDateTime(val: string): string {
  if (!val) return "";
  if (val.endsWith("Z")) return val;
  return `${val}:00Z`;
}

export function AssignmentForm({ mode, initialAssignment, initialBookingId }: AssignmentFormProps) {
  const router = useRouter();
  const { user } = useSession();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [staffList, setStaffList] = useState<VendorStaff[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);

  const [bookingId, setBookingId] = useState(
    initialAssignment?.bookingId || initialBookingId || "bkg_014",
  );
  const [staffId, setStaffId] = useState(initialAssignment?.staffId || "");
  const [assetId, setAssetId] = useState(initialAssignment?.assetId || "");
  const [assignmentType, setAssignmentType] = useState<AssignmentType>(
    initialAssignment?.assignmentType || "OPERATIONAL",
  );
  const [status, setStatus] = useState<AssignmentStatus>(initialAssignment?.status || "ASSIGNED");
  const [startsAtInput, setStartsAtInput] = useState(
    initialAssignment ? toInputDateTime(initialAssignment.startsAt) : "2026-11-27T10:00",
  );
  const [endsAtInput, setEndsAtInput] = useState(
    initialAssignment ? toInputDateTime(initialAssignment.endsAt) : "2026-11-27T12:00",
  );
  const [timezone, setTimezone] = useState(initialAssignment?.timezone || "America/New_York");
  const [pickupLocation, setPickupLocation] = useState(
    initialAssignment?.pickupLocation || "JFK Private Aviation Terminal",
  );
  const [dropoffLocation, setDropoffLocation] = useState(
    initialAssignment?.dropoffLocation || "Aman New York, 5th Ave",
  );
  const [flightInfo, setFlightInfo] = useState(initialAssignment?.flightInfo || "");

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const allBookings = bookingRepository
      .listBookings({ pageSize: 100 })
      .items.filter(
        (b) =>
          b.lifecycleStatus !== "CANCELLED" &&
          b.lifecycleStatus !== "REJECTED" &&
          b.lifecycleStatus !== "DRAFT",
      );

    if (user?.role === "VENDOR" && user.vendorId) {
      setBookings(
        allBookings.filter(
          (b) => getVendorIdForBooking(b)?.toLowerCase() === user.vendorId?.toLowerCase(),
        ),
      );
    } else {
      setBookings(allBookings);
    }

    if (user) {
      try {
        setStaffList(vendorStaffRepository.listStaff(user, { active: true }));
      } catch {
        setStaffList([]);
      }
      try {
        setAssets(assetRepository.listAssets(user, { status: "ACTIVE" }));
      } catch {
        setAssets([]);
      }
    }
  }, [user]);

  const selectedBooking = useMemo(
    () => bookings.find((b) => b.id === bookingId),
    [bookings, bookingId],
  );
  const bookingVendorId = selectedBooking ? getVendorIdForBooking(selectedBooking) : undefined;

  const eligibleStaff = useMemo(() => {
    if (!bookingVendorId) return staffList;
    return staffList.filter((s) => s.vendorId.toLowerCase() === bookingVendorId.toLowerCase());
  }, [staffList, bookingVendorId]);

  const eligibleAssets = useMemo(() => {
    if (!bookingVendorId) return assets;
    return assets.filter(
      (a) =>
        a.ownerType === "XTREME" ||
        (a.vendorId && a.vendorId.toLowerCase() === bookingVendorId.toLowerCase()),
    );
  }, [assets, bookingVendorId]);

  useEffect(() => {
    if (mode === "create" && eligibleStaff.length > 0) {
      if (!eligibleStaff.some((s) => s.id === staffId)) {
        setStaffId(eligibleStaff[0].id);
      }
    }
  }, [mode, eligibleStaff, staffId]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      setErrorMessage("Authentication required.");
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const startsAtIso = fromInputDateTime(startsAtInput);
      const endsAtIso = fromInputDateTime(endsAtInput);

      if (mode === "edit" && initialAssignment) {
        const updated = assignmentRepository.updateAssignment(user, {
          assignmentId: initialAssignment.id,
          staffId,
          assetId: assetId || null,
          assignmentType,
          status,
          startsAt: startsAtIso,
          endsAt: endsAtIso,
          timezone,
          pickupLocation,
          dropoffLocation,
          flightInfo,
          expectedVersion: initialAssignment.version,
        });
        router.push(`/assignments/${updated.id}`);
      } else {
        const created = assignmentRepository.createAssignment(user, {
          bookingId,
          staffId,
          assetId: assetId || undefined,
          assignmentType,
          startsAt: startsAtIso,
          endsAt: endsAtIso,
          timezone,
          pickupLocation,
          dropoffLocation,
          flightInfo,
        });
        router.push(`/assignments/${created.id}`);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to save assignment.");
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="p-[32px] max-w-[1100px] w-full"
      data-node-id="95:5256"
      data-name="CC-ASG-03__Admin__Ready"
    >
      <div className="mb-3">
        <Link
          href={initialAssignment ? `/assignments/${initialAssignment.id}` : "/assignments"}
          className="text-[13px] font-semibold text-[#164D53] hover:text-[#0B0C0E]"
        >
          ← Back
        </Link>
      </div>

      <h1
        className="text-[28px] font-bold text-[#0B0C0E] tracking-[-0.1px] leading-[36px] mb-6"
        data-node-id="95:5295"
      >
        Create / Edit Assignment
      </h1>

      {errorMessage && (
        <div
          role="alert"
          className="mb-5 p-4 bg-[#FEECEC] border border-[#FCA5A5] rounded-[10px] text-[14px] text-[#991B1B]"
        >
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Booking scope row */}
        <div className="bg-white border border-[#DDD8CF] rounded-[12px] p-5 shadow-xs space-y-5">
          <div>
            <label
              htmlFor="asg-booking-select"
              className="block text-[14px] font-semibold text-[#0B0C0E] mb-1.5"
            >
              Booking
            </label>
            <select
              id="asg-booking-select"
              value={bookingId}
              disabled={mode === "edit"}
              onChange={(e) => setBookingId(e.target.value)}
              className="w-full h-[48px] px-3.5 bg-white border border-[#DDD8CF] rounded-[8px] text-[15px] text-[#0B0C0E] disabled:bg-[#F5F2EB] focus:outline-none focus:border-[#0B0C0E]"
            >
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.reference} — {b.serviceName} ({b.customerName} · {b.lifecycleStatus})
                </option>
              ))}
            </select>
            {bookingVendorId && (
              <p className="text-[12px] font-medium text-[#5B616B] mt-1">
                Target booking vendor scope: {bookingVendorId}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="asg-staff-select"
                className="block text-[14px] font-semibold text-[#0B0C0E] mb-1.5"
              >
                Staff user
              </label>
              <select
                id="asg-staff-select"
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                className="w-full h-[48px] px-3.5 bg-white border border-[#DDD8CF] rounded-[8px] text-[15px] text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
              >
                <option value="">Select eligible operational user...</option>
                {eligibleStaff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.staffType} · {s.employeeCode})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="asg-asset-select"
                className="block text-[14px] font-semibold text-[#0B0C0E] mb-1.5"
              >
                Asset
              </label>
              <select
                id="asg-asset-select"
                value={assetId}
                onChange={(e) => setAssetId(e.target.value)}
                className="w-full h-[48px] px-3.5 bg-white border border-[#DDD8CF] rounded-[8px] text-[15px] text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
              >
                <option value="">Optional asset (None)</option>
                {eligibleAssets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.code} · {a.ownerType})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="asg-type-select"
                className="block text-[14px] font-semibold text-[#0B0C0E] mb-1.5"
              >
                Assignment type
              </label>
              <select
                id="asg-type-select"
                value={assignmentType}
                onChange={(e) => setAssignmentType(e.target.value as AssignmentType)}
                className="w-full h-[48px] px-3.5 bg-white border border-[#DDD8CF] rounded-[8px] text-[15px] text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
              >
                {APPROVED_ASSIGNMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t === "DRIVER"
                      ? "Driver / Chauffeur (DRIVER)"
                      : "Operational Staff (OPERATIONAL)"}
                  </option>
                ))}
              </select>
            </div>

            {mode === "edit" && (
              <div>
                <label
                  htmlFor="asg-status-select"
                  className="block text-[14px] font-semibold text-[#0B0C0E] mb-1.5"
                >
                  Assignment status
                </label>
                <select
                  id="asg-status-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as AssignmentStatus)}
                  className="w-full h-[48px] px-3.5 bg-white border border-[#DDD8CF] rounded-[8px] text-[15px] text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
                >
                  {APPROVED_ASSIGNMENT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Schedule block */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label
                htmlFor="asg-start-input"
                className="block text-[14px] font-semibold text-[#0B0C0E] mb-1.5"
              >
                Schedule start (UTC)
              </label>
              <input
                id="asg-start-input"
                type="datetime-local"
                value={startsAtInput}
                onChange={(e) => setStartsAtInput(e.target.value)}
                className="w-full h-[48px] px-3.5 bg-white border border-[#DDD8CF] rounded-[8px] text-[15px] text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
              />
              <p className="text-[12px] font-medium text-[#5B616B] mt-1">Service local time</p>
            </div>

            <div>
              <label
                htmlFor="asg-end-input"
                className="block text-[14px] font-semibold text-[#0B0C0E] mb-1.5"
              >
                Schedule end (UTC)
              </label>
              <input
                id="asg-end-input"
                type="datetime-local"
                value={endsAtInput}
                onChange={(e) => setEndsAtInput(e.target.value)}
                className="w-full h-[48px] px-3.5 bg-white border border-[#DDD8CF] rounded-[8px] text-[15px] text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
              />
            </div>

            <div>
              <label
                htmlFor="asg-tz-input"
                className="block text-[14px] font-semibold text-[#0B0C0E] mb-1.5"
              >
                IANA timezone
              </label>
              <input
                id="asg-tz-input"
                type="text"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                placeholder="America/New_York"
                className="w-full h-[48px] px-3.5 bg-white border border-[#DDD8CF] rounded-[8px] text-[15px] text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="asg-pickup-input"
                className="block text-[14px] font-semibold text-[#0B0C0E] mb-1.5"
              >
                Pickup
              </label>
              <input
                id="asg-pickup-input"
                type="text"
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                placeholder="Origin / FBO / Terminal"
                className="w-full h-[48px] px-3.5 bg-white border border-[#DDD8CF] rounded-[8px] text-[15px] text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
              />
            </div>

            <div>
              <label
                htmlFor="asg-dropoff-input"
                className="block text-[14px] font-semibold text-[#0B0C0E] mb-1.5"
              >
                Drop-off
              </label>
              <input
                id="asg-dropoff-input"
                type="text"
                value={dropoffLocation}
                onChange={(e) => setDropoffLocation(e.target.value)}
                placeholder="Destination / Hotel / Estate"
                className="w-full h-[48px] px-3.5 bg-white border border-[#DDD8CF] rounded-[8px] text-[15px] text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="asg-flight-input"
              className="block text-[14px] font-semibold text-[#0B0C0E] mb-1.5"
            >
              Flight info
            </label>
            <input
              id="asg-flight-input"
              type="text"
              value={flightInfo}
              onChange={(e) => setFlightInfo(e.target.value)}
              placeholder="Optional flight / tail reference"
              className="w-full h-[48px] px-3.5 bg-white border border-[#DDD8CF] rounded-[8px] text-[15px] text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={isSubmitting}
            className="h-[48px] px-[24px] bg-[#0B0C0E] hover:bg-[#17191D] text-white text-[14px] font-semibold rounded-[12px] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isSubmitting ? "Saving..." : "Save assignment"}
          </button>
          <Link
            href={initialAssignment ? `/assignments/${initialAssignment.id}` : "/assignments"}
            className="h-[48px] px-[24px] bg-white border border-[#A6A19A] hover:bg-[#FAF8F4] text-[#0B0C0E] text-[14px] font-semibold rounded-[12px] inline-flex items-center justify-center transition-colors"
          >
            Cancel
          </Link>
        </div>

        <p className="text-[12px] font-medium text-[#5B616B]">
          Validate target staff, booking relationship, asset scope and schedule. Booking state
          remains separate.
        </p>
      </form>
    </div>
  );
}
