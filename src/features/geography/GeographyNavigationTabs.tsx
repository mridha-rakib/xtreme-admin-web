"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type React from "react";

export function GeographyNavigationTabs() {
  const pathname = usePathname();

  const isCoverageActive = pathname.startsWith("/geography/coverage");
  const isDirectoryActive = !isCoverageActive && pathname.startsWith("/geography");

  return (
    <div className="flex items-center gap-2 border-b border-[#DDD8CF] mb-6">
      <Link
        href="/geography"
        className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
          isDirectoryActive
            ? "border-[#0B0C0E] text-[#0B0C0E]"
            : "border-transparent text-[#5B616B] hover:text-[#0B0C0E]"
        }`}
      >
        Hierarchy Directory
      </Link>
      <Link
        href="/geography/coverage"
        className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
          isCoverageActive
            ? "border-[#0B0C0E] text-[#0B0C0E]"
            : "border-transparent text-[#5B616B] hover:text-[#0B0C0E]"
        }`}
      >
        Coverage Assignment (UI-API-07)
      </Link>
    </div>
  );
}
