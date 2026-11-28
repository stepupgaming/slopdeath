"use client";

import { useSlopdeathStore } from "@workspace/core/stores/slopdeath-store";
import {
  GENRE_LIST,
  type GenreId,
  renderVoiceDnaMarkdown,
  TASTE_TEST_PAIRS,
  VOICE_ARCHETYPES,
  VOICE_MICRO_PROMPTS,
  type VoiceTraitSliders,
} from "@workspace/engine";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs";
import { Textarea } from "@workspace/ui/components/textarea";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

const SLIDER_META: Array<{
  high: string;
  key: Exclude<keyof VoiceTraitSliders, "evidenceFirst">;
  label: string;
  low: string;
  max: number;
  min: number;
}> = [
  {
    key: "directness",
    label: "Directness",
    low: "Build up slowly",
    high: "Get to the point",
    min: 1,
    max: 10,
  },
  {
    key: "formality",
    label: "Formality",
    low: "Casual chat",
    high: "Formal",
    min: 1,
    max: 10,
  },
  {
    key: "rhythmPunch",
    label: "Sentence Punch",
    low: "Even & smooth",
    high: "Mix short & long",
    min: 1,
    max: 10,
  },
  {
    key: "skepticism",
    label: "Edge / Opinion",
    low: "Diplomatic",
    high: "Blunt & sharp",
    min: 1,
    max: 10,
  },
  {
    key: "warmth",
    label: "Warmth",
    low: "Dry & matter-of-fact",
    high: "Friendly",
    min: 1,
    max: 10,
  },
  {
    key: "humorDryness",
    label: "Dry Humor",
    low: "Play it straight",
    high: "Dry asides",
    min: 0,
    max: 10,
  },
  {
    key: "contractionUse",
    label: "Contractions",
    low: "do not",
    high: "don't",
    min: 0,
    max: 10,
  },
  {
    key: "emDashTolerance",
    label: "Em Dashes",
    low: "Avoid —",
    high: "Use freely",
    min: 0,
    max: 10,
  },
  {
    key: "bulletTolerance",
    label: "Bullet Lists",
    low: "Paragraphs only",
    high: "Short lists OK",
    min: 0,
    max: 10,
  },
];

