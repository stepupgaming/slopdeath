"use client";

import { siteConfig } from "@workspace/core/config/site";
import { Button } from "@workspace/ui/components/button";
import { Logo } from "@workspace/ui/components/landing/logo";
import { cn } from "@workspace/ui/lib/utils";
import { ArrowRight, Menu, X } from "lucide-react";
import Link from "next/link";
import React from "react";

const menuItems = [
  { name: "Write", href: "/home" },
  { name: "Your Voice", href: "/dashboard/overview" },
  { name: "Claude & CLI", href: "/dashboard/reports" },
];

export const HeroHeader = () => {
  const [menuState, setMenuState] = React.useState(false);
  const [isScrolled, setIsScrolled] = React.useState(false);

  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header>
      <nav
        className="fixed z-20 w-full px-3"
        data-state={menuState && "active"}
      >
        <div
          className={cn(
            "mx-auto mt-2 max-w-5xl px-5 transition-all duration-300",
            isScrolled &&
              "max-w-4xl rounded-2xl border bg-background/80 shadow-md backdrop-blur-lg"
          )}
        >
          <div className="flex items-center justify-between gap-4 py-3">
            <Link
              aria-label="Slopdeath home"
              className="flex shrink-0 items-center gap-2.5"
              href="/"
            >
              <Logo className="size-7" />
              <span className="font-bold text-base tracking-tight">
                {siteConfig.name}
              </span>
            </Link>

            <ul className="hidden items-center gap-8 text-sm lg:flex">
              {menuItems.map((item) => (
                <li key={item.name}>
                  <Link
                    className="whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground"
                    href={item.href}
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="hidden shrink-0 items-center gap-2 lg:flex">
              <Button asChild={true} size="sm">
                <Link href="/home">
                  <span>Open App</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </div>

            <button
              aria-label={menuState ? "Close Menu" : "Open Menu"}
              className="relative z-20 block cursor-pointer p-2 lg:hidden"
              onClick={() => setMenuState(!menuState)}
              type="button"
            >
              {menuState ? (
                <X className="size-5" />
              ) : (
                <Menu className="size-5" />
              )}
            </button>
          </div>

          {menuState ? (
            <div className="mb-4 space-y-4 border-t pt-4 lg:hidden">
              <ul className="space-y-3 text-sm">
                {menuItems.map((item) => (
                  <li key={item.name}>
                    <Link
                      className="block text-muted-foreground hover:text-foreground"
                      href={item.href}
                      onClick={() => setMenuState(false)}
                    >
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <Button asChild={true} className="w-full" size="sm">
                <Link href="/home" onClick={() => setMenuState(false)}>
                  <span>Open App</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </div>
          ) : null}
        </div>
      </nav>
    </header>
  );
};
