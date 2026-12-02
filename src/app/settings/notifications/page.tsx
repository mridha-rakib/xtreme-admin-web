"use client";

import { CommandCenterShell } from "@/components/layout/CommandCenterShell";
import { AccessDeniedState } from "@/components/ui";
import { AccessSystemTabs } from "@/features/access/AccessSystemTabs";
import { useSession } from "@/lib/auth/session";
import { notificationRepository } from "@/lib/mock/notifications";
import { hasEffectivePermission } from "@/lib/permissions/effective-permissions";
import {
  APPROVED_NOTIFICATION_CHANNELS,
  type NotificationChannel,
  type NotificationTypeControl,
} from "@/types";
import { useEffect, useState } from "react";

export default function NotificationTypeControlPage() {
  const { user } = useSession();
  const [controls, setControls] = useState<NotificationTypeControl[]>([]);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [channelFilter, setChannelFilter] = useState<string>("ALL");
  const [enabledFilter, setEnabledFilter] = useState<string>("ALL");

  useEffect(() => {
    const loadControls = () => {
      if (!user) {
        setControls([]);
        return;
      }
      try {
        const list = notificationRepository.listControls(user, {
          search: searchQuery.trim() || undefined,
          channel: channelFilter === "ALL" ? "ALL" : (channelFilter as NotificationChannel),
          enabled: enabledFilter === "ALL" ? "ALL" : enabledFilter === "ON",
        });
        setControls(list);
        setAccessError(null);
      } catch (err) {
        setControls([]);
        setAccessError(
          err instanceof Error ? err.message : "Unauthorized access to Notification Type Control.",
        );
      }
    };

    loadControls();
    const unsub = notificationRepository.subscribe(loadControls);
    return () => unsub();
  }, [user, searchQuery, channelFilter, enabledFilter]);

  const canManage = user ? hasEffectivePermission(user, "notification.manage") : false;

  const handleToggle = (item: NotificationTypeControl) => {
    if (!user) return;
    setActionFeedback(null);
    try {
      const updated = notificationRepository.toggleNotificationEnabled(user, {
        eventKey: item.eventKey,
        enabled: !item.enabled,
        expectedVersion: item.version,
      });
      setActionFeedback(
        `Notification event "${updated.eventKey}" is now ${updated.enabled ? "On" : "Off"} (v${updated.version}).`,
      );
    } catch (err) {
      setActionFeedback(
        err instanceof Error ? err.message : "Failed to update notification state.",
      );
    }
  };

  if (user && (accessError || !canManage)) {
    return (
      <CommandCenterShell>
        <div className="p-[32px] max-w-[1160px]">
          <AccessDeniedState
            title="Notification Type Control Restricted"
            description={
              accessError ||
              `Permission "notification.manage" (Super Admin) is required to view or toggle notification controls.`
            }
          />
        </div>
      </CommandCenterShell>
    );
  }

  return (
    <CommandCenterShell>
      <div
        className="p-[32px] max-w-[1160px] w-full"
        data-node-id="97:5461"
        data-name="CC-NTF-01__Super_Admin__Ready"
      >
        {/* Page Heading */}
        <div className="mb-4">
          <h1
            className="text-[28px] font-bold text-[#0B0C0E] tracking-[-0.1px] leading-[36px]"
            data-node-id="97:5500"
          >
            Notification Type Control
          </h1>
          <p className="text-[14px] text-[#5B616B] mt-1">
            Enable or disable delivery for the 19 approved Command Center notification event keys
          </p>
        </div>

        {/* Access / Notifications Shared Navigation Tabs */}
        <AccessSystemTabs />

        {/* Filter Bar */}
        <div className="bg-white border border-[#DDD8CF] rounded-[12px] p-4 mb-5 shadow-xs flex flex-col md:flex-row gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by event key, description, or recipient role..."
            className="flex-1 h-[40px] px-3.5 bg-white border border-[#DDD8CF] rounded-[8px] text-[14px] text-[#0B0C0E] placeholder-[#5B616B] focus:outline-none focus:border-[#0B0C0E]"
          />
          <select
            aria-label="Filter by channel"
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="h-[40px] px-3 bg-white border border-[#DDD8CF] rounded-[8px] text-[13px] font-medium text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
          >
            <option value="ALL">All Channels (PUSH / EMAIL / SMS)</option>
            {APPROVED_NOTIFICATION_CHANNELS.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by enabled state"
            value={enabledFilter}
            onChange={(e) => setEnabledFilter(e.target.value)}
            className="h-[40px] px-3 bg-white border border-[#DDD8CF] rounded-[8px] text-[13px] font-medium text-[#0B0C0E] focus:outline-none focus:border-[#0B0C0E]"
          >
            <option value="ALL">All States (On &amp; Off)</option>
            <option value="ON">Enabled (On)</option>
            <option value="OFF">Disabled (Off)</option>
          </select>
        </div>

        {actionFeedback && (
          <div className="mb-5 p-3.5 bg-[#ECFDF3] border border-[#A6F4C5] rounded-[10px] text-[13px] font-medium text-[#027A48]">
            {actionFeedback}
          </div>
        )}

        {/* Table Card */}
        <div
          className="bg-white border border-[#DDD8CF] rounded-[12px] overflow-hidden shadow-card mb-6"
          data-node-id="97:5501"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EEE9E0] h-[52px] border-b border-[#DDD8CF] text-[13px] font-semibold text-[#5B616B] tracking-[0.15px]">
                  <th className="px-4">Event key</th>
                  <th className="px-4">Description</th>
                  <th className="px-4">Recipient roles</th>
                  <th className="px-4">Channels</th>
                  <th className="px-4">Enabled</th>
                  <th className="px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD8CF] text-[14px]">
                {controls.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-[#5B616B]">
                      No seeded notification controls match your filter criteria.
                    </td>
                  </tr>
                ) : (
                  controls.map((item) => (
                    <tr
                      key={item.id}
                      data-testid={`ntf-row-${item.eventKey}`}
                      className="hover:bg-[#FAF8F4] transition-colors h-[58px]"
                    >
                      <td className="px-4 font-mono text-[13px] font-semibold text-[#0B0C0E]">
                        {item.eventKey}
                      </td>
                      <td className="px-4 text-[#0B0C0E]">{item.description}</td>
                      <td className="px-4 text-[12px] text-[#5B616B]">
                        {item.recipientRoles.join(", ")}
                      </td>
                      <td className="px-4 text-[12px] font-medium text-[#0B0C0E]">
                        {item.channels.join(" · ")}
                      </td>
                      <td className="px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-semibold ${
                            item.enabled
                              ? "bg-[#E6F2EC] text-[#1F6B4A]"
                              : "bg-[#F9E6E6] text-[#B33A3A]"
                          }`}
                        >
                          {item.enabled ? "On" : "Off"}
                        </span>
                      </td>
                      <td className="px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggle(item)}
                          className="text-[#164D53] font-semibold text-[13px] hover:underline cursor-pointer"
                          aria-label={`${item.enabled ? "Disable" : "Enable"} ${item.eventKey}`}
                        >
                          {item.enabled ? "Disable" : "Enable"} ›
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Scope Guard Card */}
        <div
          className="bg-white border border-[#DDD8CF] rounded-[12px] p-4 shadow-xs"
          data-node-id="97:5558"
        >
          <h2 className="text-[18px] font-semibold text-[#0B0C0E] leading-[26px]">Scope guard</h2>
          <p className="text-[14px] text-[#5B616B] leading-[22px] mt-1">
            Supported seeded event controls only. This is not a notification-history inbox and not
            an arbitrary notification workflow builder.
          </p>
        </div>
      </div>
    </CommandCenterShell>
  );
}
