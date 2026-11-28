"use client";

import { useAppNavigate } from "@workspace/core/components/layout/navigation-context";
import { useSlopdeathStore } from "@workspace/core/stores/slopdeath-store";
import {
  auditText,
  type BestOfNResult,
  buildPromptPacket,
  checkWatermarkHygiene,
  detectGenreHeuristic,
  extractFactLockBundle,
  GENRE_LIST,
  GENRE_PLAYBOOKS,
  type GenreId,
  type RewriteMode,
  runHybridRewrite,
  verifyFactLock,
} from "@workspace/engine";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { Textarea } from "@workspace/ui/components/textarea";
import {
  ArrowRight,
  Check,
  Copy,
  Fingerprint,
  Layers,
  Lock,
  Play,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    ("__TAURI_INTERNALS__" in window || "__TAURI__" in window)
  );
}

const SIMPLE_GENRE_LABELS: Record<GenreId, string> = {
  articles: "Article / Blog",
  scripts: "YouTube / Script",
  replies: "Email / Slack",
  comments: "Comment / Post",
  copy: "Landing Copy",
  fiction: "Story / Fiction",
};

export function HomePage() {
  const navigate = useAppNavigate();
  const {
    voice,
    genre,
    mode,
    tier,
    advancedMode,
    sourceOrigin,
    draftText,
    revisedText,
    epistemic,
    tracker,
    llmConfig,
    setGenre,
    setMode,
    setAdvancedMode,
    setSourceOrigin,
    setDraftText,
    setRevisedText,
    loadGenreSample,
    setEpistemic,
    captureEditDelta,
    trackDocument,
  } = useSlopdeathStore();

  const [isRunningLlm, setIsRunningLlm] = useState(false);
  const [bestOfNCount, setBestOfNCount] = useState<1 | 3>(1);
  const [llmResult, setLlmResult] = useState<BestOfNResult | null>(null);
  const [showPromptDrawer, setShowPromptDrawer] = useState(false);

  const hasLlmConfigured =
    Boolean(llmConfig.apiKey.trim()) ||
    llmConfig.provider === "openai-compatible";

  const isNotesMode = mode === "recreate";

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
        mode,
        genre,
        tier,
        voice,
        epistemic,
        tracker,
        sourceOrigin,
      }),
    [draftText, mode, genre, tier, voice, epistemic, tracker, sourceOrigin]
  );

  const combinedPrompt = useMemo(
    () => `${promptPacket.systemPrompt}\n\n---\n\n${promptPacket.userPrompt}`,
    [promptPacket]
  );

  const watermarkAlerts = useMemo(
    () =>
      checkWatermarkHygiene({ ...llmConfig, sourceDraftOrigin: sourceOrigin }),
    [llmConfig, sourceOrigin]
  );

  const handleCopy = async (content: string, label: string) => {
    try {
      await navigator.clipboard.writeText(content);
      toast.success(`${label} copied.`);
    } catch {
      toast.error("Clipboard copy blocked by browser.");
    }
  };

  const handleLearnFromEdit = () => {
    if (!(draftText.trim() && revisedText.trim())) {
      toast.error("Need both an input and edited output to learn your style.");
      return;
    }
    const rule = captureEditDelta();
    toast.success(`Saved to your voice: ${rule}`);
  };

  const handleLogTracker = () => {
    const docId = `${genre}-${new Date().toISOString().slice(0, 16)}`;
    const newAlerts = trackDocument(docId, revisedText || draftText);
    if (newAlerts > 0) {
      toast.warning(
        `Logged in SlopTracker — ${newAlerts} recurring phrase alert(s).`
      );
    } else {
      toast.success(`Logged "${docId}" in SlopTracker.`);
    }
  };

  const handlePrimaryAction = async () => {
    if (!hasLlmConfigured) {
      await handleCopy(
        combinedPrompt,
        "Ready-to-paste prompt for Claude / ChatGPT"
      );
      return;
    }

    setIsRunningLlm(true);
    try {
      const effectiveConfig = {
        ...llmConfig,
        sourceDraftOrigin: sourceOrigin,
        proxyEndpoint: isTauriRuntime() ? undefined : "/api/llm",
      };
      const result = await runHybridRewrite({
        text: draftText,
        mode,
        genre,
        config: effectiveConfig,
        voice,
        epistemic,
        tracker,
        bestOfN: advancedMode ? bestOfNCount : 1,
      });
      setLlmResult(result);
      if (result.winner?.text) {
        setRevisedText(result.winner.text);
        toast.success(
          result.winner.factDiff.passed
            ? "Done — cleaned and all facts verified."
            : "Done — double-check the facts below."
        );
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not run rewrite."
      );
    } finally {
      setIsRunningLlm(false);
    }
  };

  // Plain-English output status for Simple mode
  const outputIssueCount =
    revisedAudit.hardDefects.length + revisedAudit.warnings.length;
  const outputIsEmpty = !revisedText.trim();

  let statusColor = "bg-muted-foreground/40";
  let statusTextColor = "text-muted-foreground";
  let statusMessage = "Output will appear here";

  if (!outputIsEmpty) {
    if (!factDiff.passed) {
      statusColor = "bg-destructive";
      statusTextColor = "text-destructive";
      statusMessage = `Check facts — ${factDiff.violations.length} detail${factDiff.violations.length === 1 ? "" : "s"} changed`;
    } else if (outputIssueCount > 0) {
      statusColor = "bg-amber-500";
      statusTextColor = "text-amber-700 dark:text-amber-400";
      statusMessage = `${outputIssueCount} AI tell${outputIssueCount === 1 ? "" : "s"} still left · Facts intact`;
    } else {
      statusColor = "bg-emerald-500";
      statusTextColor = "text-emerald-700 dark:text-emerald-400";
      statusMessage = "Reads naturally · All facts intact";
    }
  }

  return (
    <div className="h-[calc(100vh-3.5rem)] w-full min-w-0 overflow-y-auto overflow-x-hidden">
      <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-5 p-4 pb-24 md:p-8 md:pb-12">
        {/* Clean Single-Row Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Simple 2-way workflow switcher */}
            <div className="flex rounded-lg border bg-muted/40 p-0.5">
              <button
                className={`rounded-md px-3 py-1.5 font-medium text-xs transition-colors ${
                  !isNotesMode
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                onClick={() => setMode("refactor")}
                type="button"
              >
                Clean a draft
              </button>
              <button
                className={`rounded-md px-3 py-1.5 font-medium text-xs transition-colors ${
                  isNotesMode
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                onClick={() => setMode("recreate")}
                type="button"
              >
                Write from notes
              </button>
            </div>

            {/* Clean format dropdown */}
            <select
              aria-label="Format"
              className="h-8 rounded-md border bg-background px-2.5 text-xs"
              onChange={(e) => setGenre(e.target.value as GenreId)}
              value={genre}
            >
              {GENRE_LIST.map((g) => (
                <option key={g.id} value={g.id}>
                  {SIMPLE_GENRE_LABELS[g.id]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              className="inline-flex items-center gap-1.5 text-muted-foreground text-xs transition-colors hover:text-foreground"
              onClick={() => navigate("/dashboard/overview")}
              type="button"
            >
              <Fingerprint className="size-3.5 text-primary" />
              <span>{voice.name}</span>
            </button>

            <span className="text-border">|</span>

            <button
              className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                advancedMode
                  ? "border-primary/50 bg-primary/10 font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
              }`}
              onClick={() => setAdvancedMode(!advancedMode)}
              type="button"
            >
              {advancedMode ? "Advanced: On" : "Advanced"}
            </button>
          </div>
        </div>

        {/* Optional Advanced Power Bar (hidden by default) */}
        {advancedMode ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/20 px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-md border bg-background p-0.5">
                {(["refactor", "recreate", "audit"] as RewriteMode[]).map(
                  (m) => (
                    <button
                      className={`rounded px-2 py-0.5 font-medium text-xs capitalize transition-colors ${
                        mode === m
                          ? "bg-muted text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                      key={m}
                      onClick={() => setMode(m)}
                      type="button"
                    >
                      {m}
                    </button>
                  )
                )}
              </div>

              <Button
                onClick={() => {
                  const detected = detectGenreHeuristic(draftText);
                  setGenre(detected);
                  toast.info(
                    `Detected format: ${SIMPLE_GENRE_LABELS[detected]}`
                  );
                }}
                size="sm"
                variant="ghost"
              >
                Auto-detect format
              </Button>

              <select
                aria-label="Draft source origin"
                className="h-7 rounded-md border bg-background px-2 text-xs"
                onChange={(e) =>
                  setSourceOrigin(e.target.value as typeof sourceOrigin)
                }
                value={sourceOrigin}
              >
                <option value="unknown">Origin: Unknown</option>
                <option value="human">Origin: Human</option>
                <option value="claude">Origin: Claude</option>
                <option value="gemini">Origin: Gemini</option>
                <option value="openai">Origin: OpenAI</option>
                <option value="local">Origin: Local Model</option>
              </select>

              {hasLlmConfigured ? (
                <div className="flex rounded-md border bg-background p-0.5">
                  <button
                    className={`rounded px-2 py-0.5 text-xs ${
                      bestOfNCount === 1
                        ? "bg-muted font-medium text-foreground"
                        : "text-muted-foreground"
                    }`}
                    onClick={() => setBestOfNCount(1)}
                    type="button"
                  >
                    1×
                  </button>
                  <button
                    className={`rounded px-2 py-0.5 text-xs ${
                      bestOfNCount === 3
                        ? "bg-muted font-medium text-foreground"
                        : "text-muted-foreground"
                    }`}
                    onClick={() => setBestOfNCount(3)}
                    type="button"
                  >
                    Best-of-3
                  </button>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums">
              <span>
                <span className="text-muted-foreground">Rubric </span>
                <strong
                  className={
                    revisedAudit.rubric.passing
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-destructive"
                  }
                >
                  {revisedAudit.rubric.total}/50
                </strong>
              </span>
              <span>
                <span className="text-muted-foreground">Slop </span>
                <strong>{revisedAudit.eqBenchSlop.overall}/100</strong>
              </span>
              <span>
                <span className="text-muted-foreground">CV </span>
                <strong>{revisedAudit.stylometrics.burstinessCv}</strong>
              </span>
              <button
                className="text-primary underline-offset-4 hover:underline"
                onClick={() => setShowPromptDrawer((v) => !v)}
                type="button"
              >
                {showPromptDrawer ? "Hide prompt" : "View prompt"}
              </button>
            </div>
          </div>
        ) : null}

        {advancedMode && watermarkAlerts.length > 0 ? (
          <div className="space-y-1.5">
            {watermarkAlerts.map((w) => (
              <div
                className={`flex items-center gap-2 border-l-2 px-3 py-2 text-xs ${
                  w.severity === "critical"
                    ? "border-l-destructive bg-destructive/10 text-destructive"
                    : "border-l-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                }`}
                key={w.code}
              >
                <ShieldAlert className="size-4 shrink-0" />
                <span>{w.message}</span>
              </div>
            ))}
          </div>
        ) : null}

        {/* Main Clean 2-Column Studio */}
        <div className="grid min-w-0 gap-6 lg:grid-cols-2">
          {/* LEFT: INPUT */}
          <div className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold text-sm">
                {isNotesMode ? "Your Notes & Facts" : "Paste Your Draft"}
              </h2>
              <div className="flex items-center gap-3 text-xs">
                {!isNotesMode ? (
                  <>
                    <button
                      className="text-muted-foreground transition-colors hover:text-foreground"
                      onClick={() => {
                        loadGenreSample(genre);
                        toast.info("Loaded sample draft.");
                      }}
                      type="button"
                    >
                      Try example
                    </button>
                    <button
                      className="text-muted-foreground transition-colors hover:text-foreground"
                      onClick={() => {
                        setDraftText("");
                        setRevisedText("");
                      }}
                      type="button"
                    >
                      Clear
                    </button>
                  </>
                ) : null}
              </div>
            </div>

            {isNotesMode ? (
              <div className="flex flex-1 flex-col gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-muted-foreground text-xs">
                    What&apos;s your main point?
                  </Label>
                  <Input
                    onChange={(e) => setEpistemic({ thesis: e.target.value })}
                    placeholder="e.g., Feature flags turn into outages if they don't expire."
                    value={epistemic.thesis}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-muted-foreground text-xs">
                    Facts, numbers, or quotes to keep accurate
                  </Label>
                  <Input
                    onChange={(e) =>
                      setEpistemic({ concreteProof: e.target.value })
                    }
                    placeholder="e.g., Cut flags from 143 to 19; 22-minute outage in April 2026"
                    value={epistemic.concreteProof}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-muted-foreground text-xs">
                    One honest caveat or dead end (optional)
                  </Label>
                  <Input
                    onChange={(e) =>
                      setEpistemic({ deadEndOrCaveat: e.target.value })
                    }
                    placeholder="e.g., Manual cleanup sprints failed—nobody showed up."
                    value={epistemic.deadEndOrCaveat}
                  />
                </div>
                <div className="flex flex-1 flex-col space-y-1.5">
                  <Label className="text-muted-foreground text-xs">
                    Rough notes, bullets, or source excerpts
                  </Label>
                  <Textarea
                    className="min-h-[160px] flex-1 resize-none border-border/70 bg-background text-sm leading-relaxed"
                    onChange={(e) => setEpistemic({ rawNotes: e.target.value })}
                    placeholder="Dump your messy thoughts or source notes here..."
                    value={epistemic.rawNotes}
                  />
                </div>
              </div>
            ) : (
              <Textarea
                className="min-h-[340px] flex-1 resize-none border-border/70 bg-background text-sm leading-relaxed"
                onChange={(e) => setDraftText(e.target.value)}
                placeholder="Paste a stiff AI draft or rough paragraph here..."
                value={draftText}
              />
            )}

            {/* Primary Action Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
              <div className="flex items-center gap-2">
                <Button
                  disabled={isRunningLlm}
                  onClick={handlePrimaryAction}
                  size="sm"
                >
                  {hasLlmConfigured ? (
                    <>
                      <Play className="size-3.5" />
                      {isRunningLlm
                        ? "Working..."
                        : isNotesMode
                          ? "Write Clean Draft"
                          : "Kill Slop"}
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" />
                      Copy Prompt for AI
                    </>
                  )}
                </Button>

                {!hasLlmConfigured ? (
                  <button
                    className="whitespace-nowrap text-muted-foreground text-xs underline-offset-4 hover:text-foreground hover:underline"
                    onClick={() => navigate("/settings")}
                    type="button"
                  >
                    or add API key
                  </button>
                ) : (
                  <button
                    className="whitespace-nowrap text-muted-foreground text-xs transition-colors hover:text-foreground"
                    onClick={() => handleCopy(combinedPrompt, "Prompt packet")}
                    type="button"
                  >
                    Copy prompt
                  </button>
                )}
              </div>

              <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
                {isNotesMode
                  ? `${[epistemic.thesis, epistemic.concreteProof, epistemic.deadEndOrCaveat, epistemic.rawNotes].join(" ").trim().split(/\s+/).filter(Boolean).length} words`
                  : `${sourceAudit.stylometrics.wordCount} words`}
              </span>
            </div>
          </div>

          {/* RIGHT: CLEAN OUTPUT */}
          <div className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold text-sm">Clean Output</h2>
              <div className="flex items-center gap-3 text-xs">
                <button
                  className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
                  onClick={handleLearnFromEdit}
                  title="Teach your Voice profile from any manual edits you make here"
                  type="button"
                >
                  <Sparkles className="size-3.5" />
                  Save edits to voice
                </button>
                <button
                  className="inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-primary"
                  onClick={() => handleCopy(revisedText, "Clean output")}
                  type="button"
                >
                  <Copy className="size-3.5" />
                  Copy
                </button>
              </div>
            </div>

            <Textarea
              className="min-h-[340px] flex-1 resize-none border-border/70 bg-background text-sm leading-relaxed"
              onChange={(e) => setRevisedText(e.target.value)}
              placeholder={
                hasLlmConfigured
                  ? 'Click "Kill Slop" on the left—or edit the result directly here.'
                  : "Copy the prompt on the left into Claude or ChatGPT, then paste the response back here to verify facts and tone."
              }
              value={revisedText}
            />

            {/* Calm, Single-Line Human Verdict + Click-In Report Link */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs">
              <div className="flex items-center gap-2">
                <span className={`size-2 shrink-0 rounded-xs ${statusColor}`} />
                <span className={`font-medium ${statusTextColor}`}>
                  {statusMessage}
                </span>
              </div>

              <div className="flex items-center gap-3">
                {advancedMode ? (
                  <button
                    className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                    onClick={handleLogTracker}
                    type="button"
                  >
                    <Layers className="size-3.5" />
                    Log tracker
                  </button>
                ) : null}
                <button
                  className="inline-flex items-center gap-1 font-medium text-muted-foreground transition-colors hover:text-foreground"
                  onClick={() => navigate("/dashboard/analytics")}
                  type="button"
                >
                  See full report
                  <ArrowRight className="size-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ADVANCED-ONLY RECEIPTS (Hidden completely in Simple Mode) */}
        {advancedMode ? (
          <div className="grid min-w-0 gap-4 lg:grid-cols-2">
            {/* Locked Facts + Flagged Tells */}
            <div className="space-y-4 rounded-xl border bg-card p-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <Lock className="size-3.5 text-primary" />
                    Locked Facts
                  </span>
                  <span className="font-mono text-muted-foreground">
                    Cap ≤ {Math.ceil(lockedFacts.wordCount * 1.25)}w (1.25×)
                  </span>
                </div>
                <div className="space-y-1 font-mono text-[11px] text-muted-foreground">
                  {lockedFacts.numbers.length > 0 ? (
                    <div>
                      <span className="text-foreground">Numbers:</span>{" "}
                      {lockedFacts.numbers.join(", ")}
                    </div>
                  ) : null}
                  {lockedFacts.dates.length > 0 ? (
                    <div>
                      <span className="text-foreground">Dates:</span>{" "}
                      {lockedFacts.dates.join(", ")}
                    </div>
                  ) : null}
                  {lockedFacts.hedges.length > 0 ? (
                    <div>
                      <span className="text-foreground">Hedges:</span>{" "}
                      {lockedFacts.hedges.join(", ")}
                    </div>
                  ) : null}
                  {lockedFacts.numbers.length === 0 &&
                  lockedFacts.dates.length === 0 &&
                  lockedFacts.hedges.length === 0 ? (
                    <div>No hard numbers, dates, or quotes detected.</div>
                  ) : null}
                </div>
              </div>

              <div className="space-y-2 border-t pt-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">
                    Flagged Tells in Source ({sourceAudit.hardDefects.length}{" "}
                    hard · {sourceAudit.warnings.length} warnings)
                  </span>
                  <span className="font-mono text-muted-foreground">
                    Slop {sourceAudit.eqBenchSlop.overall}/100
                  </span>
                </div>
                <div className="max-h-44 divide-y divide-border/50 overflow-y-auto rounded-lg border text-xs">
                  {sourceAudit.hardDefects.map((d, i) => (
                    <div
                      className="border-l-2 border-l-destructive bg-destructive/5 px-3 py-1.5 text-destructive"
                      key={`hd-${d.ruleId}-${i}`}
                    >
                      <span className="mr-2 font-mono font-semibold text-[11px]">
                        HARD L{d.line}
                      </span>
                      {d.label}: <code>{d.matchedText}</code>
                    </div>
                  ))}
                  {sourceAudit.warnings.slice(0, 12).map((w, i) => (
                    <div
                      className="border-l-2 border-l-border px-3 py-1.5"
                      key={`w-${w.ruleId}-${i}`}
                    >
                      <span className="mr-2 font-mono text-[11px] text-muted-foreground">
                        {w.tier}
                      </span>
                      <span>{w.label}:</span>{" "}
                      <code className="text-muted-foreground">
                        {w.matchedText}
                      </code>
                    </div>
                  ))}
                  {sourceAudit.hardDefects.length === 0 &&
                  sourceAudit.warnings.length === 0 ? (
                    <div className="flex items-center gap-1.5 px-3 py-2 text-emerald-700 dark:text-emerald-400">
                      <Check className="size-3.5" />
                      Zero slop tells detected in source.
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Advanced Prompt Packet / Best-of-N Inspector */}
            <div className="space-y-3 rounded-xl border bg-card p-5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">
                  {showPromptDrawer
                    ? "Compiled Prompt Packet"
                    : `${GENRE_PLAYBOOKS[genre].shortName} Quick Rules`}
                </span>
                <button
                  className="text-primary underline-offset-4 hover:underline"
                  onClick={() => handleCopy(combinedPrompt, "Prompt packet")}
                  type="button"
                >
                  Copy prompt
                </button>
              </div>

              {showPromptDrawer ? (
                <Textarea
                  className="min-h-[220px] font-mono text-xs leading-relaxed"
                  readOnly={true}
                  value={combinedPrompt}
                />
              ) : (
                <ul className="space-y-2 text-muted-foreground text-xs">
                  {GENRE_PLAYBOOKS[genre].hardRules.map((rule) => (
                    <li className="flex items-start gap-2" key={rule}>
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-xs bg-primary" />
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              )}

              {llmResult && llmResult.candidates.length > 1 ? (
                <div className="space-y-1.5 border-t pt-3">
                  <div className="font-semibold text-xs">
                    Best-of-{llmResult.candidates.length} Candidates
                  </div>
                  {llmResult.candidates.map((c) => (
                    <button
                      className={`flex w-full items-center justify-between rounded-md border px-3 py-1.5 text-left font-mono text-[11px] ${
                        llmResult.winner?.index === c.index
                          ? "border-primary bg-primary/10"
                          : "bg-muted/30"
                      }`}
                      key={c.index}
                      onClick={() => setRevisedText(c.text)}
                      type="button"
                    >
                      <span>
                        Candidate #{c.index + 1} · Rubric {c.audit.rubric.total}
                        /50 · Slop {c.audit.eqBenchSlop.overall}
                      </span>
                      <span>{c.factDiff.passed ? "PASS" : "FAIL"}</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
