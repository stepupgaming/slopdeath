import { siteConfig } from "@workspace/core/config/site";
import {
  BookOpen,
  Fingerprint,
  Gauge,
  type LucideIcon,
  PenLine,
  Search,
  Settings,
} from "lucide-react";
import type { ComponentType, SVGProps } from "react";

export type NavIcon = LucideIcon | ComponentType<SVGProps<SVGSVGElement>>;

export interface UserNavItem {
  avatar: string;
  email: string;
  name: string;
}

export interface SubNavItem {
  title: string;
  translationKey: string;
  url: string;
}

export interface MainNavItem {
  href?: string;
  icon: NavIcon;
  isActive?: boolean;
  items?: SubNavItem[];
  title: string;
  translationKey: string;
  url: string;
}

export interface MobileNavItem {
  href?: string;
  icon: NavIcon;
  title: string;
  translationKey: string;
  url: string;
}

export interface SecondaryNavItem {
  external?: boolean;
  icon: NavIcon;
  title: string;
  translationKey: string;
  url: string;
}

export interface ProjectNavItem {
  icon: NavIcon;
  name: string;
  translationKey: string;
  url: string;
}

export interface ProfileNavItem {
  icon: NavIcon;
  title: string;
  translationKey: string;
  url: string;
}

export interface ProfileNavGroup {
  id: string;
  items: ProfileNavItem[];
}

export interface NavigationData {
  navMain: MainNavItem[];
  navMobile: MobileNavItem[];
  navProfile: ProfileNavGroup[];
  navSecondary: SecondaryNavItem[];
  projects: ProjectNavItem[];
  user: UserNavItem;
}

export const navigationData: NavigationData = {
  user: {
    name: siteConfig.name,
    email: "Local workspace",
    avatar: "/avatar.svg",
  },
  navMain: [
    {
      title: "Write",
      url: "/home",
      icon: PenLine,
      isActive: true,
      items: [],
      translationKey: "home",
    },
    {
      title: "Your Voice",
      url: "/dashboard/overview",
      icon: Fingerprint,
      items: [],
      translationKey: "overview",
    },
    {
      title: "Draft Report",
      url: "/dashboard/analytics",
      icon: Gauge,
      items: [],
      translationKey: "analytics",
    },
    {
      title: "Claude & CLI",
      url: "/dashboard/reports",
      icon: BookOpen,
      items: [],
      translationKey: "reports",
    },
  ],
  navMobile: [
    { title: "Write", url: "/home", icon: PenLine, translationKey: "home" },
    {
      title: "Voice",
      url: "/dashboard/overview",
      icon: Fingerprint,
      translationKey: "overview",
    },
    {
      title: "Report",
      url: "/dashboard/analytics",
      icon: Gauge,
      translationKey: "analytics",
    },
    {
      title: "Tools",
      url: "/dashboard/reports",
      icon: BookOpen,
      translationKey: "reports",
    },
    {
      title: "Settings",
      url: "/settings",
      icon: Settings,
      translationKey: "settings",
    },
  ],
  navSecondary: [
    {
      title: "Settings",
      url: "/settings",
      icon: Settings,
      translationKey: "settings",
    },
  ],
  projects: [],
  navProfile: [
    {
      id: "group-1",
      items: [
        {
          title: "Search",
          url: "#search",
          icon: Search,
          translationKey: "search",
        },
      ],
    },
  ],
};
