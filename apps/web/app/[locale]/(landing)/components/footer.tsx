"use client";

import { ModeSwitch } from "@workspace/core/components/common/mode-switch";
import { siteConfig } from "@workspace/core/config/site";
import { AnimatedContainer } from "@workspace/ui/components/landing/animated-container";
import { BorderBeam } from "@workspace/ui/components/landing/border-beam";
import { Logo } from "@workspace/ui/components/landing/logo";
import { TextHoverEffect } from "@workspace/ui/components/landing/text-hover-effect";
import { cn } from "@workspace/ui/lib/utils";
import Link from "next/link";
import type { ReactNode } from "react";

interface FooterLink {
  href: string;
  icon?: ReactNode;
  isExternal: boolean;
  title: string;
}

interface FooterSection {
  label: string;
  links: FooterLink[];
}

const footerLinks: FooterSection[] = [
  {
    label: "App",
    links: [
      { title: "Write", href: "/home", isExternal: false },
      { title: "Your Voice", href: "/dashboard/overview", isExternal: false },
      { title: "Draft Report", href: "/dashboard/analytics", isExternal: false },
      { title: "Settings", href: "/settings", isExternal: false },
    ],
  },
  {
    label: "Integrations",
    links: [
      {
        title: "Claude Desktop Plugin",
        href: "/dashboard/reports",
        isExternal: false,
      },
      { title: "CLI & Agent Skill", href: "/dashboard/reports", isExternal: false },
      { title: "Writing Guides", href: "/dashboard/reports", isExternal: false },
    ],
  },
];

export function Footer() {
  return (
    <footer
      className={cn(
        "relative mx-auto flex w-full max-w-5xl flex-col items-center justify-center overflow-hidden rounded-t-4xl border-t px-6 md:rounded-t-6xl md:px-8",
        "dark:bg-[radial-gradient(35%_128px_at_50%_0%,--theme(--color-foreground/.1),transparent)]"
      )}
    >
      <div className="absolute top-0 right-1/2 left-1/2 h-px w-1/3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground/20 blur" />

      <div className="grid w-full gap-8 py-8 md:py-10 lg:grid-cols-3 lg:gap-8">
        <AnimatedContainer className="space-y-4">
          <Link href="/">
            <div className="flex flex-row items-center gap-2">
              <Logo className="size-8!" />
              <h2 className="font-bold text-xl">{siteConfig.name}</h2>
            </div>
          </Link>
          <p className="mt-4 text-muted-foreground text-sm">
            {siteConfig.headline}
          </p>
          <ModeSwitch />
        </AnimatedContainer>

        <div className="mt-6 grid grid-cols-2 gap-8 lg:col-span-2 lg:mt-0">
          {footerLinks.map((section, index) => (
            <AnimatedContainer delay={0.1 + index * 0.1} key={section.label}>
              <div className="mb-6 md:mb-0">
                <h3 className="font-semibold text-xs uppercase tracking-wider">
                  {section.label}
                </h3>
                <ul className="mt-4 space-y-2 text-muted-foreground text-sm">
                  {section.links.map((link) => (
                    <li key={link.title}>
                      <Link
                        className="inline-flex items-center duration-250 hover:text-foreground"
                        href={link.href}
                      >
                        {link.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </AnimatedContainer>
          ))}
        </div>
      </div>
      <div className="flex w-full items-center justify-center overflow-hidden">
        <TextHoverEffect text={siteConfig.name.toUpperCase()} />
      </div>
      <BorderBeam
        className="from-transparent via-primary to-transparent"
        duration={6}
        size={200}
      />
    </footer>
  );
}
