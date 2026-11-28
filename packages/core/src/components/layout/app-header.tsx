"use client";

import { ModeToggle } from "@workspace/core/components/common/mode-toggle";
import { formatHotkeyDisplay } from "@workspace/core/lib/utils";
import { useCommandPaletteStore } from "@workspace/core/stores/command-palette-store";
import { useTranslations } from "@workspace/i18n";
import { Button } from "@workspace/ui/components/button";
import { Kbd } from "@workspace/ui/components/kbd";
import { Separator } from "@workspace/ui/components/separator";
import { SidebarTrigger } from "@workspace/ui/components/sidebar";
import { Search } from "lucide-react";
import type { ComponentType } from "react";

const PAGE_TITLES: Record<string, string> = {
  "/": "Write",
  "/home": "Write",
  "/dashboard": "Your Voice",
  "/dashboard/overview": "Your Voice",
  "/dashboard/analytics": "Draft Report",
  "/dashboard/reports": "Claude & CLI",
  "/settings": "Settings",
};

interface AppHeaderProps {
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

export function AppHeader({ pathname }: AppHeaderProps) {
  const t = useTranslations("Navigation");
  const toggleCommandPalette = useCommandPaletteStore((s) => s.toggle);
  const normalized = pathname.endsWith("/") && pathname.length > 1
    ? pathname.slice(0, -1)
    : pathname;
  const pageTitle = PAGE_TITLES[normalized] ?? "Slopdeath";

  return (
    <header className="hidden h-12 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:flex">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1 cursor-pointer" />
        <Separator
          className="mx-2 data-vertical:h-4 data-vertical:self-center"
          orientation="vertical"
        />

        <span className="font-semibold text-sm tracking-tight">
          {pageTitle}
        </span>

        <div className="ml-auto flex items-center gap-2">
          <Button
            className="hidden w-56 justify-between lg:flex"
            onClick={toggleCommandPalette}
            size="sm"
            variant="outline"
          >
            <span className="flex items-center gap-2">
              <Search className="size-3.5 text-muted-foreground" />
              <span className="font-normal text-muted-foreground text-xs">
                {t("search")}
              </span>
            </span>
            <span className="flex items-center gap-1">
              <Kbd>{formatHotkeyDisplay("mod")}</Kbd>
              <Kbd>K</Kbd>
            </span>
          </Button>
          <Button
            className="flex lg:hidden"
            onClick={toggleCommandPalette}
            size="icon"
            variant="ghost"
          >
            <Search className="size-4" />
          </Button>
          <ModeToggle />
        </div>
      </div>
    </header>
  );
}