export function OverviewPage() {
  const {
    voice,
    advancedMode,
    setAdvancedMode,
    setVoiceName,
    selectArchetype,
    setTastePick,
    resetTastePicks,
    updateSlider,
    saveMicroPrompt,
    addCorpusSample,
    removeCorpusSample,
  } = useSlopdeathStore();

  const [activeTab, setActiveTab] = useState("taste");
  const [questionIdx, setQuestionIdx] = useState(0);
  const [sampleTitle, setSampleTitle] = useState("");
  const [sampleGenre, setSampleGenre] = useState<GenreId>("articles");
  const [sampleBody, setSampleBody] = useState("");

  const markdown = useMemo(() => renderVoiceDnaMarkdown(voice), [voice]);
  const tasteDoneCount = Object.keys(voice.tastePicks).length;
  const currentPair = TASTE_TEST_PAIRS[questionIdx] ?? TASTE_TEST_PAIRS[0]!;
  const currentChoice = voice.tastePicks[currentPair.id];

  const handlePickOption = (choice: "A" | "B") => {
    setTastePick(currentPair.id, choice);
    const label =
      choice === "A" ? currentPair.optionA.label : currentPair.optionB.label;
    toast.success(`Picked: ${label}`);
    if (questionIdx < TASTE_TEST_PAIRS.length - 1) {
      setTimeout(() => {
        setQuestionIdx((i) => Math.min(TASTE_TEST_PAIRS.length - 1, i + 1));
      }, 180);
    }
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      toast.success("voice-dna.md copied.");
    } catch {
      toast.error("Clipboard copy blocked.");
    }
  };

  const handleDownloadMarkdown = () => {
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "voice-dna.md";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded voice-dna.md.");
  };

  const handleAddSample = () => {
    if (sampleBody.trim().split(/\s+/).length < 15) {
      toast.error("Paste at least a couple of sentences (15+ words).");
      return;
    }
    addCorpusSample(sampleTitle, sampleGenre, sampleBody);
    setSampleTitle("");
    setSampleBody("");
    toast.success("Sample added to your voice.");
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] w-full min-w-0 overflow-y-auto overflow-x-hidden">
      <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-6 p-4 pb-24 md:p-8 md:pb-12">
        {/* Clean Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
          <div className="min-w-0 space-y-1">
            <h1 className="font-bold text-xl tracking-tight">Your Voice</h1>
            <p className="text-muted-foreground text-sm">
              Make every draft sound like you wrote it. No past writing needed.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label="Voice profile name"
              className="h-8 w-36 text-xs"
              onChange={(e) => setVoiceName(e.target.value)}
              value={voice.name}
            />
            <Button
              onClick={handleDownloadMarkdown}
              size="sm"
              variant="outline"
            >
              <Download className="size-3.5" />
              Export
            </Button>
            <button
              className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors ${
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

        {/* Simple 3-tab bar (4th raw markdown tab only in Advanced mode) */}
        <Tabs onValueChange={setActiveTab} value={activeTab}>
          <TabsList
            className={`grid w-full ${advancedMode ? "grid-cols-4" : "grid-cols-3"}`}
          >
            <TabsTrigger className="truncate text-xs" value="taste">
              1. Quick Taste Test ({tasteDoneCount}/{TASTE_TEST_PAIRS.length})
            </TabsTrigger>
            <TabsTrigger className="truncate text-xs" value="archetype">
              2. Tone &amp; Style
            </TabsTrigger>
            <TabsTrigger className="truncate text-xs" value="corpus">
              3. Paste Your Writing
            </TabsTrigger>
            {advancedMode ? (
              <TabsTrigger className="truncate text-xs" value="markdown">
                4. voice-dna.md
              </TabsTrigger>
            ) : null}
          </TabsList>

          {/* TAB 1: Focused 1-Question-at-a-Time Taste Test */}
          <TabsContent className="mt-5 space-y-5" value="taste">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {TASTE_TEST_PAIRS.map((pair, idx) => {
                  const answered = Boolean(voice.tastePicks[pair.id]);
                  const isCurrent = idx === questionIdx;
                  return (
                    <button
                      className={`flex h-8 min-w-8 items-center justify-center gap-1 rounded-md border px-2 font-mono text-xs transition-colors ${
                        isCurrent
                          ? "border-primary bg-primary font-semibold text-primary-foreground"
                          : answered
                            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                            : "bg-muted/40 text-muted-foreground hover:bg-muted"
                      }`}
                      key={pair.id}
                      onClick={() => setQuestionIdx(idx)}
                      type="button"
                    >
                      {answered && !isCurrent ? (
                        <Check className="size-3" />
                      ) : null}
                      <span>{idx + 1}</span>
                    </button>
                  );
                })}
              </div>

              <Button
                onClick={() => {
                  resetTastePicks();
                  setQuestionIdx(0);
                  toast.info("Taste picks cleared.");
                }}
                size="sm"
                variant="ghost"
              >
                <RotateCcw className="size-3.5" />
                Reset
              </Button>
            </div>

            <Card className="border-border/80">
              <CardHeader className="pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-muted-foreground uppercase tracking-wider">
                    {questionIdx + 1} of {TASTE_TEST_PAIRS.length}
                  </span>
                  <span
                    className={
                      currentChoice
                        ? "font-medium text-emerald-600 dark:text-emerald-400"
                        : "text-muted-foreground"
                    }
                  >
                    {currentChoice
                      ? `Picked Option ${currentChoice}`
                      : "Click whichever sounds more like you"}
                  </span>
                </div>
                <CardTitle className="pt-1 text-base sm:text-lg">
                  {currentPair.promptContext}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid gap-4 md:grid-cols-2">
                  {(["A", "B"] as const).map((side) => {
                    const opt =
                      side === "A" ? currentPair.optionA : currentPair.optionB;
                    const active = currentChoice === side;
                    return (
                      <button
                        className={`flex flex-col justify-between rounded-xl border p-5 text-left transition-all ${
                          active
                            ? "border-primary bg-primary/10 ring-2 ring-primary/60"
                            : "bg-muted/20 hover:border-foreground/30 hover:bg-muted/40"
                        }`}
                        key={side}
                        onClick={() => handlePickOption(side)}
                        type="button"
                      >
                        <div>
                          <div className="mb-3 flex items-center justify-between gap-2">
                            <span className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
                              Option {side}
                            </span>
                            {active ? (
                              <CheckCircle2 className="size-4 text-primary" />
                            ) : null}
                          </div>
                          <p className="text-foreground text-sm leading-relaxed">
                            &ldquo;{opt.text}&rdquo;
                          </p>
                        </div>
                        {advancedMode ? (
                          <p className="mt-4 border-t pt-3 text-muted-foreground text-xs">
                            {opt.label} — {opt.hypothesis}
                          </p>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between border-t pt-4">
                  <Button
                    disabled={questionIdx === 0}
                    onClick={() => setQuestionIdx((i) => Math.max(0, i - 1))}
                    size="sm"
                    variant="outline"
                  >
                    <ArrowLeft className="size-3.5" />
                    Previous
                  </Button>

                  {questionIdx < TASTE_TEST_PAIRS.length - 1 ? (
                    <Button
                      onClick={() =>
                        setQuestionIdx((i) =>
                          Math.min(TASTE_TEST_PAIRS.length - 1, i + 1)
                        )
                      }
                      size="sm"
                    >
                      Next
                      <ArrowRight className="size-3.5" />
                    </Button>
                  ) : (
                    <Button
                      onClick={() => setActiveTab("archetype")}
                      size="sm"
                    >
                      Tune Style Sliders
                      <ArrowRight className="size-3.5" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: Tone & Style */}
          <TabsContent className="mt-5 space-y-5" value="archetype">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  Pick a Starting Vibe
                </CardTitle>
                <CardDescription>
                  Start close to how you talk, then nudge any slider below.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {VOICE_ARCHETYPES.map((arch) => (
                  <button
                    className={`rounded-lg border p-3 text-left transition-colors ${
                      voice.archetype === arch.name
                        ? "border-primary bg-primary/10"
                        : "border-border hover:bg-muted/50"
                    }`}
                    key={arch.id}
                    onClick={() => {
                      selectArchetype(arch.id);
                      toast.success(`Switched to "${arch.name}".`);
                    }}
                    type="button"
                  >
                    <div className="font-semibold text-sm">{arch.name}</div>
                    <p className="mt-1 text-muted-foreground text-xs leading-snug">
                      {arch.tagline}
                    </p>
                  </button>
                ))}
              </CardContent>
            </Card>

            <div
              className={`grid gap-4 ${advancedMode ? "lg:grid-cols-3" : ""}`}
            >
              <Card className={advancedMode ? "lg:col-span-2" : ""}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Tone Sliders</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-5 sm:grid-cols-2">
                    {SLIDER_META.map((item) => {
                      const val = voice.sliders[item.key];
                      return (
                        <div className="space-y-1.5" key={item.key}>
                          <div className="flex items-center justify-between text-xs">
                            <Label htmlFor={`slider-${item.key}`}>
                              {item.label}
                            </Label>
                            <span className="font-mono text-muted-foreground tabular-nums">
                              {val}/{item.max}
                            </span>
                          </div>
                          <input
                            className="w-full accent-primary"
                            id={`slider-${item.key}`}
                            max={item.max}
                            min={item.min}
                            onChange={(e) =>
                              updateSlider(item.key, Number(e.target.value))
                            }
                            type="range"
                            value={val}
                          />
                          <div className="flex justify-between text-[11px] text-muted-foreground">
                            <span>{item.low}</span>
                            <span>{item.high}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {advancedMode ? (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <ShieldCheck className="size-4 text-primary" />
                      Rule Overrides
                    </CardTitle>
                    <CardDescription>
                      Your voice overrides generic surface bans while Fact-Lock
                      stays locked.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    {voice.conflictOverrides.map((ov) => (
                      <div
                        className={`border-l-2 px-3 py-2 text-xs ${
                          ov.active
                            ? "border-l-emerald-500 bg-emerald-500/10"
                            : "border-l-border bg-muted/25"
                        }`}
                        key={ov.ruleId}
                      >
                        <div className="mb-0.5 flex items-center justify-between gap-2">
                          <code className="truncate font-semibold">
                            {ov.ruleId}
                          </code>
                          <span
                            className={`font-mono text-[11px] ${
                              ov.active
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-muted-foreground"
                            }`}
                          >
                            {ov.active ? "Active" : "Default"}
                          </span>
                        </div>
                        <p className="text-muted-foreground">{ov.reason}</p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ) : null}
            </div>
          </TabsContent>

          {/* TAB 3: Paste Your Writing (or answer quick prompts) */}
          <TabsContent className="mt-5 grid gap-5 lg:grid-cols-2" value="corpus">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  Paste Something You Wrote
                </CardTitle>
                <CardDescription>
                  Drop in an email, Slack post, script, or article you actually
                  wrote. Optional—even one short sample helps.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    onChange={(e) => setSampleTitle(e.target.value)}
                    placeholder="Title (optional)"
                    value={sampleTitle}
                  />
                  <select
                    aria-label="Sample format"
                    className="h-9 rounded-md border bg-background px-2 text-sm"
                    onChange={(e) => setSampleGenre(e.target.value as GenreId)}
                    value={sampleGenre}
                  >
                    {GENRE_LIST.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.shortName}
                      </option>
                    ))}
                  </select>
                </div>
                <Textarea
                  className="min-h-36 text-sm"
                  onChange={(e) => setSampleBody(e.target.value)}
                  placeholder="Paste a real paragraph or message you wrote..."
                  value={sampleBody}
                />
                <Button onClick={handleAddSample} size="sm">
                  <Plus className="size-3.5" />
                  Add Sample
                </Button>

                {voice.corpusSamples.length > 0 ? (
                  <div className="divide-y rounded-md border">
                    {voice.corpusSamples.map((s) => (
                      <div
                        className="flex items-center justify-between px-3 py-2 text-xs"
                        key={s.id}
                      >
                        <div>
                          <span className="font-semibold">{s.title}</span>{" "}
                          <span className="font-mono text-muted-foreground">
                            · {s.text.trim().split(/\s+/).length} words
                          </span>
                        </div>
                        <Button
                          onClick={() => removeCorpusSample(s.id)}
                          size="sm"
                          variant="ghost"
                        >
                          <Trash2 className="size-3.5 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  Or Write 2 Quick Sentences
                </CardTitle>
                <CardDescription>
                  No samples handy? Answer one of these off the cuff—casual
                  writing captures your real cadence best.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {VOICE_MICRO_PROMPTS.slice(0, 2).map((mp) => {
                  const existing =
                    voice.microPromptSamples.find((m) => m.promptId === mp.id)
                      ?.text ?? "";
                  return (
                    <div className="space-y-1.5" key={mp.id}>
                      <Label className="text-xs">{mp.prompt}</Label>
                      <Textarea
                        className="min-h-20 text-sm"
                        onChange={(e) => saveMicroPrompt(mp.id, e.target.value)}
                        placeholder={mp.placeholder}
                        value={existing}
                      />
                    </div>
                  );
                })}

                {advancedMode && voice.editHistory.length > 0 ? (
                  <div className="space-y-2 border-t pt-3">
                    <div className="font-semibold text-xs">
                      Learned From Your Edits ({voice.editHistory.length})
                    </div>
                    <div className="max-h-36 divide-y overflow-y-auto rounded-md border text-xs">
                      {voice.editHistory.map((d) => (
                        <div className="px-3 py-2" key={d.id}>
                          <p className="font-medium">{d.inferredRule}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 4 (Advanced Only): Raw voice-dna.md */}
          {advancedMode ? (
            <TabsContent className="mt-5" value="markdown">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">
                        Compiled voice-dna.md
                      </CardTitle>
                      <CardDescription>
                        Drop into{" "}
                        <code>skills/slopdeath/references/voice-dna.md</code> or{" "}
                        <code>~/.slopdeath/voice-dna.md</code> for CLI &amp;
                        Claude Desktop MCP.
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={handleCopyMarkdown}
                        size="sm"
                        variant="outline"
                      >
                        <Copy className="size-3.5" />
                        Copy
                      </Button>
                      <Button onClick={handleDownloadMarkdown} size="sm">
                        <Download className="size-3.5" />
                        Download
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Textarea
                    className="min-h-[380px] font-mono text-xs leading-relaxed"
                    readOnly={true}
                    value={markdown}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          ) : null}
        </Tabs>
      </div>
    </div>
  );
}
