"use client";

import { Button } from "@/components/ui/Button";
import { useSession } from "@/lib/auth/session";
import {
  GeographyValidationError,
  StaleGeographyVersionConflictError,
  UnauthorizedGeographyAccessError,
  geographyRepository,
} from "@/lib/mock/geography";
import type { GeographyCountry } from "@/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import React, { useState } from "react";

interface CountryFormProps {
  initialData?: GeographyCountry;
  isEdit?: boolean;
}

export function CountryForm({ initialData, isEdit = false }: CountryFormProps) {
  const router = useRouter();
  const { user } = useSession();

  const [isoCode, setIsoCode] = useState(initialData?.isoCode || "");
  const [nameEn, setNameEn] = useState(initialData?.localizedNames?.en || initialData?.name || "");
  const [nameFr, setNameFr] = useState(initialData?.localizedNames?.fr || "");
  const [timezone, setTimezone] = useState(initialData?.timezone || "Europe/Paris");
  const [currency, setCurrency] = useState(initialData?.currency || "EUR");
  const [phoneCode, setPhoneCode] = useState(initialData?.phoneCode || "");
  const [sortOrder, setSortOrder] = useState<number>(initialData?.sortOrder ?? 1);
  const [active, setActive] = useState<boolean>(initialData?.active ?? true);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
        geographyRepository.updateCountry(
          initialData.id,
          {
            isoCode: isoCode.toUpperCase().trim(),
            name: nameEn.trim(),
            localizedNames: {
              en: nameEn.trim(),
              fr: nameFr.trim() || nameEn.trim(),
            },
            timezone: timezone.trim(),
            currency: currency.toUpperCase().trim(),
            phoneCode: phoneCode.trim() || undefined,
            sortOrder,
            active,
            version: initialData.version,
          },
          user,
        );
      } else {
        geographyRepository.createCountry(
          {
            isoCode: isoCode.toUpperCase().trim(),
            name: nameEn.trim(),
            localizedNames: {
              en: nameEn.trim(),
              fr: nameFr.trim() || nameEn.trim(),
            },
            timezone: timezone.trim(),
            currency: currency.toUpperCase().trim(),
            phoneCode: phoneCode.trim() || undefined,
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
        setErrorMessage(err instanceof Error ? err.message : "Failed to save country.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-[#DDD8CF] rounded-2xl p-8 max-w-4xl shadow-sm"
      data-node-id="95:4758"
      data-name="CountryForm"
    >
      <div className="border-b border-[#DDD8CF] pb-5 mb-6">
        <h2 className="text-[28px] font-bold text-[#0B0C0E] tracking-tight leading-[36px]">
          {isEdit ? "Edit Country" : "Create Country"}
        </h2>
        <p className="text-sm text-[#5B616B] mt-1">
          Configure country ISO2 designation, default timezone, currency, and multi-lingual
          representation.
        </p>
      </div>

      {errorMessage && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* ISO2 code */}
        <div>
          <label
            htmlFor="country-iso2"
            className="block text-sm font-semibold text-[#0B0C0E] mb-1.5"
          >
            ISO2 code <span className="text-red-500">*</span>
          </label>
          <input
            id="country-iso2"
            type="text"
            maxLength={2}
            value={isoCode}
            onChange={(e) => setIsoCode(e.target.value.toUpperCase())}
            placeholder="2-character code (e.g. FR, MC)"
            required
            className="w-full h-12 px-3.5 bg-white border border-[#DDD8CF] rounded-lg text-base text-[#0B0C0E] uppercase focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
          />
          <p className="text-xs text-[#5B616B] mt-1">
            Required on create. 2-letter uppercase ISO code.
          </p>
        </div>

        {/* Timezone */}
        <div>
          <label
            htmlFor="country-timezone"
            className="block text-sm font-semibold text-[#0B0C0E] mb-1.5"
          >
            Timezone (IANA)
          </label>
          <input
            id="country-timezone"
            type="text"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            placeholder="e.g. Europe/Paris"
            className="w-full h-12 px-3.5 bg-white border border-[#DDD8CF] rounded-lg text-base text-[#0B0C0E] focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
          />
          <p className="text-xs text-[#5B616B] mt-1">
            Default representative timezone for country.
          </p>
        </div>

        {/* Localized name (EN) */}
        <div>
          <label
            htmlFor="country-name-en"
            className="block text-sm font-semibold text-[#0B0C0E] mb-1.5"
          >
            Localized name (EN) <span className="text-red-500">*</span>
          </label>
          <input
            id="country-name-en"
            type="text"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="English country name (e.g. France)"
            required
            className="w-full h-12 px-3.5 bg-white border border-[#DDD8CF] rounded-lg text-base text-[#0B0C0E] focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
          />
        </div>

        {/* Localized name (FR) */}
        <div>
          <label
            htmlFor="country-name-fr"
            className="block text-sm font-semibold text-[#0B0C0E] mb-1.5"
          >
            Localized name (FR)
          </label>
          <input
            id="country-name-fr"
            type="text"
            value={nameFr}
            onChange={(e) => setNameFr(e.target.value)}
            placeholder="Nom français (e.g. France)"
            className="w-full h-12 px-3.5 bg-white border border-[#DDD8CF] rounded-lg text-base text-[#0B0C0E] focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
          />
        </div>

        {/* Currency */}
        <div>
          <label
            htmlFor="country-currency"
            className="block text-sm font-semibold text-[#0B0C0E] mb-1.5"
          >
            Currency (ISO 4217)
          </label>
          <input
            id="country-currency"
            type="text"
            maxLength={3}
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
            placeholder="e.g. EUR, USD, GBP, CHF"
            className="w-full h-12 px-3.5 bg-white border border-[#DDD8CF] rounded-lg text-base text-[#0B0C0E] uppercase focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
          />
        </div>

        {/* Phone Code */}
        <div>
          <label
            htmlFor="country-phone"
            className="block text-sm font-semibold text-[#0B0C0E] mb-1.5"
          >
            Phone Dial Code
          </label>
          <input
            id="country-phone"
            type="text"
            value={phoneCode}
            onChange={(e) => setPhoneCode(e.target.value)}
            placeholder="e.g. +33, +377, +1"
            className="w-full h-12 px-3.5 bg-white border border-[#DDD8CF] rounded-lg text-base text-[#0B0C0E] focus:outline-none focus:ring-2 focus:ring-[#0B0C0E]"
          />
        </div>

        {/* Sort order */}
        <div>
          <label
            htmlFor="country-sort"
            className="block text-sm font-semibold text-[#0B0C0E] mb-1.5"
          >
            Sort order
          </label>
          <input
            id="country-sort"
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
            htmlFor="country-active"
            className="block text-sm font-semibold text-[#0B0C0E] mb-1.5"
          >
            Active
          </label>
          <select
            id="country-active"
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
          {isSubmitting ? "Saving..." : "Save country"}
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
