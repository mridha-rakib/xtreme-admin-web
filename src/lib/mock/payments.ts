import { bookingRepository, getVendorIdForBooking } from "@/lib/mock/bookings";
import { hasEffectivePermission } from "@/lib/permissions/effective-permissions";
import type { AuthorizedActor } from "@/types";
import type { InitiateRefundParams, PaymentRecord, RefundRecord } from "@/types/payment";

export class PaymentValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaymentValidationError";
  }
}

export class UnauthorizedRefundRoleError extends Error {
  constructor(role: string) {
    super(
      `Role '${role}' is not authorized to initiate refunds. Refund management requires Admin or Super Admin privileges.`,
    );
    this.name = "UnauthorizedRefundRoleError";
  }
}

export class UnauthorizedPaymentAccessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnauthorizedPaymentAccessError";
  }
}

const INITIAL_PAYMENTS: PaymentRecord[] = [
  {
    id: "pmt_018_1",
    bookingId: "bkg_018",
    bookingReference: "XC-261124-018",
    purpose: "FULL",
    amount: 185,
    currency: "USD",
    status: "CAPTURED",
    providerRef: "ch_3O7q8L2eZvKYlo2C0p",
    providerStatus: "succeeded",
    settledAmount: 185,
    refundedAmount: 0,
    pendingRefundAmount: 0,
    refundableRemainder: 185,
    refunds: [],
    createdAt: "2026-11-23T18:05:00Z",
    updatedAt: "2026-11-23T18:05:00Z",
  },
  {
    id: "pmt_017_1",
    bookingId: "bkg_017",
    bookingReference: "XC-261124-017",
    purpose: "DEPOSIT",
    amount: 300,
    currency: "USD",
    status: "CAPTURED",
    providerRef: "ch_3O7m9B1aZvKYlo2D1q",
    providerStatus: "succeeded",
    settledAmount: 300,
    refundedAmount: 0,
    pendingRefundAmount: 0,
    refundableRemainder: 300,
    refunds: [],
    createdAt: "2026-11-22T14:35:00Z",
    updatedAt: "2026-11-22T14:35:00Z",
  },
  {
    id: "pmt_017_2",
    bookingId: "bkg_017",
    bookingReference: "XC-261124-017",
    purpose: "BALANCE",
    amount: 350,
    currency: "USD",
    status: "AUTHORIZED",
    providerRef: "pi_3O7m9B1aZvKYlo2D1b",
    providerStatus: "requires_capture",
    settledAmount: 0,
    refundedAmount: 0,
    pendingRefundAmount: 0,
    refundableRemainder: 0,
    refunds: [],
    createdAt: "2026-11-22T14:35:00Z",
    updatedAt: "2026-11-22T14:35:00Z",
  },
  {
    id: "pmt_016_1",
    bookingId: "bkg_016",
    bookingReference: "XC-261124-016",
    purpose: "FULL",
    amount: 2400,
    currency: "USD",
    status: "PAYMENT_DUE",
    providerRef: "pi_3O7k2A9cZvKYlo2E3f",
    providerStatus: "requires_payment_method",
    settledAmount: 0,
    refundedAmount: 0,
    pendingRefundAmount: 0,
    refundableRemainder: 0,
    refunds: [],
    createdAt: "2026-11-23T09:00:00Z",
    updatedAt: "2026-11-23T09:00:00Z",
  },
];

