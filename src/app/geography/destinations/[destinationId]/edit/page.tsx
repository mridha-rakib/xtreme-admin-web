"use client";

import { CommandCenterShell } from "@/components/layout/CommandCenterShell";
import { DestinationForm } from "@/features/geography/DestinationForm";
import { useSession } from "@/lib/auth/session";
import { geographyRepository } from "@/lib/mock/geography";
import type { GeographyDestination } from "@/types";
import Link from "next/link";
import { useParams } from "next/navigation";
import React, { useEffect, useState } from "react";

export default function EditDestinationPage() {
  const params = useParams();
  const destinationId = typeof params?.destinationId === "string" ? params.destinationId : "";
  const { user } = useSession();

  const [destination, setDestination] = useState<GeographyDestination | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);

  useEffect(() => {
    if (destinationId && user) {
      try {
        const data = geographyRepository.getDestinationById(destinationId, user);
        setDestination(data);
        setAccessError(null);
      } catch (err) {
        setDestination(null);
        setAccessError(err instanceof Error ? err.message : "Access Denied");
      }
    }
    setLoading(false);
  }, [destinationId, user]);

  return (
    <CommandCenterShell>
      <div
        className="p-8 max-w-[1280px] w-full"
        data-node-id="95:4898"
        data-name="CC-GEO-04__Edit_Destination"
      >
        {loading ? (
          <div className="p-8 text-center text-[#5B616B]">Loading destination record...</div>
        ) : accessError ? (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-8 max-w-lg text-red-800">
            <h2 className="text-xl font-bold mb-2">Access Restricted (403)</h2>
            <p className="text-sm mb-6">{accessError}</p>
            <Link
              href="/geography"
              className="inline-flex items-center justify-center h-10 px-4 bg-[#0B0C0E] text-white rounded-lg text-sm font-semibold hover:bg-[#1C1F26]"
            >
              Return to Geography
            </Link>
          </div>
        ) : !destination ? (
          <div className="bg-white border border-[#DDD8CF] rounded-2xl p-8 max-w-lg">
            <h2 className="text-xl font-bold text-[#0B0C0E] mb-2">Destination Not Found</h2>
            <p className="text-sm text-[#5B616B] mb-6">
              The destination record with ID &apos;{destinationId}&apos; could not be located.
            </p>
            <Link
              href="/geography"
              className="inline-flex items-center justify-center h-10 px-4 bg-[#0B0C0E] text-white rounded-lg text-sm font-semibold hover:bg-[#1C1F26]"
            >
              Return to Geography
            </Link>
          </div>
        ) : (
          <DestinationForm initialData={destination} isEdit={true} />
        )}
      </div>
    </CommandCenterShell>
  );
}
