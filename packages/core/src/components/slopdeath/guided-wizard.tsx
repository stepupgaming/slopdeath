"use client";

import { useSlopdeathStore } from "@workspace/core/stores/slopdeath-store";
import {
  auditText,
  buildPromptPacket,
  extractFactLockBundle,
  type GenreId,
  TASTE_TEST_PAIRS,
  verifyFactLock,
} from "@workspace/engine";
import { Button } from "@workspace/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog";
import { Textarea } from "@workspace/ui/components/textarea";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  Wand2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

interface DemoScenario {
  cleanDemoFix: string;
  genre: GenreId;
  id: string;
  sloppyDraft: string;
  subtitle: string;
  title: string;
}

const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: "demo-blog",
    genre: "articles",
    title: "Blog Post",
    subtitle: "Catches hype, antithesis, recap bookends & placeholders",
    sloppyDraft: `In today's fast-paced digital landscape, remote teams must navigate the complexities of async communication. Daily standups serve as a pivotal mechanism for fostering alignment, empowering teams to ship faster without sacrificing clarity. It's not just about status updates—it's about unlocking seamless collaboration. In March 2026, our 14-person team cut meeting time from 11 hours to 3 hours a week, which likely saved everyone's sanity. Ultimately, rethinking meetings stands as a testament to intentional culture. [Insert Quote]`,
    cleanDemoFix: `Our 14-person team used to spend 11 hours a week in status meetings. Half the room answered Slack on mute while waiting to read a Jira ticket out loud. In March 2026 we killed every recurring standup except Monday planning and a Friday demo, dropping meeting time to 3 hours a week. A few bugs still slip through in chat, sure—but nobody wants the daily call back, and we likely gained an extra afternoon of real work every week.`,
  },
  {
    id: "demo-script",
    genre: "scripts",
    title: "YouTube / Podcast Script",
    subtitle: "Converts written syntax & cliché hooks into spoken lines",
    sloppyDraft: `Have you ever wondered why your home office audio still sounds echoey? In today's video, we will explore the intricate landscape of acoustic treatment, highlighting the crucial role of room reflections without sacrificing your budget. Furthermore, our $40 moving-blanket test in February 2026 cut reverb time from 1.2s to 0.4s, which might surprise audio purists.`,
    cleanDemoFix: `Stop shopping for a better mic—your room is the problem. In February 2026 I hung two $40 moving blankets behind my desk and watched the echo drop from 1.2s down to 0.4s. Looks ridiculous on Zoom, honestly, and it might make audio purists cringe, but my cheap USB mic instantly sounded like a real studio.`,
  },
  {
    id: "demo-email",
    genre: "replies",
    title: "Workplace Email / Slack",
    subtitle: "Strips consultant greetings, fake empathy & workslop",
    sloppyDraft: `I hope this email finds you well! Thank you for raising this important concern. I completely share your frustration regarding the Q2 invoice delay. In order to ensure a seamless resolution without compromising accuracy, accounting found the $4,200 billing mismatch on Tuesday and will wire the credit around 3pm Thursday. Let me know if you have any questions!`,
    cleanDemoFix: `Sorry for the hold-up on the Q2 invoice. Accounting found the $4,200 billing mismatch on Tuesday and will wire the credit around 3pm Thursday. Ping me if it hasn't hit your account by Friday morning.`,
  },
  {
    id: "demo-comment",
    genre: "comments",
    title: "LinkedIn / Reddit Comment",
    subtitle: "Kills 'Great point!', hashtags & engagement bait",
    sloppyDraft: `Great point! You're right to point that out. Caching isn't just about speed—it's about system resilience. Here's why this matters: in 2026 we saw a 90ms Postgres lookup beat Redis when stale invalidations caused support tickets, which likely happens more often than people admit. What do you think? #Engineering #DevOps`,
    cleanDemoFix: `We tried Redis in front of that exact query in 2026 and ripped it out a month later. Stale cache invalidations caused way more support tickets than the 90ms Postgres lookup ever did—likely happens more often than people admit.`,
  },
];

const WIZARD_TASTE_IDS = [
  "tt-opening-direction",
  "tt-register-contractions",
  "tt-punctuation-emdash",
];

const STEP_LABELS = [
  "1. Pick Draft",
  "2. 60s Voice",
  "3. Slop X-Ray",
  "4. De-Slop",
  "5. Teach & Ship",
];

const TOTAL_STEPS = STEP_LABELS.length;