export class PaymentRepository {
  private payments: PaymentRecord[];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.payments = JSON.parse(JSON.stringify(INITIAL_PAYMENTS));
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    for (const fn of this.listeners) {
      fn();
    }
  }

  private requireActiveActor(actor: AuthorizedActor | null | undefined): AuthorizedActor {
    if (!actor || !actor.role || actor.status === "SUSPENDED") {
      throw new UnauthorizedPaymentAccessError(
        "Authentication required: Active actor context required to access payment records.",
      );
    }
    if ((actor.role as string) === "DRIVER" || (actor.role as string) === "STAFF") {
      throw new UnauthorizedPaymentAccessError(
        `Role "${actor.role}" is strictly barred from payment records and financial administration.`,
      );
    }
    return actor;
  }

  public listPayments(actor?: AuthorizedActor | null): PaymentRecord[] {
    const authActor = this.requireActiveActor(actor);

    if (authActor.role === "VENDOR") {
      if (!authActor.vendorId) {
        throw new UnauthorizedPaymentAccessError(
          "Vendor actor has no associated vendor organization membership.",
        );
      }
      return this.payments
        .filter((p) => {
          const b = bookingRepository.getBookingById(p.bookingId);
          if (!b) return false;
          const vendorId = getVendorIdForBooking(b);
          return Boolean(vendorId && vendorId.toLowerCase() === authActor.vendorId?.toLowerCase());
        })
        .map((p) => structuredClone(p));
    }

    if (
      authActor.role !== "SUPER_ADMIN" &&
      authActor.role !== "ADMIN" &&
      authActor.role !== "CONCIERGE" &&
      !hasEffectivePermission(authActor, "refund.view") &&
      !hasEffectivePermission(authActor, "report.finance.view")
    ) {
      throw new UnauthorizedPaymentAccessError(
        `Role "${authActor.role}" is not permitted to list payment transactions.`,
      );
    }

    return this.payments.map((p) => structuredClone(p));
  }

  public getPaymentById(
    paymentId: string,
    actor?: AuthorizedActor | null,
  ): PaymentRecord | undefined {
    const authActor = this.requireActiveActor(actor);
    const p = this.payments.find((item) => item.id === paymentId);
    if (!p) return undefined;

    if (authActor.role === "VENDOR") {
      if (!authActor.vendorId) {
        throw new UnauthorizedPaymentAccessError(
          "Vendor actor has no associated vendor organization membership.",
        );
      }
      const b = bookingRepository.getBookingById(p.bookingId);
      const vendorId = b ? getVendorIdForBooking(b) : undefined;
      if (!vendorId || vendorId.toLowerCase() !== authActor.vendorId.toLowerCase()) {
        throw new UnauthorizedPaymentAccessError(
          "Unauthorized: Cannot access payment belonging to another vendor organization.",
        );
      }
    }

    return structuredClone(p);
  }

  public listPaymentsByBooking(bookingId: string, actor?: AuthorizedActor | null): PaymentRecord[] {
    const authActor = this.requireActiveActor(actor);

    if (authActor.role === "VENDOR") {
      if (!authActor.vendorId) {
        throw new UnauthorizedPaymentAccessError(
          "Vendor actor has no associated vendor organization membership.",
        );
      }
      const b = bookingRepository.getBookingById(bookingId);
      const vendorId = b ? getVendorIdForBooking(b) : undefined;
      if (!vendorId || vendorId.toLowerCase() !== authActor.vendorId.toLowerCase()) {
        throw new UnauthorizedPaymentAccessError(
          "Unauthorized: Cannot access payments for another vendor organization.",
        );
      }
    }

    return this.payments.filter((p) => p.bookingId === bookingId).map((p) => structuredClone(p));
  }

  public registerPendingRefund(
    actor: AuthorizedActor | null | undefined,
    paymentId: string,
    pendingAmount: number,
  ): PaymentRecord {
    const authActor = this.requireActiveActor(actor);
    if (!hasEffectivePermission(authActor, "refund.create")) {
      throw new UnauthorizedRefundRoleError(authActor.role);
    }
    const payment = this.payments.find((item) => item.id === paymentId);
    if (!payment) {
      throw new PaymentValidationError(`Payment not found: ${paymentId}`);
    }
    if (!Number.isFinite(pendingAmount) || pendingAmount < 0) {
      throw new PaymentValidationError("Pending refund amount must be a non-negative number.");
    }
    payment.pendingRefundAmount = pendingAmount;
    payment.refundableRemainder = Math.max(
      0,
      payment.settledAmount - payment.refundedAmount - payment.pendingRefundAmount,
    );
    payment.updatedAt = new Date().toISOString();
    this.notify();
    return structuredClone(payment);
  }

  public initiateRefund(
    params: InitiateRefundParams,
    actor?: AuthorizedActor | null,
  ): RefundRecord {
    // Reject missing or unauthenticated actors explicitly — do NOT trust params.requestedByRole
    if (!actor || !actor.role || actor.status === "SUSPENDED") {
      throw new UnauthorizedRefundRoleError(actor?.role || "UNAUTHENTICATED");
    }

    // Check canonical permission refund.create (respects DENY overrides & suspended status)
    if (!hasEffectivePermission(actor, "refund.create")) {
      throw new UnauthorizedRefundRoleError(actor.role);
    }

    const payment = this.payments.find((item) => item.id === params.paymentId);
    if (!payment) {
      throw new PaymentValidationError(`Payment not found: ${params.paymentId}`);
    }

    const effectiveRole = actor.role;

    if (payment.status !== "CAPTURED" && payment.settledAmount <= 0) {
      throw new PaymentValidationError(
        `Cannot refund payment in '${payment.status}' status. Only captured/settled payments are eligible for refund.`,
      );
    }

    if (
      typeof params.amount !== "number" ||
      !Number.isFinite(params.amount) ||
      params.amount <= 0
    ) {
      throw new PaymentValidationError(
        "Refund amount must be a finite number strictly greater than 0.",
      );
    }

    if (!params.reason || !params.reason.trim()) {
      throw new PaymentValidationError("Refund operational reason is required.");
    }

    if (params.amount > Number.MAX_SAFE_INTEGER) {
      throw new PaymentValidationError("Refund amount exceeds maximum safe numerical limit.");
    }

    const cur = payment.currency.toUpperCase().trim();
    if (cur === "XOF" && !Number.isInteger(params.amount)) {
      throw new PaymentValidationError(
        "XOF is a zero-decimal integer currency. Fractional refund amounts are not permitted.",
      );
    }
    const str = params.amount.toString();
    const dotIdx = str.indexOf(".");
    if (dotIdx !== -1 && str.length - dotIdx - 1 > 2) {
      throw new PaymentValidationError(`Currency ${cur} supports a maximum of 2 decimal places.`);
    }

    const effectiveRefundable = Math.max(
      0,
      payment.settledAmount - payment.refundedAmount - payment.pendingRefundAmount,
    );

    if (params.amount > effectiveRefundable) {
      throw new PaymentValidationError(
        `Refund amount (${params.amount} ${payment.currency}) exceeds eligible refundable remainder (${effectiveRefundable} ${payment.currency}).`,
      );
    }

    const now = new Date().toISOString();
    const refundId = `ref_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`;

    const newRefund: RefundRecord = {
      id: refundId,
      paymentId: payment.id,
      bookingId: payment.bookingId,
      amount: params.amount,
      currency: payment.currency,
      reason: params.reason.trim(),
      status: "COMPLETED",
      requestedByRole: effectiveRole,
      createdAt: now,
      completedAt: now,
      reconciliationNotes: "Simulated gateway refund settlement completed",
    };

    payment.refunds.unshift(newRefund);
    payment.refundedAmount += params.amount;
    payment.refundableRemainder = Math.max(
      0,
      payment.settledAmount - payment.refundedAmount - payment.pendingRefundAmount,
    );
    payment.updatedAt = now;

    if (payment.refundableRemainder === 0 && payment.pendingRefundAmount === 0) {
      payment.status = "REFUNDED";
    }

    this.notify();
    return structuredClone(newRefund);
  }

  public resetDefaults(): void {
    this.payments = JSON.parse(JSON.stringify(INITIAL_PAYMENTS));
    this.notify();
  }
}

export const paymentRepository = new PaymentRepository();
