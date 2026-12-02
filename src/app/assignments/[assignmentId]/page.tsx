"use client";

import { CommandCenterShell } from "@/components/layout/CommandCenterShell";
import { AccessDeniedState } from "@/components/ui";
import { useSession } from "@/lib/auth/session";
import { assignmentRepository } from "@/lib/mock/assignments";
import { hasEffectivePermission } from "@/lib/permissions/effective-permissions";
import {
  APPROVED_NOTE_VISIBILITY_SCOPES,
  type AssignmentView,
  type NoteVisibilityScope,
} from "@/types";
import Link from "next/link";
import { useParams } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";

export default function AssignmentDetailPage() {
  const params = useParams();
  const assignmentId = typeof params?.assignmentId === "string" ? params.assignmentId : "";
  const { user } = useSession();

  const [assignment, setAssignment] = useState<AssignmentView | null | undefined>(undefined);
  const [accessError, setAccessError] = useState<string | null>(null);

  // Operational note composer state
  const [noteBody, setNoteBody] = useState("");
  const [visibilityScope, setVisibilityScope] = useState<NoteVisibilityScope>("ASSIGNED_STAFF");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [noteSuccess, setNoteSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!assignmentId) return;

    const load = () => {
      if (!user) {
        setAssignment(undefined);
        return;
      }
      try {
        const res = assignmentRepository.getAssignmentById(user, assignmentId);
        setAssignment(res || null);
        setAccessError(null);
      } catch (err) {
        setAssignment(null);
        setAccessError(err instanceof Error ? err.message : "Unauthorized assignment access.");
      }
    };

    load();
    const unsub = assignmentRepository.subscribe(load);
    return () => unsub();
  }, [assignmentId, user]);

  useEffect(() => {
    if (user?.role === "VENDOR" && visibilityScope === "INTERNAL") {
      setVisibilityScope("VENDOR");
    }
  }, [user, visibilityScope]);

  const handleAddNote = (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!user || !assignment) return;

    setNoteError(null);
    setNoteSuccess(null);

    try {
      assignmentRepository.addOperationalNote(user, {
        assignmentId: assignment.id,
        note: noteBody,
        visibilityScope,
      });
      setNoteBody("");
      setNoteSuccess("Operational note added.");
    } catch (err) {
      setNoteError(err instanceof Error ? err.message : "Unable to add operational note.");
    }
  };

  if (user && accessError) {
    return (
      <CommandCenterShell>
        <div className="p-[32px] max-w-[1140px]">
          <AccessDeniedState title="Assignment Access Denied" description={accessError} />
        </div>
      </CommandCenterShell>
    );
  }

  if (assignment === undefined) {
    return (
      <CommandCenterShell>
        <div className="p-[32px] text-sm text-[#5B616B]">Loading assignment details...</div>
      </CommandCenterShell>
    );
  }

  if (assignment === null) {
    return (
      <CommandCenterShell>
        <div className="p-[32px] max-w-[820px]">
          <div className="bg-white border border-[#DDD8CF] rounded-[12px] p-8 text-center space-y-4">
            <h2 className="text-xl font-bold text-[#0B0C0E]">Assignment Not Found</h2>
            <p className="text-sm text-[#5B616B]">
              Operational assignment &ldquo;{assignmentId}&rdquo; could not be located.
            </p>
            <Link
              href="/assignments"
              className="inline-flex items-center px-4 py-2 bg-[#0B0C0E] text-white text-xs font-semibold rounded-[8px]"
            >
              Return to Assignments List
            </Link>
          </div>
        </div>
      </CommandCenterShell>
    );
  }

  const canManage = user ? hasEffectivePermission(user, "assignment.manage") : false;
  const availableScopes =
    user?.role === "VENDOR"
      ? APPROVED_NOTE_VISIBILITY_SCOPES.filter((s) => s !== "INTERNAL")
      : APPROVED_NOTE_VISIBILITY_SCOPES;

  return (
    <CommandCenterShell>
      <div
        className="p-[32px] max-w-[1160px] w-full"
        data-node-id="95:5174"
        data-name="CC-ASG-02__Admin__Ready"
      >
        {/* Breadcrumb */}
        <div className="mb-3">
          <Link
            href="/assignments"
            className="text-[13px] font-semibold text-[#164D53] hover:text-[#0B0C0E]"
          >
            ← Back to Assignments List
          </Link>
        </div>

        {/* Heading & Canonical Status Pill */}
        <div className="mb-5">
          <h1
            className="text-[28px] font-bold text-[#0B0C0E] tracking-[-0.1px] leading-[36px]"
            data-node-id="95:5213"
          >
            Assignment Detail
          </h1>
          <div className="mt-2.5 flex items-center gap-3">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEE9E0] text-[12px] font-semibold text-[#0B0C0E]"
              data-node-id="20:162"
            >
              <span className="w-2 h-2 rounded-full bg-[#164D53]" />
              {assignment.status}
            </span>
            <span className="text-xs font-mono text-[#5B616B]">
              {assignment.code} · v{assignment.version}
            </span>
          </div>
        </div>

        {/* Two Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
          {/* Card 1: Operational assignment */}
          <div
            className="lg:col-span-7 bg-white border border-[#DDD8CF] rounded-[12px] p-5 shadow-card"
            data-node-id="95:5217"
          >
            <h2 className="text-[18px] font-semibold text-[#0B0C0E] leading-[26px] mb-5">
              Operational assignment
            </h2>

            <div className="space-y-4 text-[14px]">
              <div className="flex flex-col sm:flex-row sm:items-center py-2 border-b border-[#FAF8F4]">
                <span className="w-[180px] text-[13px] font-semibold text-[#5B616B] shrink-0">
                  Booking
                </span>
                <Link
                  href={`/bookings/${assignment.bookingId}`}
                  className="text-[#164D53] font-semibold hover:underline"
                >
                  {assignment.bookingReference} · {assignment.serviceName}
                </Link>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center py-2 border-b border-[#FAF8F4]">
                <span className="w-[180px] text-[13px] font-semibold text-[#5B616B] shrink-0">
                  Staff user
                </span>
                <span className="text-[#0B0C0E] font-medium">
                  {assignment.staffName} ({assignment.staffRoleLabel})
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center py-2 border-b border-[#FAF8F4]">
                <span className="w-[180px] text-[13px] font-semibold text-[#5B616B] shrink-0">
                  Asset
                </span>
                <span className="text-[#0B0C0E]">
                  {assignment.assetName
                    ? `${assignment.assetName} (${assignment.assetCode})`
                    : "None assigned"}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center py-2 border-b border-[#FAF8F4]">
                <span className="w-[180px] text-[13px] font-semibold text-[#5B616B] shrink-0">
                  Type
                </span>
                <span className="text-[#0B0C0E] font-medium">
                  {assignment.assignmentType === "DRIVER"
                    ? "Driver / Chauffeur (DRIVER)"
                    : "Operational Staff (OPERATIONAL)"}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center py-2 border-b border-[#FAF8F4]">
                <span className="w-[180px] text-[13px] font-semibold text-[#5B616B] shrink-0">
                  Schedule
                </span>
                <span className="text-[#0B0C0E]">
                  {assignment.scheduleDisplay} ({assignment.timezone})
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-start py-2">
                <span className="w-[180px] text-[13px] font-semibold text-[#5B616B] shrink-0">
                  Locations
                </span>
                <div className="text-[#0B0C0E] space-y-1">
                  <div>
                    <span className="text-xs font-semibold text-[#5B616B]">Pickup: </span>
                    {assignment.pickupLocation || "—"}
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-[#5B616B]">Drop-off: </span>
                    {assignment.dropoffLocation || "—"}
                  </div>
                  {assignment.flightInfo && (
                    <div>
                      <span className="text-xs font-semibold text-[#5B616B]">Flight info: </span>
                      {assignment.flightInfo}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Customer & notes */}
          <div
            className="lg:col-span-5 bg-white border border-[#DDD8CF] rounded-[12px] p-5 shadow-card flex flex-col justify-between"
            data-node-id="95:5231"
          >
            <div>
              <h2 className="text-[18px] font-semibold text-[#0B0C0E] leading-[26px] mb-5">
                Customer &amp; notes
              </h2>

              <div className="space-y-3 text-[14px] mb-5">
                <div className="flex items-start py-1.5 border-b border-[#FAF8F4]">
                  <span className="w-[140px] text-[13px] font-semibold text-[#5B616B] shrink-0">
                    Customer
                  </span>
                  <span className="text-[#0B0C0E] font-medium">{assignment.customerName}</span>
                </div>

                <div className="flex items-start py-1.5 border-b border-[#FAF8F4]">
                  <span className="w-[140px] text-[13px] font-semibold text-[#5B616B] shrink-0">
                    Contact actions
                  </span>
                  <div className="flex-1">
                    {assignment.contactAuthorized && assignment.customerPhone ? (
                      <div className="space-y-2">
                        <p className="text-[13px] font-mono text-[#0B0C0E]">
                          {assignment.customerPhone}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <a
                            href={assignment.tapToCallUri}
                            className="px-2.5 py-1 bg-[#E6F2EC] text-[#1F6B4A] border border-[#A6F4C5] rounded-[6px] text-xs font-semibold hover:opacity-90"
                          >
                            Tap-to-Call
                          </a>
                          <a
                            href={assignment.whatsappUri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 bg-[#EFF8FF] text-[#175CD3] border border-[#B2DDFF] rounded-[6px] text-xs font-semibold hover:opacity-90"
                          >
                            WhatsApp
                          </a>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-[6px] p-2">
                        {assignment.contactRestrictedReason || "Withheld until authorized."}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Operational note composer */}
              <form id="assignment-note-form" onSubmit={handleAddNote} className="space-y-3">
                <h3 className="text-[14px] font-semibold text-[#0B0C0E]">
                  Operational note composer
                </h3>

                {noteError && (
                  <div
                    role="alert"
                    className="p-2.5 bg-[#FEECEC] border border-[#FCA5A5] rounded-[8px] text-xs text-[#991B1B]"
                  >
                    {noteError}
                  </div>
                )}
                {noteSuccess && (
                  <div className="p-2.5 bg-[#ECFDF3] border border-[#A6F4C5] rounded-[8px] text-xs text-[#027A48]">
                    {noteSuccess}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="assignment-note-input"
                    className="block text-[13px] font-semibold text-[#0B0C0E] mb-1"
                  >
                    Note
                  </label>
                  <textarea
                    id="assignment-note-input"
                    rows={3}
                    maxLength={4000}
                    value={noteBody}
                    onChange={(e) => setNoteBody(e.target.value)}
                    placeholder="Operational dispatch handoff instructions (max 4000 chars)..."
                    className="w-full p-3 bg-white border border-[#DDD8CF] rounded-[8px] text-[14px] text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="assignment-note-scope"
                    className="block text-[13px] font-semibold text-[#0B0C0E] mb-1"
                  >
                    Visibility scope
                  </label>
                  <select
                    id="assignment-note-scope"
                    value={visibilityScope}
                    onChange={(e) => setVisibilityScope(e.target.value as NoteVisibilityScope)}
                    className="w-full h-[44px] px-3 bg-white border border-[#DDD8CF] rounded-[8px] text-[14px] text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
                  >
                    {availableScopes.map((scope) => (
                      <option key={scope} value={scope}>
                        {scope}
                      </option>
                    ))}
                  </select>
                </div>
              </form>

              {assignment.notes.length > 0 && (
                <div className="mt-4 pt-3 border-t border-[#EEE9E0] space-y-2 max-h-36 overflow-y-auto">
                  {assignment.notes.map((n) => (
                    <div
                      key={n.id}
                      className="p-2.5 bg-[#FAF8F4] border border-[#DDD8CF] rounded-[8px] text-xs"
                    >
                      <div className="flex items-center justify-between text-[#5B616B] mb-1">
                        <span className="font-semibold text-[#0B0C0E]">{n.authorName}</span>
                        <span className="px-1.5 py-0.5 rounded bg-[#EEE9E0] text-[10px] font-semibold">
                          {n.visibilityScope}
                        </span>
                      </div>
                      <p className="text-[#0B0C0E]">{n.note}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Actions + Scope Guard Card */}
        <div className="flex flex-col lg:flex-row lg:items-start gap-6">
          <div className="flex items-center gap-4 shrink-0 pt-2">
            {canManage && (
              <Link
                href={`/assignments/${assignment.id}/edit`}
                className="h-[48px] px-[24px] bg-[#0B0C0E] hover:bg-[#17191D] text-white text-[14px] font-semibold rounded-[12px] inline-flex items-center justify-center transition-colors"
                data-node-id="14:2"
              >
                Edit / reassign
              </Link>
            )}
            <button
              type="submit"
              form="assignment-note-form"
              className="h-[48px] px-[24px] bg-white border border-[#A6A19A] hover:bg-[#FAF8F4] text-[#0B0C0E] text-[14px] font-semibold rounded-[12px] inline-flex items-center justify-center transition-colors cursor-pointer"
              data-node-id="14:14"
            >
              Add note
            </button>
          </div>

          <div
            className="flex-1 bg-white border border-[#DDD8CF] rounded-[12px] p-4 shadow-xs"
            data-node-id="95:5253"
          >
            <h3 className="text-[18px] font-semibold text-[#0B0C0E] leading-[26px]">Scope guard</h3>
            <p className="text-[12px] font-medium text-[#5B616B] leading-[18px] mt-1">
              No internal booking finance is exposed here. Generic notes center/history is not
              invented beyond the supported assignment-note action.
            </p>
          </div>
        </div>
      </div>
    </CommandCenterShell>
  );
}
