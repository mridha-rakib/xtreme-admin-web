"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AccessSystemTabs() {
  const pathname = usePathname();
  const isAccess = pathname === "/access" || pathname.startsWith("/access/");
  const isNotifications = pathname.startsWith("/settings/notifications");

  return (
    <div
      className="flex items-center gap-2 border-b border-[#DDD8CF] mb-6"
      role="tablist"
      aria-label="System Access Navigation"
    >
      <Link
        href="/access"
        role="tab"
        aria-selected={isAccess}
        className={`px-4 py-2.5 text-[13px] font-semibold border-b-2 transition-colors ${
          isAccess
            ? "border-[#0B0C0E] text-[#0B0C0E]"
            : "border-transparent text-[#5B616B] hover:text-[#0B0C0E]"
        }`}
      >
        Operational Users
      </Link>
      <Link
        href="/settings/notifications"
        role="tab"
        aria-selected={isNotifications}
        className={`px-4 py-2.5 text-[13px] font-semibold border-b-2 transition-colors ${
          isNotifications
            ? "border-[#0B0C0E] text-[#0B0C0E]"
            : "border-transparent text-[#5B616B] hover:text-[#0B0C0E]"
        }`}
      >
        Notification Type Control
      </Link>
    </div>
  );
}
