"use client";

import { Button } from "@/components/ui/Button";
import { useSession } from "@/lib/auth/session";
import {
  GeographyValidationError,
  StaleGeographyVersionConflictError,
  UnauthorizedGeographyAccessError,
  geographyRepository,
} from "@/lib/mock/geography";
import type { DestinationType, GeographyCity, GeographyDestination } from "@/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import React, { useEffect, useState } from "react";

interface DestinationFormProps {
  initialData?: GeographyDestination;
  isEdit?: boolean;
}

const DESTINATION_TYPES: { value: DestinationType; label: string }[] = [
  { value: "AIRPORT", label: "Airport / Altiport / Heliport" },
  { value: "PORT_MARINA", label: "Port / Marina / Yacht Basin" },
  { value: "RESORT_HOTEL", label: "Luxury Resort / Palace Hotel" },
  { value: "DISTRICT", label: "Neighborhood / District / Quarter" },
  { value: "ALPINE_STATION", label: "Alpine Station / Ski Domain" },
  { value: "CITY_CENTER", label: "Metropolitan Center" },
  { value: "OTHER", label: "Special Operations Zone" },
];

export function DestinationForm({ initialData, isEdit = false }: DestinationFormProps) {
  const router = useRouter();
  const { user } = useSession();

  const [cities, setCities] = useState<GeographyCity[]>([]);
  const [cityId, setCityId] = useState(initialData?.cityId || "");
  const [nameEn, setNameEn] = useState(initialData?.localizedNames?.en || initialData?.name || "");
  const [nameFr, setNameFr] = useState(initialData?.localizedNames?.fr || "");
  const [slug, setSlug] = useState(initialData?.slug || "");
  const [type, setType] = useState<DestinationType>(initialData?.type || "DISTRICT");
  const [timezone, setTimezone] = useState(initialData?.timezone || "");
  const [sortOrder, setSortOrder] = useState<number>(initialData?.sortOrder ?? 1);
  const [active, setActive] = useState<boolean>(initialData?.active ?? true);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    try {
      const list = geographyRepository.listCities(user);
      setCities(list);
      if (!cityId && list.length > 0) {
        setCityId(list[0].id);
        if (!timezone) setTimezone(list[0].timezone);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Unable to load cities.");
    }
  }, [user, cityId, timezone]);

  const handleCityChange = (newCityId: string) => {
    setCityId(newCityId);
    const selectedCity = cities.find((c) => c.id === newCityId);
    if (selectedCity && !isEdit) {
      setTimezone(selectedCity.timezone);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      setErrorMessage("You must be signed in to perform this action.");
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      if (isEdit && initialData) {
        geographyRepository.updateDestination(
          initialData.id,
          {
            cityId,
            name: nameEn.trim(),
            slug: slug.trim() || undefined,
            type,
            localizedNames: {
              en: nameEn.trim(),
              fr: nameFr.trim() || nameEn.trim(),
            },
            timezone: timezone.trim() || undefined,
            sortOrder,
            active,
            version: initialData.version,
          },
          user,
        );
      } else {
        geographyRepository.createDestination(
          {
            cityId,
            name: nameEn.trim(),
            slug: slug.trim() || undefined,
            type,
            localizedNames: {
              en: nameEn.trim(),
              fr: nameFr.trim() || nameEn.trim(),
            },
            timezone: timezone.trim() || undefined,
            sortOrder,
            active,
          },
          user,
        );
      }
      router.push("/geography");
    } catch (err: unknown) {
      if (
        err instanceof GeographyValidationError ||
        err instanceof UnauthorizedGeographyAccessError ||
        err instanceof StaleGeographyVersionConflictError
      ) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(err instanceof Error ? err.message : "Failed to save destination.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-[#DDD8CF] rounded-2xl p-8 max-w-4xl shadow-sm"
      data-node-id="95:4898"
      data-name="DestinationForm"
    >
      <div className="border-b border-[#DDD8CF] pb-5 mb-6">
        <h2 className="text-[28px] font-bold text-[#0B0C0E] tracking-tight leading-[36px]">
          {isEdit ? "Edit Destination / Area" : "Create Destination / Area"}
        </h2>
        <p className="text-sm text-[#5B616B] mt-1">
          Configure designated operational zone, terminal, resort, or neighborhood
          point-of-interest.
        </p>
      </div>

      {errorMessage && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* City selection */}
        <div>
          <label htmlFor="dest-city" className="block text-sm font-semibold text-[#0B0C0E] mb-1.5">
            City <span className="text-red-500">*</span>
          </label>
          <select
            id="dest-city"
            value={cityId}
            onChange={(e) => handleCityChange(e.target.value)}
            required
            className="w-full h-12 px-3.5 bg-white border border-[#DDD8CF] rounded-lg text-base text-[#0B0C0E] focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
          >
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.countryName})
              </option>
            ))}
          </select>
          <p className="text-xs text-[#5B616B] mt-1">City ID / parent urban selection</p>
        </div>

        {/* Localized name (EN) */}
        <div>
          <label
            htmlFor="dest-name-en"
            className="block text-sm font-semibold text-[#0B0C0E] mb-1.5"
          >
            Localized name (EN) <span className="text-red-500">*</span>
          </label>
          <input
            id="dest-name-en"
            type="text"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="e.g. Beverly Hills, Palm Jumeirah"
            required
            className="w-full h-12 px-3.5 bg-white border border-[#DDD8CF] rounded-lg text-base text-[#0B0C0E] focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
          />
        </div>

        {/* Localized name (FR) */}
        <div>
          <label
            htmlFor="dest-name-fr"
            className="block text-sm font-semibold text-[#0B0C0E] mb-1.5"
          >
            Localized name (FR)
          </label>
          <input
            id="dest-name-fr"
            type="text"
            value={nameFr}
            onChange={(e) => setNameFr(e.target.value)}
            placeholder="Nom français"
            className="w-full h-12 px-3.5 bg-white border border-[#DDD8CF] rounded-lg text-base text-[#0B0C0E] focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
          />
        </div>

        {/* Destination Type */}
        <div>
          <label htmlFor="dest-type" className="block text-sm font-semibold text-[#0B0C0E] mb-1.5">
            Facility / Area Category
          </label>
          <select
            id="dest-type"
            value={type}
            onChange={(e) => setType(e.target.value as DestinationType)}
            className="w-full h-12 px-3.5 bg-white border border-[#DDD8CF] rounded-lg text-base text-[#0B0C0E] focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
          >
            {DESTINATION_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        {/* Timezone */}
        <div>
          <label
            htmlFor="dest-timezone"
            className="block text-sm font-semibold text-[#0B0C0E] mb-1.5"
          >
            Timezone (IANA)
          </label>
          <input
            id="dest-timezone"
            type="text"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            placeholder="Optional on edit (inherits from city)"
            className="w-full h-12 px-3.5 bg-white border border-[#DDD8CF] rounded-lg text-base text-[#0B0C0E] focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
          />
          <p className="text-xs text-[#5B616B] mt-1">
            Optional override on edit. Inherits from city by default.
          </p>
        </div>

        {/* Sort order */}
        <div>
          <label htmlFor="dest-sort" className="block text-sm font-semibold text-[#0B0C0E] mb-1.5">
            Sort order
          </label>
          <input
            id="dest-sort"
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
            placeholder="Optional integer"
            className="w-full h-12 px-3.5 bg-white border border-[#DDD8CF] rounded-lg text-base text-[#0B0C0E] focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
          />
        </div>

        {/* Active Selection */}
        <div>
          <label
            htmlFor="dest-active"
            className="block text-sm font-semibold text-[#0B0C0E] mb-1.5"
          >
            Active
          </label>
          <select
            id="dest-active"
            value={active ? "yes" : "no"}
            onChange={(e) => setActive(e.target.value === "yes")}
            className="w-full h-12 px-3.5 bg-white border border-[#DDD8CF] rounded-lg text-base text-[#0B0C0E] focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
          >
            <option value="yes">Yes (Operational)</option>
            <option value="no">No (Inactive / Suspended)</option>
          </select>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex items-center gap-4 pt-4 border-t border-[#DDD8CF]">
        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-12 px-6 bg-[#0B0C0E] hover:bg-[#1C1F26] text-white rounded-xl text-sm font-semibold transition-colors"
        >
          {isSubmitting ? "Saving..." : "Save destination"}
        </Button>
        <Link
          href="/geography"
          className="h-12 px-5 inline-flex items-center justify-center border border-[#A6A19A] bg-white hover:bg-[#F5F2EB] text-[#0B0C0E] rounded-xl text-sm font-semibold transition-colors"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
