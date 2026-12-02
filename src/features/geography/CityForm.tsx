"use client";

import { Button } from "@/components/ui/Button";
import { useSession } from "@/lib/auth/session";
import {
  GeographyValidationError,
  StaleGeographyVersionConflictError,
  UnauthorizedGeographyAccessError,
  geographyRepository,
} from "@/lib/mock/geography";
import type { GeographyCity, GeographyCountry } from "@/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import React, { useEffect, useState } from "react";

interface CityFormProps {
  initialData?: GeographyCity;
  isEdit?: boolean;
}

export function CityForm({ initialData, isEdit = false }: CityFormProps) {
  const router = useRouter();
  const { user } = useSession();

  const [countries, setCountries] = useState<GeographyCountry[]>([]);
  const [countryId, setCountryId] = useState(initialData?.countryId || "");
  const [nameEn, setNameEn] = useState(initialData?.localizedNames?.en || initialData?.name || "");
  const [nameFr, setNameFr] = useState(initialData?.localizedNames?.fr || "");
  const [timezone, setTimezone] = useState(initialData?.timezone || "Europe/Paris");
  const [sortOrder, setSortOrder] = useState<number>(initialData?.sortOrder ?? 1);
  const [active, setActive] = useState<boolean>(initialData?.active ?? true);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    try {
      const list = geographyRepository.listCountries(user);
      setCountries(list);
      if (!countryId && list.length > 0) {
        setCountryId(list[0].id);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Unable to load countries.");
    }
  }, [user, countryId]);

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
        geographyRepository.updateCity(
          initialData.id,
          {
            countryId,
            name: nameEn.trim(),
            localizedNames: {
              en: nameEn.trim(),
              fr: nameFr.trim() || nameEn.trim(),
            },
            timezone: timezone.trim(),
            sortOrder,
            active,
            version: initialData.version,
          },
          user,
        );
      } else {
        geographyRepository.createCity(
          {
            countryId,
            name: nameEn.trim(),
            localizedNames: {
              en: nameEn.trim(),
              fr: nameFr.trim() || nameEn.trim(),
            },
            timezone: timezone.trim(),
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
        setErrorMessage(err instanceof Error ? err.message : "Failed to save city.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-[#DDD8CF] rounded-2xl p-8 max-w-4xl shadow-sm"
      data-node-id="95:4828"
      data-name="CityForm"
    >
      <div className="border-b border-[#DDD8CF] pb-5 mb-6">
        <h2 className="text-[28px] font-bold text-[#0B0C0E] tracking-tight leading-[36px]">
          {isEdit ? "Edit City" : "Create City"}
        </h2>
        <p className="text-sm text-[#5B616B] mt-1">
          Configure urban center metadata, parent sovereign state, and mandatory IANA scheduling
          timezone.
        </p>
      </div>

      {errorMessage && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Country selection */}
        <div>
          <label
            htmlFor="city-country"
            className="block text-sm font-semibold text-[#0B0C0E] mb-1.5"
          >
            Country <span className="text-red-500">*</span>
          </label>
          <select
            id="city-country"
            value={countryId}
            onChange={(e) => setCountryId(e.target.value)}
            required
            className="w-full h-12 px-3.5 bg-white border border-[#DDD8CF] rounded-lg text-base text-[#0B0C0E] focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
          >
            {countries.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.isoCode})
              </option>
            ))}
          </select>
          <p className="text-xs text-[#5B616B] mt-1">Country ID / sovereign state selection</p>
        </div>

        {/* Localized name (EN) */}
        <div>
          <label
            htmlFor="city-name-en"
            className="block text-sm font-semibold text-[#0B0C0E] mb-1.5"
          >
            Localized name (EN) <span className="text-red-500">*</span>
          </label>
          <input
            id="city-name-en"
            type="text"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="e.g. Nice, Courchevel, Geneva"
            required
            className="w-full h-12 px-3.5 bg-white border border-[#DDD8CF] rounded-lg text-base text-[#0B0C0E] focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
          />
        </div>

        {/* Timezone (IANA) */}
        <div>
          <label
            htmlFor="city-timezone"
            className="block text-sm font-semibold text-[#0B0C0E] mb-1.5"
          >
            Timezone (IANA) <span className="text-red-500">*</span>
          </label>
          <input
            id="city-timezone"
            type="text"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            placeholder="Required IANA timezone (e.g. Europe/Paris)"
            required
            className="w-full h-12 px-3.5 bg-white border border-[#DDD8CF] rounded-lg text-base text-[#0B0C0E] focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
          />
          <p className="text-xs text-[#5B616B] mt-1">Required IANA timezone identifier</p>
        </div>

        {/* Localized name (FR) */}
        <div>
          <label
            htmlFor="city-name-fr"
            className="block text-sm font-semibold text-[#0B0C0E] mb-1.5"
          >
            Localized name (FR)
          </label>
          <input
            id="city-name-fr"
            type="text"
            value={nameFr}
            onChange={(e) => setNameFr(e.target.value)}
            placeholder="Nom français (e.g. Genève)"
            className="w-full h-12 px-3.5 bg-white border border-[#DDD8CF] rounded-lg text-base text-[#0B0C0E] focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
          />
        </div>

        {/* Sort order */}
        <div>
          <label htmlFor="city-sort" className="block text-sm font-semibold text-[#0B0C0E] mb-1.5">
            Sort order
          </label>
          <input
            id="city-sort"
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
            htmlFor="city-active"
            className="block text-sm font-semibold text-[#0B0C0E] mb-1.5"
          >
            Active
          </label>
          <select
            id="city-active"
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
          {isSubmitting ? "Saving..." : "Save city"}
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
