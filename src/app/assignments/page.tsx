"use client";

import { CommandCenterShell } from "@/components/layout/CommandCenterShell";
import { AccessDeniedState } from "@/components/ui";
import { useSession } from "@/lib/auth/session";
import { assignmentRepository } from "@/lib/mock/assignments";
import { hasEffectivePermission } from "@/lib/permissions/effective-permissions";
import {
  APPROVED_ASSIGNMENT_STATUSES,
  APPROVED_ASSIGNMENT_TYPES,
  type AssignmentStatus,
  type AssignmentType,
  type AssignmentView,
} from "@/types";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function AssignmentsListPage() {
  const { user } = useSession();
  const [assignments, setAssignments] = useState<AssignmentView[]>([]);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");

  useEffect(() => {
    const loadAssignments = () => {
      if (!user) {
        setAssignments([]);
        return;
      }
      try {
        const list = assignmentRepository.listAssignments(user, {
          search: searchQuery.trim() || undefined,
          status: statusFilter === "ALL" ? "ALL" : (statusFilter as AssignmentStatus),
          assignmentType: typeFilter === "ALL" ? "ALL" : (typeFilter as AssignmentType),
        });
        setAssignments(list);
        setAccessError(null);
      } catch (err) {
        setAssignments([]);
        setAccessError(err instanceof Error ? err.message : "Unauthorized access.");
      }
    };

    loadAssignments();
    const unsub = assignmentRepository.subscribe(loadAssignments);
    return () => unsub();
  }, [user, searchQuery, statusFilter, typeFilter]);

  const canCreate = user ? hasEffectivePermission(user, "assignment.create") : false;

  const getStatusBadgeStyle = (status: AssignmentStatus) => {
    switch (status) {
      case "COMPLETED":
        return "bg-[#ECFDF3] text-[#027A48] border-[#A6F4C5]";
      case "IN_PROGRESS":
      case "EN_ROUTE":
      case "ARRIVED":
        return "bg-[#EFF8FF] text-[#175CD3] border-[#B2DDFF]";
      case "UNABLE_TO_COMPLETE":
        return "bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]";
      default:
        return "bg-[#EEE9E0] text-[#0B0C0E] border-[#DDD8CF]";
    }
  };

  if (user && accessError) {
    return (
      <CommandCenterShell>
        <div className="p-[32px] max-w-[1160px] w-full">
          <AccessDeniedState title="Assignments Access Restricted" description={accessError} />
        </div>
      </CommandCenterShell>
    );
  }

  return (
    <CommandCenterShell>
      <div
        className="p-[32px] max-w-[1180px] w-full"
        data-node-id="95:5058"
        data-name="CC-ASG-01__Admin__Ready"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1
              className="text-[28px] font-bold text-[#0B0C0E] tracking-[-0.1px] leading-[36px]"
              data-node-id="95:5097"
            >
              Assignments List
            </h1>
            <p className="text-[14px] text-[#5B616B] mt-1">
              Operational dispatch across Drivers and Field Staff within booking &amp; asset scope
            </p>
          </div>

          {canCreate && (
            <Link
              href="/assignments/create"
              className="h-[48px] px-[24px] bg-[#0B0C0E] hover:bg-[#17191D] text-white text-[14px] font-semibold rounded-[12px] inline-flex items-center justify-center transition-colors shadow-sm"
              data-node-id="14:2"
            >
              Create assignment
            </Link>
          )}
        </div>

        {/* Filters */}
        <div className="bg-white border border-[#DDD8CF] rounded-[12px] p-4 mb-6 shadow-xs flex flex-col md:flex-row gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search assignment code, booking ref, staff, or asset..."
            className="flex-1 h-[40px] px-3.5 bg-white border border-[#DDD8CF] rounded-[8px] text-[14px] text-[#0B0C0E] placeholder-[#5B616B] focus:outline-none focus:border-[#0B0C0E]"
          />
          <select
            aria-label="Filter by assignment type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-[40px] px-3 bg-white border border-[#DDD8CF] rounded-[8px] text-[13px] font-medium text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
          >
            <option value="ALL">All Types (DRIVER / OPERATIONAL)</option>
            {APPROVED_ASSIGNMENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by assignment status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-[40px] px-3 bg-white border border-[#DDD8CF] rounded-[8px] text-[13px] font-medium text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
          >
            <option value="ALL">All Statuses</option>
            {APPROVED_ASSIGNMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Assignments Table */}
        <div
          className="bg-white border border-[#DDD8CF] rounded-[12px] overflow-hidden shadow-card mb-6"
          data-node-id="95:5100"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EEE9E0] h-[52px] border-b border-[#DDD8CF] text-[13px] font-semibold text-[#5B616B] tracking-[0.15px]">
                  <th className="px-4">Assignment</th>
                  <th className="px-4">Booking</th>
                  <th className="px-4">Staff</th>
                  <th className="px-4">Asset</th>
                  <th className="px-4">Type</th>
                  <th className="px-4">Status</th>
                  <th className="px-4">Schedule</th>
                  <th className="px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8CF] text-[14px]">
                {assignments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-[#5B616B] text-sm">
                      No operational assignments match the current filters and role scope.
                    </td>
                  </tr>
                ) : (
                  assignments.map((asg) => (
                    <tr key={asg.id} className="hover:bg-[#FAF8F4] transition-colors h-[58px]">
                      <td className="px-4 font-semibold text-[#0B0C0E]">{asg.code}</td>
                      <td className="px-4">
                        <Link
                          href={`/bookings/${asg.bookingId}`}
                          className="text-[#164D53] font-medium hover:underline"
                        >
                          {asg.bookingReference}
                        </Link>
                      </td>
                      <td className="px-4 text-[#0B0C0E]">{asg.staffName}</td>
                      <td className="px-4 text-[#5B616B]">
                        {asg.assetName ? `${asg.assetName} (${asg.assetCode})` : "—"}
                      </td>
                      <td className="px-4 text-[13px] font-medium text-[#0B0C0E]">
                        {asg.assignmentType}
                      </td>
                      <td className="px-4">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusBadgeStyle(asg.status)}`}
                        >
                          {asg.status}
                        </span>
                      </td>
                      <td className="px-4 text-[13px] text-[#0B0C0E]">{asg.scheduleDisplay}</td>
                      <td className="px-4 text-right">
                        <Link
                          href={`/assignments/${asg.id}`}
                          className="text-[#164D53] font-semibold text-[14px] hover:underline"
                        >
                          Open ›
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Scope & Privacy Footer Notice */}
        <p className="text-[12px] font-medium text-[#5B616B] leading-[18px]">
          Vendor remains own booking/operations scope. Customer contact is shown only when
          authorized and operationally necessary.
        </p>
      </div>
    </CommandCenterShell>
  );
}
