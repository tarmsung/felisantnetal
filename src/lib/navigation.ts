import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Users2,
  CalendarDays,
  Stethoscope,
  AlertTriangle,
  CalendarX2,
  BarChart3,
  HeartHandshake,
  UsersRound,
  Settings,
  ScrollText,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Short line shown in the page header under the title. */
  subtitle: string;
  /** Sidebar grouping: clinical, field or admin. */
  group: "clinical" | "field" | "admin";
  /** Restrict both the nav link and the underlying page to administrators. */
  adminOnly?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    subtitle: "Clinic overview and today's activity",
    group: "clinical",
  },
  {
    label: "Patients",
    href: "/patients",
    icon: Users2,
    subtitle: "Register and search ANC patients",
    group: "clinical",
  },
  {
    label: "Appointments",
    href: "/appointments",
    icon: CalendarDays,
    subtitle: "Calendar of scheduled ANC visits",
    group: "clinical",
  },
  {
    label: "ANC Visits",
    href: "/visits",
    icon: Stethoscope,
    subtitle: "Record clinical observations",
    group: "clinical",
  },
  {
    label: "High Risk",
    href: "/high-risk",
    icon: AlertTriangle,
    subtitle: "Patients flagged for clinical review",
    group: "clinical",
  },
  {
    label: "Missed Visits",
    href: "/missed-visits",
    icon: CalendarX2,
    subtitle: "Overdue appointments and follow-up",
    group: "clinical",
  },
  {
    label: "Reports",
    href: "/reports",
    icon: BarChart3,
    subtitle: "Attendance, missed-visit and risk reports",
    group: "clinical",
  },
  {
    label: "Community Health Workers",
    href: "/community-health-workers",
    icon: HeartHandshake,
    subtitle: "Manage community health worker records",
    group: "field",
  },
  {
    label: "Users",
    href: "/users",
    icon: UsersRound,
    subtitle: "Manage staff accounts and roles",
    group: "admin",
    adminOnly: true,
  },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
    subtitle: "Clinic, schedule, rules and notifications",
    group: "admin",
    adminOnly: true,
  },
  {
    label: "Audit Logs",
    href: "/audit-logs",
    icon: ScrollText,
    subtitle: "Trace who changed what, and when",
    group: "admin",
    adminOnly: true,
  },
];

export function findNavItem(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
}
