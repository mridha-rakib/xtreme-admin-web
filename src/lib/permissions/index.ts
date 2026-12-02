import {
  type CommandCenterNavItem,
  type CommandCenterRole,
  hasCommandCenterPermission,
} from "@/types";

export const COMMAND_CENTER_NAV_ITEMS: readonly CommandCenterNavItem[] = [
  {
    id: "home",
    label: "Home",
    href: "/",
    iconName: "home",
    requiredPermission: "view:dashboard",
    section: "main",
  },
  {
    id: "customers",
    label: "Customers",
    href: "/customers",
    iconName: "user",
    requiredPermission: "view:customers",
    section: "main",
  },
  {
    id: "bookings",
    label: "Bookings",
    href: "/bookings",
    iconName: "calendar",
    requiredPermission: "view:bookings",
    section: "main",
  },
  {
    id: "trips",
    label: "Trips",
    href: "/trips",
    iconName: "plane",
    requiredPermission: "view:trips",
    section: "main",
  },
  {
    id: "concierge",
    label: "Concierge",
    href: "/concierge",
    iconName: "cloche",
    requiredPermission: "view:concierge",
    section: "main",
  },
  {
    id: "vendors",
    label: "Vendors",
    href: "/vendors",
    iconName: "store",
    requiredPermission: "view:vendors",
    section: "management",
  },
  {
    id: "assets",
    label: "Assets",
    href: "/assets",
    iconName: "layers",
    requiredPermission: "view:assets",
    section: "management",
  },
  {
    id: "availability",
    label: "Availability",
    href: "/availability",
    iconName: "calendar",
    requiredPermission: "view:assets",
    section: "management",
  },
  {
    id: "pricing",
    label: "Pricing",
    href: "/pricing",
    iconName: "tag",
    requiredPermission: "view:finance",
    section: "management",
  },
  {
    id: "finance",
    label: "Finance",
    href: "/finance",
    iconName: "bars",
    requiredPermission: "view:finance",
    section: "management",
  },
  {
    id: "catalog",
    label: "Catalog",
    href: "/catalog",
    iconName: "book",
    requiredPermission: "view:assets",
    section: "management",
  },
  {
    id: "geography",
    label: "Geography",
    href: "/geography",
    iconName: "pin",
    requiredPermission: "view:dashboard",
    section: "management",
  },
  {
    id: "assignments",
    label: "Assignments",
    href: "/assignments",
    iconName: "clipboard",
    requiredPermission: "view:trips",
    section: "management",
  },
  {
    id: "access",
    label: "Access",
    href: "/access",
    iconName: "key",
    requiredPermission: "manage:users",
    section: "system",
  },
  {
    id: "support-legal",
    label: "Support & Legal",
    href: "/support-legal",
    iconName: "shield",
    requiredPermission: "view:dashboard",
    section: "system",
  },
] as const;

export function getVisibleNavItems(
  role: CommandCenterRole | null | undefined,
): CommandCenterNavItem[] {
  if (!role) return [];

  if (role === "VENDOR") {
    return [
      {
        id: "home",
        label: "Home",
        href: "/",
        iconName: "home",
        requiredPermission: "view:dashboard",
        section: "main",
      },
      {
        id: "bookings",
        label: "Bookings",
        href: "/bookings",
        iconName: "calendar",
        requiredPermission: "view:bookings",
        section: "main",
      },
      {
        id: "vendors",
        label: "Vendors",
        href: "/vendor/organization",
        iconName: "store",
        requiredPermission: "view:dashboard",
        section: "management",
      },
      {
        id: "assets",
        label: "Assets",
        href: "/assets",
        iconName: "layers",
        requiredPermission: "view:assets",
        section: "management",
      },
      {
        id: "availability",
        label: "Availability",
        href: "/availability",
        iconName: "calendar",
        requiredPermission: "view:assets",
        section: "management",
      },
      {
        id: "pricing",
        label: "Pricing",
        href: "/pricing",
        iconName: "tag",
        requiredPermission: "view:dashboard",
        section: "management",
      },
      {
        id: "finance",
        label: "Finance",
        href: "/finance",
        iconName: "bars",
        requiredPermission: "view:dashboard",
        section: "management",
      },
      {
        id: "assignments",
        label: "Assignments",
        href: "/assignments",
        iconName: "clipboard",
        requiredPermission: "view:dashboard",
        section: "management",
      },
      {
        id: "support-legal",
        label: "Support & Legal",
        href: "/support-legal",
        iconName: "shield",
        requiredPermission: "view:dashboard",
        section: "system",
      },
    ];
  }

  return COMMAND_CENTER_NAV_ITEMS.filter((item) =>
    hasCommandCenterPermission(role, item.requiredPermission),
  );
}

export * from "./effective-permissions";