interface GuidedWizardProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

export function GuidedWizard({ open, onOpenChange }: GuidedWizardProps) {
  const {
    voice,
    genre,
    tier,
    draftText,
    revisedText,
    epistemic,
    tracker,
    sourceOrigin,
    setGenre,
    setDraftText,
    setRevisedText,
    setTastePick,
    captureEditDelta,
    setHasCompletedWizard,
  } = useSlopdeathStore();

  const [step, setStep] = useState(1);
  const [selectedDemoId, setSelectedDemoId] = useState<string>("demo-blog");
  const [appliedDemoFix, setAppliedDemoFix] = useState(false);

  const wizardTastePairs = useMemo(
    () => TASTE_TEST_PAIRS.filter((p) => WIZARD_TASTE_IDS.includes(p.id)),
    []
  );

  const sourceAudit = useMemo(
    () => auditText(draftText, { genre, voice }),
    [draftText, genre, voice]
  );
  const revisedAudit = useMemo(
    () => auditText(revisedText, { genre, voice }),
    [revisedText, genre, voice]
  );
  const lockedFacts = useMemo(
    () => extractFactLockBundle(draftText),
    [draftText]
  );
  const factDiff = useMemo(
    () => verifyFactLock(draftText, revisedText),
    [draftText, revisedText]
  );
  const promptPacket = useMemo(
    () =>
      buildPromptPacket({
        text: draftText,
        mode:
          sourceAudit.recommendedAction === "recreate"
            ? "recreate"
            : "refactor",
        genre,
        tier,
        voice,
        epistemic,
        tracker,
        sourceOrigin,
      }),
    [
      draftText,
      sourceAudit.recommendedAction,
      genre,
      tier,
      voice,
      epistemic,
      tracker,
      sourceOrigin,
    ]
  );

  const activeScenario =
    DEMO_SCENARIOS.find((d) => d.id === selectedDemoId) ?? DEMO_SCENARIOS[0];

  const handleSelectScenario = (scenario: DemoScenario) => {
    setSelectedDemoId(scenario.id);
    setGenre(scenario.genre);
    setDraftText(scenario.sloppyDraft);
    setRevisedText("");
    setAppliedDemoFix(false);
  };

  const handleApplyDemoFix = () => {
    if (!activeScenario) {
      return;
    }
    setRevisedText(activeScenario.cleanDemoFix);
    setAppliedDemoFix(true);
    toast.success("Demo fix applied—compare the before vs. after scores.");
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(
        `${promptPacket.systemPrompt}\n\n---\n\n${promptPacket.userPrompt}`
      );
      toast.success(
        "Prompt Packet copied. Paste into Claude/ChatGPT, then paste the result back here."
      );
    } catch {
      toast.error("Clipboard copy blocked.");
    }
  };

  const handleFinish = () => {
    setHasCompletedWizard(true);
    onOpenChange(false);
    toast.success(
      "Welcome to the Workbench! Re-open the Wizard anytime from the top bar."
    );
  };

  return (
    <Dialog
      onOpenChange={(next) => {
        if (!next) {
          setHasCompletedWizard(true);
        }
        onOpenChange(next);
      }}
      open={open}
    >
      <DialogContent className="flex max-h-[88vh] w-[92vw] max-w-4xl flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl">
        {/* Sticky Header */}
        <div className="shrink-0 space-y-4 border-b bg-card/95 px-6 pt-5 pb-4">
          <DialogHeader className="pr-8">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <Sparkles className="size-4 text-primary" />
              <DialogTitle className="font-bold text-lg">
                Slopdeath Quick-Start Wizard
              </DialogTitle>
              <span className="font-mono text-muted-foreground text-xs">
                Step {step} / {TOTAL_STEPS}
              </span>
            </div>
            <DialogDescription className="text-xs sm:text-sm">
              Walk through the 6-layer workflow in under 2 minutes—no API key or writing samples required.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-5 gap-2">
            {STEP_LABELS.map((label, idx) => {
              const num = idx + 1;
              const active = num === step;
              const done = num < step;
              return (
                <button
                  className={`truncate rounded-md border px-2.5 py-1.5 text-center font-medium text-xs transition-colors ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : done
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : "bg-muted/40 text-muted-foreground hover:bg-muted"
                  }`}
                  key={label}
                  onClick={() => setStep(num)}
                  type="button"
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Step Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          {step === 1 ? (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-base">
                  Pick a live demo scenario—or paste your own draft
                </h3>
                <p className="mt-0.5 text-muted-foreground text-xs sm:text-sm">
                  Slopdeath swaps rules by medium. An essay, YouTube script, Slack reply, and Reddit comment each have different tells.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {DEMO_SCENARIOS.map((sc) => {
                  const selected = selectedDemoId === sc.id;
                  return (
                    <button
                      className={`flex flex-col justify-between rounded-lg border p-3.5 text-left transition-all ${
                        selected
                          ? "border-primary bg-primary/10 ring-1 ring-primary"
                          : "border-border hover:bg-muted/50"
                      }`}
                      key={sc.id}
                      onClick={() => handleSelectScenario(sc)}
                      type="button"
                    >
                      <div>
                        <div className="font-mono text-[10px] text-muted-foreground uppercase tracking-wider">
                          {sc.genre}
                        </div>
                        <div className="mt-0.5 font-semibold text-sm">
                          {sc.title}
                        </div>
                        <p className="mt-1 text-muted-foreground text-xs leading-relaxed">
                          {sc.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">
                    Active Draft (edit or paste your own text)
                  </span>
                  <span className="font-mono text-muted-foreground">
                    {sourceAudit.stylometrics.wordCount} words
                  </span>
                </div>
                <Textarea
                  className="min-h-36 text-sm leading-relaxed"
                  onChange={(e) => {
                    setDraftText(e.target.value);
                    setAppliedDemoFix(false);
                  }}
                  value={draftText}
                />
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-base">
                    Build your starter Voice DNA in 3 clicks
                  </h3>
                  <p className="mt-0.5 text-muted-foreground text-xs sm:text-sm">
                    Pick whichever version sounds closer to how you want to come across. Tune all 8 pairs later in <strong>Voice Forge</strong>.
                  </p>
                </div>
                <span className="font-mono text-muted-foreground text-xs">
                  {voice.name} · {voice.maturity}
                </span>
              </div>

              <div className="space-y-3">
                {wizardTastePairs.map((pair) => {
                  const picked = voice.tastePicks[pair.id];
                  return (
                    <div
                      className="rounded-lg border bg-muted/15 p-3.5"
                      key={pair.id}
                    >
                      <div className="mb-2.5 font-semibold text-muted-foreground text-xs uppercase tracking-wide">
                        {pair.topic}
                      </div>
                      <div className="grid gap-3 md:grid-cols-2">
                        {(["A", "B"] as const).map((side) => {
                          const opt =
                            side === "A" ? pair.optionA : pair.optionB;
                          const active = picked === side;
                          return (
                            <button
                              className={`rounded-md border p-3 text-left transition-all ${
                                active
                                  ? "border-primary bg-primary/10 ring-1 ring-primary"
                                  : "bg-background hover:bg-muted/50"
                              }`}
                              key={side}
                              onClick={() => setTastePick(pair.id, side)}
                              type="button"
                            >
                              <div className="mb-1.5 flex items-center justify-between font-semibold text-xs">
                                <span>{opt.label}</span>
                                {active ? (
                                  <Check className="size-4 text-primary" />
                                ) : null}
                              </div>
                              <p className="text-muted-foreground text-xs leading-relaxed">
                                &ldquo;{opt.text}&rdquo;
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-base">
                  Live Slop X-Ray &amp; Fact-Lock Anchors
                </h3>
                <p className="mt-0.5 text-muted-foreground text-xs sm:text-sm">
                  Instead of a bogus &ldquo;AI %&rdquo;, Slopdeath flags concrete tells and locks every number, date, quote, and honest hedge before rewriting.
                </p>
              </div>

              <div className="grid grid-cols-2 divide-y rounded-lg border bg-muted/20 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                <div className="p-3.5">
                  <div className="text-muted-foreground text-xs">Craft Rubric</div>
                  <div className="mt-1 font-bold font-mono text-2xl tabular-nums">
                    {sourceAudit.rubric.total}
                    <span className="font-normal text-muted-foreground text-sm">
                      /50
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Pass target ≥ 35
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="text-muted-foreground text-xs">EQ-Slop Index</div>
                  <div className="mt-1 font-bold font-mono text-2xl tabular-nums">
                    {sourceAudit.eqBenchSlop.overall}
                    <span className="font-normal text-muted-foreground text-sm">
                      /100
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Lower is cleaner
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="text-muted-foreground text-xs">Rhythm (CV)</div>
                  <div className="mt-1 font-bold font-mono text-2xl tabular-nums">
                    {sourceAudit.stylometrics.burstinessCv}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Human: 0.40–0.70
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="text-muted-foreground text-xs">Recommended</div>
                  <div className="mt-1 truncate font-bold text-xl uppercase tracking-tight">
                    {sourceAudit.recommendedAction}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {sourceAudit.hardDefects.length} hard defect(s)
                  </div>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="min-w-0 space-y-2 rounded-lg border p-4">
                  <div className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">
                    Top Tells Flagged (
                    {sourceAudit.hardDefects.length +
                      sourceAudit.warnings.length}
                    )
                  </div>
                  <div className="max-h-48 divide-y overflow-y-auto pr-1 text-xs">
                    {sourceAudit.hardDefects.map((d, idx) => (
                      <div
                        className="border-l-2 border-l-destructive bg-destructive/5 py-1.5 pl-2.5"
                        key={`wiz-hd-${d.ruleId}-${idx}`}
                      >
                        <strong className="font-mono text-destructive">
                          HARD
                        </strong>{" "}
                        {d.label}: <code>{d.matchedText}</code>
                      </div>
                    ))}
                    {sourceAudit.warnings.slice(0, 6).map((w, idx) => (
                      <div className="py-1.5" key={`wiz-w-${w.ruleId}-${idx}`}>
                        <span className="mr-1.5 font-mono text-[11px] text-muted-foreground">
                          T{w.tier}
                        </span>
                        {w.label}: <code>{w.matchedText}</code>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="min-w-0 space-y-2.5 rounded-lg border bg-muted/20 p-4 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-muted-foreground uppercase tracking-wide">
                    <Lock className="size-3.5 text-primary" />
                    Fact-Lock Anchors
                  </div>
                  <div className="space-y-1">
                    {lockedFacts.numbers.length > 0 ? (
                      <div>
                        <span className="text-muted-foreground">Numbers: </span>
                        <span className="font-mono">
                          {lockedFacts.numbers.join(", ")}
                        </span>
                      </div>
                    ) : null}
                    {lockedFacts.dates.length > 0 ? (
                      <div>
                        <span className="text-muted-foreground">Dates: </span>
                        <span className="font-mono">
                          {lockedFacts.dates.join(", ")}
                        </span>
                      </div>
                    ) : null}
                    {lockedFacts.hedges.length > 0 ? (
                      <div>
                        <span className="text-muted-foreground">Hedges: </span>
                        <span className="font-mono">
                          {lockedFacts.hedges.slice(0, 4).join(", ")}
                        </span>
                      </div>
                    ) : null}
                  </div>
                  <p className="border-t pt-2 text-muted-foreground leading-relaxed">
                    Strict cap: output must stay ≤{" "}
                    <strong>{Math.ceil(lockedFacts.wordCount * 1.25)} words</strong>{" "}
                    (1.25×) and keep every locked fact plus at least one honest hedge intact.
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-base">
                    De-Slop It &amp; Verify Fact-Lock
                  </h3>
                  <p className="mt-0.5 text-muted-foreground text-xs sm:text-sm">
                    Run the instant demo fix to see how scores jump, or copy the Zero-Key Prompt Packet into Claude / ChatGPT / Claude Desktop MCP.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button onClick={handleApplyDemoFix} size="sm">
                    <Play className="size-3.5" />
                    Run Demo Fix
                  </Button>
                  <Button onClick={handleCopyPrompt} size="sm" variant="outline">
                    <Copy className="size-3.5" />
                    Copy Prompt Packet
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">
                    Revised Output (edit directly or paste your AI&apos;s rewrite)
                  </span>
                  {revisedText.trim() ? (
                    <span
                      className={`inline-flex items-center gap-1.5 font-mono font-semibold ${
                        factDiff.passed
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-destructive"
                      }`}
                    >
                      <ShieldCheck className="size-3.5" />
                      Fact-Lock {factDiff.passed ? "PASS" : "FAIL"} (
                      {factDiff.lengthRatio}×)
                    </span>
                  ) : null}
                </div>
                <Textarea
                  className="min-h-36 text-sm leading-relaxed"
                  onChange={(e) => setRevisedText(e.target.value)}
                  placeholder="Click 'Run Demo Fix' above, or paste a rewrite here to run instant Fact-Lock verification..."
                  value={revisedText}
                />
              </div>

              {revisedText.trim() ? (
                <div className="grid gap-3 border-l-2 border-l-emerald-500 bg-emerald-500/10 p-4 text-xs sm:grid-cols-3">
                  <div>
                    <div className="text-muted-foreground">Craft Rubric</div>
                    <div className="mt-0.5 font-bold font-mono text-base tabular-nums">
                      {sourceAudit.rubric.total}/50 → {revisedAudit.rubric.total}/50
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">EQ-Slop Index</div>
                    <div className="mt-0.5 font-bold font-mono text-base tabular-nums">
                      {sourceAudit.eqBenchSlop.overall} →{" "}
                      {revisedAudit.eqBenchSlop.overall}
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Hard Defects</div>
                    <div className="mt-0.5 font-bold font-mono text-base tabular-nums">
                      {sourceAudit.hardDefects.length} →{" "}
                      {revisedAudit.hardDefects.length}
                    </div>
                  </div>
                </div>
              ) : null}

              {appliedDemoFix ? (
                <p className="text-muted-foreground text-xs">
                  Want 1-click or Best-of-N rewrites inside the app? Add an OpenAI, Anthropic, or Gemini key anytime in <strong>Settings</strong>—or install <code>packages/mcp/release/slopdeath.mcpb</code> in Claude Desktop.
                </p>
              ) : null}
            </div>
          ) : null}

          {step === 5 ? (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-base">
                  Teach Your Voice &amp; Enter the Full Workbench
                </h3>
                <p className="mt-0.5 text-muted-foreground text-xs sm:text-sm">
                  Whenever you tweak a draft in your own words, clicking <strong>Learn Voice From This Edit</strong> records your vocabulary, rhythm, and punctuation habits automatically.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/25 p-4">
                <Button
                  onClick={() => {
                    if (!revisedText.trim() && activeScenario) {
                      setRevisedText(activeScenario.cleanDemoFix);
                    }
                    const rule = captureEditDelta();
                    toast.success(`Voice DNA updated: ${rule}`);
                  }}
                  size="sm"
                  variant="secondary"
                >
                  <Wand2 className="size-3.5" />
                  Learn Voice From This Edit
                </Button>
                <span className="font-mono text-muted-foreground text-xs">
                  Edit deltas captured: <strong>{voice.editHistory.length}</strong>
                </span>
              </div>

              <div className="grid gap-3 text-xs sm:grid-cols-2">
                <div className="rounded-lg border p-3.5">
                  <div className="flex items-center gap-1.5 font-semibold text-sm">
                    <CheckCircle2 className="size-4 text-primary" />
                    Workbench
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    Daily split editor, Layer 0 raw notes, live Fact-Lock diff, Prompt Packets &amp; Best-of-N runs.
                  </p>
                </div>
                <div className="rounded-lg border p-3.5">
                  <div className="flex items-center gap-1.5 font-semibold text-sm">
                    <CheckCircle2 className="size-4 text-primary" />
                    Voice Forge
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    Full 8-pair Taste Test, 10 sliders, 4 micro-prompts, Conflict Resolver &amp; <code>voice-dna.md</code> export.
                  </p>
                </div>
                <div className="rounded-lg border p-3.5">
                  <div className="flex items-center gap-1.5 font-semibold text-sm">
                    <CheckCircle2 className="size-4 text-primary" />
                    Audit &amp; Gate
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    Visual sentence burstiness wave, stylometric table, evidence ledger, and JSON reports.
                  </p>
                </div>
                <div className="rounded-lg border p-3.5">
                  <div className="flex items-center gap-1.5 font-semibold text-sm">
                    <CheckCircle2 className="size-4 text-primary" />
                    Playbooks &amp; MCP
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    All 6 genre playbooks, cross-doc SlopTracker, CLI, and Claude Desktop <code>.mcpb</code> setup.
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Sticky Footer */}
        <div className="flex shrink-0 items-center justify-between border-t bg-card/95 px-6 py-3.5">
          <Button
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            size="sm"
            variant="outline"
          >
            <ArrowLeft className="size-3.5" />
            Back
          </Button>

          <div className="flex items-center gap-2">
            <Button onClick={handleFinish} size="sm" variant="ghost">
              Skip to Workbench
            </Button>
            {step < TOTAL_STEPS ? (
              <Button onClick={() => setStep((s) => s + 1)} size="sm">
                Next
                <ArrowRight className="size-3.5" />
              </Button>
            ) : (
              <Button onClick={handleFinish} size="sm">
                <Check className="size-3.5" />
                Open Workbench
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
