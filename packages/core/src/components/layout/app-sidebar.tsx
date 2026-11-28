"use client";

import { MainNav } from "@workspace/core/components/navigation/main-nav";
import { SecondaryNav } from "@workspace/core/components/navigation/secondary-nav";
import { navigationData } from "@workspace/core/config/navigation";
import { siteConfig } from "@workspace/core/config/site";
import { useMounted } from "@workspace/core/hooks/use-mounted";
import { useSidebarStore } from "@workspace/core/stores/sidebar-store";
import { useSlopdeathStore } from "@workspace/core/stores/slopdeath-store";
import { Logo } from "@workspace/ui/components/landing/logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@workspace/ui/components/sidebar";
import { Fingerprint } from "lucide-react";
import type * as React from "react";
import type { ComponentType } from "react";
import { useCallback } from "react";

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  LinkComponent?:
    | ComponentType<{
        href: string;
        children: React.ReactNode;
        onClick?: () => void;
        className?: string;
      }>
    | "a";
  pathname: string;
}

export function AppSidebar({
  pathname,
  LinkComponent = "a",
  ...props
}: AppSidebarProps) {
  const { isMobile, setOpenMobile } = useSidebar();
  const { variant } = useSidebarStore();
  const voice = useSlopdeathStore((s) => s.voice);
  const advancedMode = useSlopdeathStore((s) => s.advancedMode);
  const mounted = useMounted();

  const visibleMainNav = advancedMode
    ? navigationData.navMain
    : navigationData.navMain.filter((item) => item.url !== "/dashboard/analytics");

  const picksCount = Object.keys(voice.tastePicks).length;
  const voiceSubtitle =
    voice.quantitativeFingerprint.sampleCount > 0
      ? `${voice.quantitativeFingerprint.sampleCount} writing sample${voice.quantitativeFingerprint.sampleCount === 1 ? "" : "s"}`
      : picksCount > 0
        ? `${picksCount}/8 taste picks`
        : "Set up your voice";

  const handleLinkClick = useCallback(() => {
    if (isMobile) {
      setOpenMobile(false);
    }
  }, [isMobile, setOpenMobile]);

  if (!mounted) {
    return null;
  }

  return (
    <Sidebar collapsible="icon" variant={variant} {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild={true}
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <LinkComponent href="/" onClick={handleLinkClick}>
                <Logo className="!size-6" />
                <span className="font-bold text-base tracking-tight">
                  {siteConfig.name}
                </span>
              </LinkComponent>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <MainNav
          items={visibleMainNav}
          LinkComponent={LinkComponent}
          pathname={pathname}
        />
        <SecondaryNav
          className="mt-auto"
          items={navigationData.navSecondary}
          LinkComponent={LinkComponent}
          pathname={pathname}
        />
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild={true}
              className="h-auto py-2"
              tooltip={`Voice: ${voice.name}`}
            >
              <LinkComponent
                href="/dashboard/overview"
                onClick={handleLinkClick}
              >
                <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/15 text-primary">
                  <Fingerprint className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-xs leading-tight">
                  <span className="truncate font-semibold">{voice.name}</span>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {voiceSubtitle}
                  </span>
                </div>
              </LinkComponent>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
