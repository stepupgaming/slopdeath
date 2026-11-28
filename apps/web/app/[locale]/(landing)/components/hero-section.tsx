"use client";

import { siteConfig } from "@workspace/core/config/site";
import {
  auditText,
  type GenreId,
  verifyFactLock,
} from "@workspace/engine";
import { Button } from "@workspace/ui/components/button";
import { AnimatedGroup } from "@workspace/ui/components/landing/animated-group";
import { BorderBeam } from "@workspace/ui/components/landing/border-beam";
import { TextEffect } from "@workspace/ui/components/landing/text-effect";
import { ArrowRight, Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { transitionVariants } from "@/lib/animations";

interface HeroDemoSample {
  clean: string;
  genre: GenreId;
  id: string;
  label: string;
  slop: string;
}

const HERO_DEMOS: HeroDemoSample[] = [
  {
    id: "blog",
    label: "Blog Post",
    genre: "articles",
    slop: `In today's fast-paced digital landscape, remote teams must navigate the complexities of async communication. Daily standups serve as a pivotal mechanism for fostering alignment, empowering teams to ship faster without sacrificing clarity. It's not just about status updates—it's about unlocking seamless collaboration. In March 2026, our 14-person team cut meeting time from 11 hours to 3 hours a week, which likely saved everyone's sanity. Ultimately, rethinking meetings stands as a testament to intentional culture. [Insert Quote]`,
    clean: `Our 14-person team used to spend 11 hours a week in status meetings. Half the room answered Slack on mute while waiting to read a Jira ticket out loud. In March 2026 we killed every recurring standup except Monday planning and a Friday demo, dropping meeting time to 3 hours a week. A few bugs still slip through in chat, sure—but nobody wants the daily call back, and we likely gained an extra afternoon of real work every week.`,
  },
  {
    id: "script",
    label: "YouTube Script",
    genre: "scripts",
    slop: `Have you ever wondered why your home office audio still sounds echoey? In today's video, we will explore the intricate landscape of acoustic treatment, highlighting the crucial role of room reflections without sacrificing your budget. Furthermore, our $40 moving-blanket test in February 2026 cut reverb time from 1.2s to 0.4s, which might surprise audio purists.`,
    clean: `Stop shopping for a better mic—your room is the problem. In February 2026 I hung two $40 moving blankets behind my desk and watched the echo drop from 1.2s down to 0.4s. Looks ridiculous on Zoom, honestly, and it might make audio purists cringe, but my cheap USB mic instantly sounded like a real studio.`,
  },
  {
    id: "email",
    label: "Work Email",
    genre: "replies",
    slop: `I hope this email finds you well! Thank you for raising this important concern. I completely share your frustration regarding the Q2 invoice delay. In order to ensure a seamless resolution without compromising accuracy, accounting found the $4,200 billing mismatch on Tuesday and will wire the credit around 3pm Thursday. Let me know if you have any questions!`,
    clean: `Sorry for the hold-up on the Q2 invoice. Accounting found the $4,200 billing mismatch on Tuesday and will wire the credit around 3pm Thursday. Ping me if it hasn't hit your account by Friday morning.`,
  },
];

const CORE_POINTS = [
  {
    num: "01",
    title: "Keeps your facts intact",
    body: "Most rewriters mangle numbers, drop dates, or make things up. Slopdeath locks every figure, quote, and link from your source text and checks that every one survived.",
  },
  {
    num: "02",
    title: "Learns how you actually write",
    body: "No past writing required. Pick between 8 short examples of how you'd say something, and Slopdeath builds a voice profile from scratch—then adapts whenever you edit an output.",
  },
  {
    num: "03",
    title: "Works wherever you draft",
    body: "Use the web app with zero API keys, install the desktop app, plug it straight into Claude Desktop via MCP, or run it in your terminal.",
  },
];

export default function HeroSection() {
  const [activeDemoId, setActiveDemoId] = useState<string>("blog");
  const activeDemo =
    HERO_DEMOS.find((d) => d.id === activeDemoId) ?? HERO_DEMOS[0]!;

  const slopAudit = useMemo(
    () => auditText(activeDemo.slop, { genre: activeDemo.genre }),
    [activeDemo]
  );
  const factDiff = useMemo(
    () => verifyFactLock(activeDemo.slop, activeDemo.clean),
    [activeDemo]
  );

  const issueCount = slopAudit.hardDefects.length + slopAudit.warnings.length;

  return (
    <main className="overflow-hidden">
      <div
        aria-hidden={true}
        className="absolute inset-0 isolate hidden opacity-65 contain-strict lg:block"
      >
        <div className="absolute top-0 left-0 h-320 w-140 -translate-y-87.5 -rotate-45 rounded-full bg-[radial-gradient(68.54%_68.72%_at_55.02%_31.46%,hsla(0,0%,85%,.08)_0,hsla(0,0%,55%,.02)_50%,hsla(0,0%,45%,0)_80%)]" />
        <div className="absolute top-0 left-0 h-320 w-60 -rotate-45 rounded-full bg-[radial-gradient(50%_50%_at_50%_50%,hsla(0,0%,85%,.06)_0,hsla(0,0%,45%,.02)_80%,transparent_100%)] [translate:5%_-50%]" />
      </div>

      {/* HERO */}
      <section>
        <div className="relative pt-28 md:pt-36">
          <AnimatedGroup
            className="mask-b-from-35% mask-b-to-90% absolute inset-0 top-56 -z-20 lg:top-32"
            variants={{
              container: { visible: { transition: { delayChildren: 0.4 } } },
              item: {
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0, transition: { duration: 1.2 } },
              },
            }}
          >
            <Image
              alt="background"
              className="hidden size-full dark:block"
              height="4095"
              priority={true}
              src="/night-background.webp"
              width="3276"
            />
          </AnimatedGroup>

          <div
            aria-hidden={true}
            className="absolute inset-0 -z-10 size-full [background:radial-gradient(125%_125%_at_50%_100%,transparent_0%,var(--color-background)_75%)]"
          />

          <div className="mx-auto max-w-5xl px-6">
            <div className="text-center sm:mx-auto">
              <TextEffect
                as="h1"
                className="mx-auto max-w-3xl text-balance font-bold text-4xl tracking-tight sm:text-6xl lg:text-7xl"
                preset="fade-in-blur"
                speedSegment={0.3}
              >
                {siteConfig.headline}
              </TextEffect>

              <TextEffect
                as="p"
                className="mx-auto mt-6 max-w-2xl text-balance text-base text-muted-foreground sm:text-lg"
                delay={0.3}
                per="line"
                preset="fade-in-blur"
                speedSegment={0.3}
              >
                {siteConfig.description}
              </TextEffect>

              <AnimatedGroup
                className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
                variants={transitionVariants}
              >
                <Button asChild={true} className="px-6 text-base" size="lg">
                  <Link href="/home">
                    <span>Start Writing</span>
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button
                  asChild={true}
                  className="px-6 text-base"
                  size="lg"
                  variant="outline"
                >
                  <Link href="/dashboard/overview">Build Your Voice</Link>
                </Button>
              </AnimatedGroup>
            </div>

            {/* CLEAN BEFORE / AFTER DEMO */}
            <div className="relative mt-14 md:mt-16">
              <div className="relative mx-auto overflow-hidden rounded-2xl border bg-card/90 p-4 shadow-xl backdrop-blur-sm sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                  <div className="flex flex-wrap items-center gap-1">
                    {HERO_DEMOS.map((demo) => (
                      <Button
                        key={demo.id}
                        onClick={() => setActiveDemoId(demo.id)}
                        size="sm"
                        variant={activeDemoId === demo.id ? "default" : "ghost"}
                      >
                        {demo.label}
                      </Button>
                    ))}
                  </div>
                  <Link
                    className="inline-flex items-center gap-1 text-muted-foreground text-xs transition-colors hover:text-foreground"
                    href="/home"
                  >
                    Try with your own text
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="flex min-w-0 flex-col justify-between rounded-xl border border-destructive/25 bg-destructive/5 p-5 text-left">
                    <div>
                      <div className="mb-3 flex items-center justify-between text-xs">
                        <span className="font-medium text-destructive">
                          AI Draft
                        </span>
                        <span className="font-mono text-muted-foreground">
                          {issueCount} tells caught
                        </span>
                      </div>
                      <p className="text-foreground/80 text-sm leading-relaxed">
                        {activeDemo.slop}
                      </p>
                    </div>
                  </div>

                  <div className="flex min-w-0 flex-col justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-5 text-left">
                    <div>
                      <div className="mb-3 flex items-center justify-between text-xs">
                        <span className="font-medium text-emerald-700 dark:text-emerald-400">
                          After Slopdeath
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-emerald-700 dark:text-emerald-400">
                          <Check className="size-3.5" />
                          {factDiff.passed ? "Facts intact" : "Check facts"}
                        </span>
                      </div>
                      <p className="text-foreground text-sm leading-relaxed">
                        {activeDemo.clean}
                      </p>
                    </div>
                  </div>
                </div>

                <BorderBeam
                  className="from-transparent via-primary to-transparent"
                  duration={8}
                  size={220}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* THREE SIMPLE POINTS — NO WALL OF CARDS */}
      <section className="mx-auto max-w-5xl px-6 py-24">
        <div className="grid gap-10 md:grid-cols-3">
          {CORE_POINTS.map((pt) => (
            <div className="space-y-2.5" key={pt.num}>
              <div className="font-mono text-muted-foreground text-xs">
                {pt.num}
              </div>
              <h2 className="font-semibold text-base tracking-tight">
                {pt.title}
              </h2>
              <p className="text-muted-foreground text-sm leading-relaxed">
                {pt.body}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t pt-8 text-sm">
          <div className="text-muted-foreground">
            Runs offline in your browser, as a desktop app, inside Claude
            Desktop, or from the CLI.
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              className="text-foreground underline-offset-4 hover:underline"
              href="/home"
            >
              Open Editor →
            </Link>
            <Link
              className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              href="/dashboard/reports"
            >
              Claude &amp; CLI Setup →
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
