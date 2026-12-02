"use client";

import { CommandCenterShell } from "@/components/layout/CommandCenterShell";
import { AccessDeniedState } from "@/components/ui";
import { AccessSystemTabs } from "@/features/access/AccessSystemTabs";
import { useSession } from "@/lib/auth/session";
import { operationalUserRepository } from "@/lib/mock/operational-users";
import { hasEffectivePermission } from "@/lib/permissions/effective-permissions";
import {
  OPERATIONAL_ROLE_CODES,
  type OperationalRoleCode,
  type OperationalTeam,
  type OperationalUserStatus,
  type OperationalUserWithPermissions,
} from "@/types";
import Image from "next/image";
import { useEffect, useState } from "react";

export default function AccessDirectoryPage() {
  const { user } = useSession();

  const [users, setUsers] = useState<OperationalUserWithPermissions[]>([]);
  const [total, setTotal] = useState(0);
  const [accessError, setAccessError] = useState<string | null>(null);

  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [teamFilter, setTeamFilter] = useState<string>("ALL");
  const [overrideFilter, setOverrideFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "overrides" | undefined>(undefined);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Scope guard modals for CC-ACC-02 / CC-ACC-03 (beyond Batch 12 boundary)
  const [scopeModalTitle, setScopeModalTitle] = useState<string | null>(null);
  const [scopeModalMessage, setScopeModalMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadDirectory = () => {
      if (!user) {
        setUsers([]);
        setTotal(0);
        return;
      }
      try {
        const res = operationalUserRepository.listOperationalUsers(user, {
          role: roleFilter === "ALL" ? "ALL" : (roleFilter as OperationalRoleCode),
          status: statusFilter === "ALL" ? "ALL" : (statusFilter as OperationalUserStatus),
          team: teamFilter === "ALL" ? "ALL" : (teamFilter as OperationalTeam),
          overrideFilter: overrideFilter as "ALL" | "NONE" | "HAS_ALLOW" | "HAS_DENY" | "ANY",
          search: searchQuery.trim() || undefined,
          sortBy,
          sortOrder,
          page,
          pageSize,
        });
        setUsers(res.items);
        setTotal(res.total);
        setAccessError(null);
      } catch (err) {
        setUsers([]);
        setTotal(0);
        setAccessError(
          err instanceof Error ? err.message : "Unauthorized access to Operational Users.",
        );
      }
    };

    loadDirectory();
    const unsub = operationalUserRepository.subscribe(loadDirectory);
    return () => unsub();
  }, [
    user,
    roleFilter,
    statusFilter,
    teamFilter,
    overrideFilter,
    searchQuery,
    sortBy,
    sortOrder,
    page,
    pageSize,
  ]);

  const canManageAccess = user ? hasEffectivePermission(user, "access.manage") : false;

  const toggleSort = (field: "name" | "overrides") => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
    setPage(1);
  };

  const formatOverridesSummary = (u: OperationalUserWithPermissions) => {
    if (u.allowCount === 0 && u.denyCount === 0) return "None";
    const parts: string[] = [];
    if (u.allowCount > 0) parts.push(`${u.allowCount} allow`);
    if (u.denyCount > 0) parts.push(`${u.denyCount} deny`);
    return parts.join(" · ");
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const startEntry = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endEntry = Math.min(total, page * pageSize);

  if (user && (accessError || !canManageAccess)) {
    return (
      <CommandCenterShell>
        <div className="p-[32px] max-w-[1160px]">
          <AccessDeniedState
            title="Access Directory Restricted"
            description={
              accessError ||
              'Canonical permission "access.manage" (Super Admin) is required to view operational users and permission overrides.'
            }
          />
        </div>
      </CommandCenterShell>
    );
  }

  return (
    <CommandCenterShell>
      <div
        className="p-[28px] max-w-[1190px] w-full"
        data-node-id="97:5561"
        data-name="CC-ACC-01__Super_Admin__Ready"
      >
        {/* Top Title & Champagne + Create User CTA */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-5">
          <div>
            <h1
              className="text-[30px] font-bold text-[#0B0C0E] leading-tight"
              data-node-id="1144:7532"
            >
              Access
            </h1>
            <p className="text-[18px] text-[#0B0C0E] mt-1" data-node-id="1144:7533">
              Manage operational users, roles, permissions, and access overrides
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setScopeModalTitle("Provisioning Scope Boundary (CC-ACC-02)");
              setScopeModalMessage(
                "Create Operational User (CC-ACC-02) is scheduled for the subsequent phase. Only SUPER_ADMIN non-CUSTOMER provisioning is permitted when enabled.",
              );
            }}
            className="h-[48px] w-[180px] bg-[#A88343] hover:bg-[#947238] text-white text-[14px] font-semibold rounded-[9px] inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            data-node-id="1144:7534"
          >
            + Create User
          </button>
        </div>

        {/* Access / Notification Control Tabs */}
        <AccessSystemTabs />

        {/* 4 Filters Row matching Figma CC-ACC-01 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          {/* Filter 1: All Roles */}
          <div className="relative flex items-center h-[48px] bg-white border border-[#DDD8CF] rounded-[8px] px-3.5">
            <Image
              src="/icons/shield-gold.svg"
              alt=""
              width={20}
              height={20}
              className="shrink-0 mr-2.5"
            />
            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="w-full bg-transparent text-[13.8px] font-medium text-[#0B0C0E] appearance-none focus:outline-none pr-6 cursor-pointer"
            >
              <option value="ALL">All Roles</option>
              {OPERATIONAL_ROLE_CODES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <Image
              src="/icons/down.svg"
              alt=""
              width={16}
              height={16}
              className="pointer-events-none shrink-0"
            />
          </div>

          {/* Filter 2: All Statuses */}
          <div className="relative flex items-center h-[48px] bg-white border border-[#DDD8CF] rounded-[8px] px-3.5">
            <Image
              src="/icons/pulse-gold.svg"
              alt=""
              width={20}
              height={20}
              className="shrink-0 mr-2.5"
            />
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full bg-transparent text-[13.8px] font-medium text-[#0B0C0E] appearance-none focus:outline-none pr-6 cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
            <Image
              src="/icons/down.svg"
              alt=""
              width={16}
              height={16}
              className="pointer-events-none shrink-0"
            />
          </div>

          {/* Filter 3: All Teams */}
          <div className="relative flex items-center h-[48px] bg-white border border-[#DDD8CF] rounded-[8px] px-3.5">
            <Image
              src="/icons/users-gold.svg"
              alt=""
              width={20}
              height={20}
              className="shrink-0 mr-2.5"
            />
            <select
              aria-label="Filter by team"
              value={teamFilter}
              onChange={(e) => {
                setTeamFilter(e.target.value);
                setPage(1);
              }}
              className="w-full bg-transparent text-[13.8px] font-medium text-[#0B0C0E] appearance-none focus:outline-none pr-6 cursor-pointer"
            >
              <option value="ALL">All Teams</option>
              <option value="Operations">Operations</option>
              <option value="Concierge">Concierge</option>
              <option value="Vendor Ops">Vendor Ops</option>
              <option value="Finance">Finance</option>
              <option value="Executive">Executive</option>
            </select>
            <Image
              src="/icons/down.svg"
              alt=""
              width={16}
              height={16}
              className="pointer-events-none shrink-0"
            />
          </div>

          {/* Filter 4: All Overrides */}
          <div className="relative flex items-center h-[48px] bg-white border border-[#DDD8CF] rounded-[8px] px-3.5">
            <Image
              src="/icons/key-gold.svg"
              alt=""
              width={20}
              height={20}
              className="shrink-0 mr-2.5"
            />
            <select
              aria-label="Filter by overrides"
              value={overrideFilter}
              onChange={(e) => {
                setOverrideFilter(e.target.value);
                setPage(1);
              }}
              className="w-full bg-transparent text-[13.8px] font-medium text-[#0B0C0E] appearance-none focus:outline-none pr-6 cursor-pointer"
            >
              <option value="ALL">All Overrides</option>
              <option value="ANY">Has Overrides</option>
              <option value="HAS_ALLOW">Allow Overrides</option>
              <option value="HAS_DENY">Deny Overrides</option>
              <option value="NONE">No Overrides</option>
            </select>
            <Image
              src="/icons/down.svg"
              alt=""
              width={16}
              height={16}
              className="pointer-events-none shrink-0"
            />
          </div>
        </div>

        {/* Full Width Search Box */}
        <div
          className="relative flex items-center h-[45px] bg-white border border-[#DDD8CF] rounded-[9px] px-4 mb-6"
          data-node-id="1144:7563"
        >
          <Image
            src="/icons/search-gold.svg"
            alt=""
            width={22}
            height={22}
            className="shrink-0 mr-3"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search operational user, email, or role..."
            className="w-full bg-transparent text-[13.5px] text-[#0B0C0E] placeholder-[#5B616B] focus:outline-none"
          />
        </div>

        {/* Data Table */}
        <div
          className="bg-white border border-[#DDD8CF] rounded-[10px] overflow-hidden mb-5"
          data-node-id="1144:7568"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EEE9E0] h-[51px] border-b border-[#DDD8CF] text-[12.8px] font-semibold text-[#0B0C0E]">
                  <th className="px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort("name")}
                      className="inline-flex items-center gap-2 cursor-pointer"
                    >
                      <span>Operational User</span>
                      <Image src="/icons/sort.svg" alt="" width={12} height={12} />
                    </button>
                  </th>
                  <th className="px-4">Email</th>
                  <th className="px-4">Roles</th>
                  <th className="px-4">Permissions</th>
                  <th className="px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort("overrides")}
                      className="inline-flex items-center gap-2 cursor-pointer"
                    >
                      <span>Overrides</span>
                      <Image src="/icons/sort.svg" alt="" width={12} height={12} />
                    </button>
                  </th>
                  <th className="px-4">Status</th>
                  <th className="px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8CF]">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-[#5B616B]">
                      No operational users match the current filter criteria.
                    </td>
                  </tr>
                ) : (
                  users.map((opUser) => (
                    <tr
                      key={opUser.id}
                      data-testid={`acc-row-${opUser.id}`}
                      className="h-[59px] hover:bg-[#FAF8F4] transition-colors"
                    >
                      <td className="px-4">
                        <div className="flex items-center gap-2.5">
                          <Image
                            src="/icons/user-gold.svg"
                            alt=""
                            width={20}
                            height={20}
                            className="shrink-0"
                          />
                          <span className="text-[12.8px] font-semibold text-[#164D53]">
                            {opUser.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 text-[12.8px] text-[#0B0C0E]">{opUser.email}</td>
                      <td className="px-4 text-[12.8px] text-[#0B0C0E]">{opUser.roleTitle}</td>
                      <td className="px-4 text-[12.8px] text-[#0B0C0E]">
                        {opUser.effectivePermissions.length} effective
                      </td>
                      <td className="px-4 text-[12.8px] text-[#0B0C0E]">
                        {formatOverridesSummary(opUser)}
                      </td>
                      <td className="px-4">
                        {opUser.status === "ACTIVE" ? (
                          <span className="inline-flex items-center justify-center h-[28px] w-[80px] rounded-[9px] bg-[#E6F2EC] text-[#1F6B4A] text-[12px] font-semibold">
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center h-[28px] w-[97px] rounded-[9px] bg-[#F9E6E6] text-[#B33A3A] text-[12px] font-semibold">
                            Suspended
                          </span>
                        )}
                      </td>
                      <td className="px-4">
                        <button
                          type="button"
                          onClick={() => {
                            setScopeModalTitle(`User Access Summary — ${opUser.name}`);
                            setScopeModalMessage(
                              `Roles: ${opUser.roles.join(", ")} · Effective permissions: ${opUser.effectivePermissions.length}. Individual user detail and permission override editing (CC-ACC-02 / CC-ACC-03) are reserved for the next implementation batch.`,
                            );
                          }}
                          className="text-[12.8px] text-[#164D53] font-medium hover:underline cursor-pointer"
                        >
                          View ›
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer Pagination matching Figma CC-ACC-01 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-[12.8px] text-[#5B616B]">
            <span>Rows per page:</span>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-[36px] px-3 bg-white border border-[#DDD8CF] rounded-[8px] text-[13px] font-medium text-[#0B0C0E] focus:outline-none"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
            </select>
            <span>
              Showing {startEntry}–{endEntry} of {total} operational users
            </span>
          </div>

          <div className="inline-flex items-center h-[41px] bg-white border border-[#DDD8CF] rounded-[8px] px-2 gap-1">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 text-[12.2px] text-[#5B616B] disabled:opacity-40 cursor-pointer"
            >
              ‹ Previous
            </button>
            <span className="inline-flex items-center justify-center h-[31px] w-[40px] rounded-[7px] bg-[#F1E7D2] text-[12.8px] font-semibold text-[#0B0C0E]">
              {page}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 text-[12.3px] text-[#5B616B] disabled:opacity-40 cursor-pointer"
            >
              Next ›
            </button>
          </div>
        </div>

        {/* Scope Guard Modal for CC-ACC-02 / CC-ACC-03 */}
        {scopeModalTitle && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
          >
            <div className="w-full max-w-md bg-white border border-[#DDD8CF] rounded-[12px] shadow-modal p-6">
              <h3 className="text-[16px] font-bold text-[#0B0C0E] pb-3 border-b border-[#DDD8CF]">
                {scopeModalTitle}
              </h3>
              <p className="py-4 text-[13px] text-[#5B616B] leading-[20px]">{scopeModalMessage}</p>
              <div className="flex justify-end pt-3 border-t border-[#DDD8CF]">
                <button
                  type="button"
                  onClick={() => {
                    setScopeModalTitle(null);
                    setScopeModalMessage(null);
                  }}
                  className="px-4 py-2 bg-[#0B0C0E] text-white text-xs font-semibold rounded-[8px] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </CommandCenterShell>
  );
}
