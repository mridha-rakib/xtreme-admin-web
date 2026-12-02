"use client";

import { CommandCenterShell } from "@/components/layout/CommandCenterShell";
import { GeographyNavigationTabs } from "@/features/geography/GeographyNavigationTabs";
import { useSession } from "@/lib/auth/session";
import {
  GeographyValidationError,
  UnauthorizedGeographyAccessError,
  geographyRepository,
} from "@/lib/mock/geography";
import { serviceRepository } from "@/lib/mock/services";
import { vendorRepository } from "@/lib/mock/vendors";
import type { CoverageContextType, GeographicCoverageContext } from "@/types";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import React, { Suspense, useEffect, useState } from "react";

function CoverageAssignmentContent() {
  const { user } = useSession();
  const searchParams = useSearchParams();

  const paramContextType = searchParams.get("contextType");
  const paramEntityId = searchParams.get("entityId");

  const initialType: CoverageContextType =
    paramContextType === "VENDOR" || user?.role === "VENDOR" ? "VENDOR" : "SERVICE";

  const [contextType, setContextType] = useState<CoverageContextType>(initialType);
  const [selectedEntityId, setSelectedEntityId] = useState<string>(
    paramEntityId || (user?.role === "VENDOR" && user.vendorId ? user.vendorId : ""),
  );
  const [availableEntities, setAvailableEntities] = useState<{ id: string; label: string }[]>([]);
  const [coverageData, setCoverageData] = useState<GeographicCoverageContext | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (paramContextType === "SERVICE" || paramContextType === "VENDOR") {
      setContextType(paramContextType);
    }
    if (paramEntityId) {
      setSelectedEntityId(paramEntityId);
    }
  }, [paramContextType, paramEntityId]);

  useEffect(() => {
    if (!user) {
      setAvailableEntities([]);
      setCoverageData(null);
      setErrorMessage("Authentication required: Please sign in to inspect geographic coverage.");
      return;
    }

    try {
      if (user.role === "VENDOR") {
        // Strict tenant lock for Vendor persona
        const ownVendor = user.vendorId ? vendorRepository.getVendorById(user, user.vendorId) : null;
        setAvailableEntities(
          ownVendor ? [{ id: ownVendor.id, label: ownVendor.displayName }] : [],
        );
      } else if (contextType === "SERVICE") {
        const services = serviceRepository.listServices(user);
        setAvailableEntities(services.map((s) => ({ id: s.id, label: s.name })));
      } else {
        const vendors = vendorRepository.listVendors(user);
        setAvailableEntities(vendors.map((v) => ({ id: v.id, label: v.displayName })));
      }
    } catch {
      setAvailableEntities([]);
    }
  }, [user, contextType]);

  useEffect(() => {
    if (!user) return;
    if (!selectedEntityId) {
      setCoverageData(null);
      setErrorMessage(null);
      return;
    }

    try {
      const data = geographyRepository.getCoverageAssignment(contextType, selectedEntityId, user);
      setCoverageData(data);
      setErrorMessage(null);
    } catch (err: unknown) {
      setCoverageData(null);
      if (
        err instanceof UnauthorizedGeographyAccessError ||
        err instanceof GeographyValidationError
      ) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(err instanceof Error ? err.message : "Failed to load coverage context.");
      }
    }
  }, [user, contextType, selectedEntityId]);

  const handleContextChange = (type: CoverageContextType) => {
    if (user?.role === "VENDOR" && type === "SERVICE") {
      return;
    }
    setContextType(type);
    setSelectedEntityId("");
    setCoverageData(null);
    setErrorMessage(null);
  };

  return (
    <div
      className="p-8 max-w-[1280px] w-full"
      data-node-id="95:4968"
      data-name="CC-GEO-05__Super_Admin__Ready"
    >
      {/* Title */}
      <div className="mb-6">
        <h1
          className="text-[28px] font-bold text-[#0B0C0E] tracking-tight leading-[36px]"
          data-node-id="95:5007"
        >
          Service / Vendor Geographic Coverage Assignment
        </h1>
        <p className="text-sm text-[#5B616B] mt-1">
          Inspect authorized Service or Vendor geographic references against configured regions.
        </p>
      </div>

      {/* Navigation Tabs */}
      <GeographyNavigationTabs />

      {/* Selected Context Card */}
      <div
        className="bg-white border border-[#DDD8CF] rounded-xl p-5 mb-6 shadow-sm"
        data-node-id="95:5008"
      >
        <h2
          className="text-[18px] font-semibold text-[#0B0C0E] leading-[26px] mb-4"
          data-node-id="95:5009"
        >
          Selected context
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Context Type */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <span
              className="text-[13px] font-semibold text-[#5B616B] tracking-[0.15px] sm:w-[140px] shrink-0"
              data-node-id="95:5010"
            >
              Context type:
            </span>
            <div className="flex items-center gap-2" data-node-id="95:5011">
              {user?.role !== "VENDOR" && (
                <button
                  type="button"
                  onClick={() => handleContextChange("SERVICE")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    contextType === "SERVICE"
                      ? "bg-[#0B0C0E] text-white border-[#0B0C0E]"
                      : "bg-white text-[#5B616B] border-[#DDD8CF] hover:bg-[#F5F2EB]"
                  }`}
                >
                  Service Offering
                </button>
              )}
              <button
                type="button"
                onClick={() => handleContextChange("VENDOR")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  contextType === "VENDOR"
                    ? "bg-[#0B0C0E] text-white border-[#0B0C0E]"
                    : "bg-white text-[#5B616B] border-[#DDD8CF] hover:bg-[#F5F2EB]"
                }`}
              >
                Vendor Partner
              </button>
            </div>
          </div>

          {/* Selected Entity */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <span
              className="text-[13px] font-semibold text-[#5B616B] tracking-[0.15px] sm:w-[140px] shrink-0"
              data-node-id="95:5012"
            >
              Selected entity:
            </span>
            <label htmlFor="geo-coverage-entity" className="sr-only">
              Select Entity
            </label>
            <select
              id="geo-coverage-entity"
              value={selectedEntityId}
              onChange={(e) => setSelectedEntityId(e.target.value)}
              className="h-10 px-3 bg-white border border-[#DDD8CF] rounded-lg text-sm text-[#0B0C0E] font-medium focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
              data-node-id="95:5013"
            >
              <option value="">Select known invoking context...</option>
              {availableEntities.map((ent) => (
                <option key={ent.id} value={ent.id}>
                  {ent.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Error / Authorization State */}
      {errorMessage && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
          <span className="font-semibold">Access / Context Error:</span> {errorMessage}
        </div>
      )}

      {/* Coverage Assignment Table */}
      <div
        className="bg-white border border-[#DDD8CF] rounded-xl overflow-hidden shadow-sm mb-6"
        data-node-id="95:5014"
      >
        {/* Header */}
        <div
          className="bg-[#EEE9E0] h-[52px] px-4 flex items-center text-[13px] font-semibold text-[#5B616B] tracking-[0.15px] border-b border-[#DDD8CF]"
          data-node-id="95:5015"
        >
          <div className="w-[20%]" data-node-id="95:5016">
            Country
          </div>
          <div className="w-[20%]" data-node-id="95:5017">
            City
          </div>
          <div className="w-[25%]" data-node-id="95:5018">
            Destination
          </div>
          <div className="w-[18%]" data-node-id="95:5019">
            Active context
          </div>
          <div className="w-[17%]" data-node-id="95:5020">
            Intended coverage
          </div>
        </div>

        {/* Table Rows */}
        {!coverageData ? (
          <div className="py-12 px-6 text-center text-sm text-[#5B616B]">
            {errorMessage
              ? "Geographic reference rows cannot be displayed until a valid, authorized context is provided."
              : "Select an authorized Service or Vendor invoking context above to display available geographic reference destinations."}
          </div>
        ) : (
          <div className="divide-y divide-[#DDD8CF]">
            {coverageData.coverages.map((row, idx) => (
              <div
                key={row.id}
                className="px-4 py-3.5 flex items-center text-[14px] text-[#0B0C0E] hover:bg-[#FAF8F4] transition-colors"
                data-node-id={idx === 0 ? "95:5021" : undefined}
              >
                <div className="w-[20%] font-semibold text-[#164D53] truncate">
                  {row.countryName}
                </div>
                <div className="w-[20%] truncate">{row.cityName || "—"}</div>
                <div className="w-[25%] font-medium truncate">{row.destinationName}</div>
                <div className="w-[18%]">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-[#E6F2EC] text-[#1F6B4A]">
                    {row.activeContext}
                  </span>
                </div>
                <div className="w-[17%]">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F0EFEB] text-[#5B616B]">
                    {row.intendedCoverage}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Action Row & Explicit UI-API-07 Boundary Callout */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
        {/* Action Buttons */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            disabled
            title="UI-API-07: Backend persistence contract unresolved"
            data-node-id="14:12"
            className="h-[48px] px-6 bg-[#EEE9E0] border border-[#DDD8CF] text-[#5B616B] rounded-xl text-sm font-semibold cursor-not-allowed opacity-80"
          >
            Assign / remove coverage
          </button>
          <Link
            href="/geography"
            data-node-id="14:14"
            className="h-[48px] px-5 inline-flex items-center justify-center border border-[#A6A19A] bg-white hover:bg-[#F5F2EB] text-[#0B0C0E] rounded-xl text-sm font-semibold transition-colors"
          >
            Cancel / return
          </Link>
        </div>

        {/* UI-API-07 Reconciliation Notice */}
        <div
          className="bg-white border border-[#DDD8CF] rounded-xl p-4 max-w-xl shadow-sm border-l-4 border-l-[#A88343]"
          data-node-id="95:5055"
        >
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-[#F1E7D2] text-[#8F6D33]">
              CONTRACT DEFECT
            </span>
            <p
              className="text-[18px] font-semibold text-[#0B0C0E] leading-[26px]"
              data-node-id="95:5056"
            >
              UI-API-07 Notice
            </p>
          </div>
          <p
            className="text-[12px] text-[#5B616B] font-medium leading-[16px] tracking-[0.1px]"
            data-node-id="95:5057"
          >
            No dedicated coverage-assignment endpoint or request/response schema exists. This
            structural screen must not pretend save/load success semantics are implemented. Existing
            coverage cannot be inferred or persisted.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function GeographicCoverageAssignmentPage() {
  return (
    <CommandCenterShell>
      <Suspense fallback={<div className="p-8 text-sm text-[#5B616B]">Loading context...</div>}>
        <CoverageAssignmentContent />
      </Suspense>
    </CommandCenterShell>
  );
}
