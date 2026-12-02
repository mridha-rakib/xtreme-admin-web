"use client";

import { CommandCenterShell } from "@/components/layout/CommandCenterShell";
import { GeographyNavigationTabs } from "@/features/geography/GeographyNavigationTabs";
import { useSession } from "@/lib/auth/session";
import { geographyRepository } from "@/lib/mock/geography";
import type {
  GeographyCity,
  GeographyCountry,
  GeographyDestination,
  GeographyDirectoryItem,
} from "@/types";
import Image from "next/image";
import Link from "next/link";
import React, { useEffect, useState } from "react";

export default function GeographyDirectoryPage() {
  const { user } = useSession();

  const [countries, setCountries] = useState<GeographyCountry[]>([]);
  const [cities, setCities] = useState<GeographyCity[]>([]);
  const [destinations, setDestinations] = useState<GeographyDestination[]>([]);

  // Filters
  const [selectedCountry, setSelectedCountry] = useState<string>("ALL");
  const [selectedCity, setSelectedCity] = useState<string>("ALL");
  const [selectedDestination, setSelectedDestination] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 10;

  // Data
  const [directoryItems, setDirectoryItems] = useState<GeographyDirectoryItem[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [accessError, setAccessError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setCountries([]);
      setCities([]);
      setDestinations([]);
      setDirectoryItems([]);
      setTotalCount(0);
      setAccessError("Authentication required to access Geography Directory.");
      return;
    }

    const loadData = () => {
      try {
        const c = geographyRepository.listCountries(user);
        const ct = geographyRepository.listCities(user);
        const d = geographyRepository.listDestinations(user);
        setCountries(c);
        setCities(ct);
        setDestinations(d);

        const activeFilter = selectedStatus === "ALL" ? undefined : selectedStatus === "ACTIVE";

        const result = geographyRepository.getDirectoryItems(user, {
          countryId: selectedCountry,
          cityId: selectedCity,
          destinationId: selectedDestination,
          active: activeFilter,
          search: searchQuery.trim() || undefined,
          page: currentPage,
          pageSize,
        });

        setDirectoryItems(result.items);
        setTotalCount(result.total);
        setAccessError(null);
      } catch (err) {
        setDirectoryItems([]);
        setTotalCount(0);
        setAccessError(err instanceof Error ? err.message : "Access Denied.");
      }
    };

    loadData();
  }, [
    user,
    selectedCountry,
    selectedCity,
    selectedDestination,
    selectedStatus,
    searchQuery,
    currentPage,
  ]);

  const filteredCities =
    selectedCountry === "ALL" ? cities : cities.filter((c) => c.countryId === selectedCountry);

  const filteredDestinations =
    selectedCity === "ALL"
      ? selectedCountry === "ALL"
        ? destinations
        : destinations.filter((d) => d.countryId === selectedCountry)
      : destinations.filter((d) => d.cityId === selectedCity);

  const handleCountryFilterChange = (cId: string) => {
    setSelectedCountry(cId);
    setSelectedCity("ALL");
    setSelectedDestination("ALL");
    setCurrentPage(1);
  };

  const handleCityFilterChange = (cityId: string) => {
    setSelectedCity(cityId);
    setSelectedDestination("ALL");
    setCurrentPage(1);
  };

  return (
    <CommandCenterShell>
      <div
        className="p-8 max-w-[1280px] w-full"
        data-node-id="95:4656"
        data-name="CC-GEO-01__Super_Admin__Ready"
      >
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1
              className="text-[30px] font-bold text-[#0B0C0E] tracking-tight leading-[41px]"
              data-node-id="1144:7192"
            >
              Geography
            </h1>
            <p className="text-[18px] text-[#0B0C0E] font-normal mt-1" data-node-id="1144:7193">
              Manage country, city, destination, and timezone hierarchy
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/geography/countries/create"
              data-node-id="1144:7194"
              className="h-[48px] px-6 bg-[#A88343] hover:bg-[#937135] text-white rounded-[9px] text-[14.4px] font-semibold flex items-center justify-center transition-colors shadow-sm"
            >
              + Add Country
            </Link>
            <Link
              href="/geography/cities/create"
              className="h-[48px] px-4 bg-white border border-[#DDD8CF] hover:bg-[#F5F2EB] text-[#0B0C0E] rounded-[9px] text-sm font-semibold flex items-center justify-center transition-colors shadow-sm"
            >
              + Add City
            </Link>
            <Link
              href="/geography/destinations/create"
              className="h-[48px] px-4 bg-white border border-[#DDD8CF] hover:bg-[#F5F2EB] text-[#0B0C0E] rounded-[9px] text-sm font-semibold flex items-center justify-center transition-colors shadow-sm"
            >
              + Add Destination
            </Link>
          </div>
        </div>

        {/* Navigation Tabs */}
        <GeographyNavigationTabs />

        {/* Filters Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          {/* Country filter */}
          <div
            className="bg-white border border-[#DDD8CF] rounded-lg h-[48px] px-3.5 flex items-center gap-2.5 relative"
            data-node-id="1144:7196"
          >
            <div className="w-5 h-5 shrink-0 text-[#5B616B]">
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
            </div>
            <label htmlFor="geo-filter-country" className="sr-only">
              Filter by Country
            </label>
            <select
              id="geo-filter-country"
              value={selectedCountry}
              onChange={(e) => handleCountryFilterChange(e.target.value)}
              className="w-full bg-transparent text-[13.8px] font-medium text-[#0B0C0E] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Countries</option>
              {countries.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.isoCode})
                </option>
              ))}
            </select>
          </div>

          {/* City filter */}
          <div
            className="bg-white border border-[#DDD8CF] rounded-lg h-[48px] px-3.5 flex items-center gap-2.5 relative"
            data-node-id="1144:7203"
          >
            <div className="w-5 h-5 shrink-0 relative">
              <Image src="/icons/pin.svg" alt="" width={20} height={20} />
            </div>
            <label htmlFor="geo-filter-city" className="sr-only">
              Filter by City
            </label>
            <select
              id="geo-filter-city"
              value={selectedCity}
              onChange={(e) => handleCityFilterChange(e.target.value)}
              className="w-full bg-transparent text-[13.8px] font-medium text-[#0B0C0E] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Cities</option>
              {filteredCities.map((ct) => (
                <option key={ct.id} value={ct.id}>
                  {ct.name}
                </option>
              ))}
            </select>
          </div>

          {/* Destination filter */}
          <div
            className="bg-white border border-[#DDD8CF] rounded-lg h-[48px] px-3.5 flex items-center gap-2.5 relative"
            data-node-id="1144:7210"
          >
            <div className="w-5 h-5 shrink-0 relative">
              <Image src="/icons/layers.svg" alt="" width={20} height={20} />
            </div>
            <label htmlFor="geo-filter-destination" className="sr-only">
              Filter by Destination
            </label>
            <select
              id="geo-filter-destination"
              value={selectedDestination}
              onChange={(e) => {
                setSelectedDestination(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-transparent text-[13.8px] font-medium text-[#0B0C0E] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Destinations</option>
              {filteredDestinations.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status filter */}
          <div
            className="bg-white border border-[#DDD8CF] rounded-lg h-[48px] px-3.5 flex items-center gap-2.5 relative"
            data-node-id="1144:7216"
          >
            <div className="w-5 h-5 shrink-0 text-[#5B616B]">
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </div>
            <label htmlFor="geo-filter-status" className="sr-only">
              Filter by Status
            </label>
            <select
              id="geo-filter-status"
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-transparent text-[13.8px] font-medium text-[#0B0C0E] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="INACTIVE">Inactive Only</option>
            </select>
          </div>
        </div>

        {/* Search Bar */}
        <div
          className="bg-white border border-[#DDD8CF] rounded-[9px] h-[45px] px-4 flex items-center gap-3 mb-6 shadow-sm"
          data-node-id="1144:7222"
        >
          <div className="w-5 h-5 shrink-0 relative">
            <Image src="/icons/search.svg" alt="" width={20} height={20} />
          </div>
          <label htmlFor="geo-search-input" className="sr-only">
            Search Geography
          </label>
          <input
            id="geo-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search country, city, destination, or timezone..."
            className="w-full bg-transparent text-[13.5px] text-[#0B0C0E] placeholder-[#5B616B] focus:outline-none"
          />
        </div>

        {/* Editable Data Table */}
        <div
          className="bg-white border border-[#DDD8CF] rounded-[10px] overflow-hidden shadow-sm mb-6"
          data-node-id="1144:7227"
        >
          {/* Table Header */}
          <div
            className="bg-[#EEE9E0] h-[51px] px-4 flex items-center text-[12.8px] font-semibold text-[#0B0C0E] border-b border-[#DDD8CF]"
            data-node-id="1144:7228"
          >
            <div className="w-[20%] flex items-center gap-1.5" data-node-id="1144:7229">
              <span>Country</span>
            </div>
            <div className="w-[20%]" data-node-id="1144:7232">
              <span>City</span>
            </div>
            <div className="w-[25%]" data-node-id="1144:7233">
              <span>Destination</span>
            </div>
            <div className="w-[20%] flex items-center gap-1.5" data-node-id="1144:7234">
              <span>Timezone (IANA)</span>
            </div>
            <div className="w-[10%] text-center" data-node-id="1144:7237">
              <span>Active</span>
            </div>
            <div className="w-[5%] text-right" data-node-id="1144:7238">
              <span>Actions</span>
            </div>
          </div>

          {/* Table Body */}
          {accessError ? (
            <div className="py-12 px-6 text-center text-red-700 bg-red-50/50 text-sm">
              <p className="font-semibold mb-1">Access Restricted (403)</p>
              <p>{accessError}</p>
            </div>
          ) : directoryItems.length === 0 ? (
            <div className="py-12 text-center text-[#5B616B] text-sm">
              No geographical records match the current filters.
            </div>
          ) : (
            <div className="divide-y divide-[#DDD8CF]">
              {directoryItems.map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-3.5 flex items-center text-[12.8px] hover:bg-[#FAF8F4] transition-colors"
                >
                  {/* Country */}
                  <div className="w-[20%] font-semibold text-[#164D53] truncate">
                    <Link
                      href={`/geography/countries/${item.countryId}/edit`}
                      className="hover:underline"
                    >
                      {item.countryName}
                    </Link>
                  </div>

                  {/* City */}
                  <div className="w-[20%] text-[#0B0C0E] flex items-center gap-1.5 truncate">
                    <span className="w-4 h-4 shrink-0 relative opacity-70">
                      <Image src="/icons/pin.svg" alt="" width={16} height={16} />
                    </span>
                    {item.cityId ? (
                      <Link
                        href={`/geography/cities/${item.cityId}/edit`}
                        className="hover:underline truncate"
                      >
                        {item.cityName}
                      </Link>
                    ) : (
                      <span>—</span>
                    )}
                  </div>

                  {/* Destination */}
                  <div className="w-[25%] font-medium text-[#0B0C0E] truncate">
                    {item.destinationName || "—"}
                  </div>

                  {/* Timezone */}
                  <div className="w-[20%] text-[#0B0C0E] font-mono text-xs truncate">
                    {item.timezone}
                  </div>

                  {/* Active Badge */}
                  <div className="w-[10%] flex justify-center">
                    {item.active ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-[9px] text-[12px] font-semibold bg-[#E6F2EC] text-[#1F6B4A]">
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-[9px] text-[12px] font-semibold bg-[#F0EFEB] text-[#716C64]">
                        Inactive
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="w-[5%] text-right font-medium text-[#164D53]">
                    {item.destinationId ? (
                      <Link
                        href={`/geography/destinations/${item.destinationId}/edit`}
                        className="hover:underline"
                      >
                        View ›
                      </Link>
                    ) : item.cityId ? (
                      <Link
                        href={`/geography/cities/${item.cityId}/edit`}
                        className="hover:underline"
                      >
                        View ›
                      </Link>
                    ) : (
                      <Link
                        href={`/geography/countries/${item.countryId}/edit`}
                        className="hover:underline"
                      >
                        View ›
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[12.8px] text-[#5B616B]">
          <div className="flex items-center gap-3" data-node-id="1144:7293">
            <span>Rows per page:</span>
            <div className="bg-white border border-[#DDD8CF] rounded-lg px-2.5 py-1 text-sm font-medium text-[#0B0C0E]">
              10
            </div>
            <span data-node-id="1144:7298">
              Showing {directoryItems.length > 0 ? (currentPage - 1) * pageSize + 1 : 0}–
              {Math.min(currentPage * pageSize, totalCount)} of {totalCount} destinations
            </span>
          </div>

          <div className="flex items-center gap-1.5 self-end sm:self-auto" data-node-id="1144:7299">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 border border-[#DDD8CF] bg-white rounded-lg text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F5F2EB]"
            >
              ‹ Previous
            </button>
            <div className="w-8 h-8 rounded-md bg-[#F1E7D2] flex items-center justify-center font-semibold text-[#0B0C0E] text-xs">
              {currentPage}
            </div>
            <button
              type="button"
              disabled={currentPage * pageSize >= totalCount}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="px-3 py-1.5 border border-[#DDD8CF] bg-white rounded-lg text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F5F2EB]"
            >
              Next ›
            </button>
          </div>
        </div>
      </div>
    </CommandCenterShell>
  );
}
