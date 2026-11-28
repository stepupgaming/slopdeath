"use client";

import { LanguageCard } from "@workspace/core/components/common/language-card";
import { ModeCard } from "@workspace/core/components/common/mode-card";
import { SidebarVariantCard } from "@workspace/core/components/common/sidebar-variant-card";
import { ThemesList } from "@workspace/core/components/common/themes-list";
import { LlmSettingsCard } from "@workspace/core/components/slopdeath/llm-settings-card";
import { ScrollArea, ScrollBar } from "@workspace/ui/components/scroll-area";

export function SettingsPage() {
  return (
    <ScrollArea className="h-[calc(100vh-3.5rem)] w-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 p-4 pb-28 md:p-6 md:pb-8">
        <LlmSettingsCard />
        <LanguageCard />
        <ModeCard />
        <div className="hidden md:block">
          <SidebarVariantCard />
        </div>
        <ThemesList />
      </div>
      <ScrollBar orientation="vertical" />
    </ScrollArea>
  );
}
