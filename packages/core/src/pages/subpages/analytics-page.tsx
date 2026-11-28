"use client";

import { useAppNavigate } from "@workspace/core/components/layout/navigation-context";
import { useSlopdeathStore } from "@workspace/core/stores/slopdeath-store";
import {
  auditText,
  extractFactLockBundle,
  verifyFactLock,
} from "@workspace/engine";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { ArrowLeft, Download } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

export function AnalyticsPage() {
  const navigate = useAppNavigate();
  const { draftText, revisedText, genre, voice } = useSlopdeathStore();
  const [inspectTarget, setInspectTarget] = useState<"source" | "revised">(
    revisedText.trim() ? "revised" : "source"
  );

  const activeText = inspectTarget === "source" ? draftText : revisedText;
  const report = useMemo(
    () => auditText(activeText, { genre, voice }),
    [activeText, genre, voice]
  );
  const factBundle = useMemo(
    () => extractFactLockBundle(activeText),
    [activeText]
  );
  const diff = useMemo(
    () => verifyFactLock(draftText, revisedText),
    [draftText, revisedText]
  );

  const maxSentenceLen = Math.max(1, ...report.stylometrics.sentenceLengths);

  const handleExportJson = () => {
    const payload = JSON.stringify(
      { report, factBundle, factDiff: diff },
      null,
      2
    );
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `slopdeath-audit-${inspectTarget}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported audit JSON report.");
  };

  const slopColor =
    report.eqBenchSlop.overall <= 25
      ? "text-emerald-600 dark:text-emerald-400"
      : report.eqBenchSlop.overall <= 45
        ? "text-amber-600 dark:text-amber-400"
        : "text-destructive dark:text-red-400";

  const rubricColor = report.rubric.passing
    ? "text-emerald-600 dark:text-emerald-400"
    : "text-destructive dark:text-red-400";

  return (
    <div className="h-[calc(100vh-3.5rem)] w-full min-w-0 overflow-y-auto overflow-x-hidden">
      <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-6 p-4 pb-24 md:p-6 md:pb-10">
        {/* Clean Editorial Header + Top KPI Strip (Zero Pills) */}
        <div className="space-y-4 border-b pb-5">
          <button
            className="inline-flex items-center gap-1.5 text-muted-foreground text-xs transition-colors hover:text-foreground"
            onClick={() => navigate("/home")}
            type="button"
          >
            <ArrowLeft className="size-3.5" />
            Back to Write
          </button>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <h1 className="font-bold text-xl tracking-tight">
                  Draft Report
                </h1>
                <span className="text-muted-foreground text-xs">·</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-xs">
                  <span
                    className={`size-2 rounded-xs ${
                      report.passed ? "bg-emerald-500" : "bg-destructive"
                    }`}
                  />
                  <span
                    className={
                      report.passed
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-destructive dark:text-red-400"
                    }
                  >
                    {report.passed
                      ? "Gate Passed (Exit 0)"
                      : `Action: ${report.recommendedAction.toUpperCase()} (Exit ${report.exitCode})`}
                  </span>
                </span>
              </div>
              <p className="text-muted-foreground text-sm">{report.summary}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-md border bg-muted/40 p-0.5">
                <button
                  className={`rounded px-3 py-1 font-medium text-xs ${
                    inspectTarget === "source"
                      ? "bg-background shadow-xs"
                      : "text-muted-foreground"
                  }`}
                  onClick={() => setInspectTarget("source")}
                  type="button"
                >
                  Source Draft
                </button>
                <button
                  className={`rounded px-3 py-1 font-medium text-xs ${
                    inspectTarget === "revised"
                      ? "bg-background shadow-xs"
                      : "text-muted-foreground"
                  }`}
                  onClick={() => setInspectTarget("revised")}
                  type="button"
                >
                  Revised Draft
                </button>
              </div>
              <Button onClick={handleExportJson} size="sm" variant="outline">
                <Download className="size-3.5" />
                Export JSON
              </Button>
            </div>
          </div>

          {/* 4-Column Precision Summary Strip */}
          <div className="grid grid-cols-2 divide-y rounded-lg border bg-card sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="p-4">
              <div className="text-muted-foreground text-xs">Stop-Slop Rubric</div>
              <div className={`mt-1 font-bold font-mono text-2xl tabular-nums ${rubricColor}`}>
                {report.rubric.total}
                <span className="font-normal text-muted-foreground text-sm">/50</span>
              </div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                Pass threshold ≥ 35
              </div>
            </div>
            <div className="p-4">
              <div className="text-muted-foreground text-xs">EQ-Bench Slop Index</div>
              <div className={`mt-1 font-bold font-mono text-2xl tabular-nums ${slopColor}`}>
                {report.eqBenchSlop.overall}
                <span className="font-normal text-muted-foreground text-sm">/100</span>
              </div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                Lower is cleaner
              </div>
            </div>
            <div className="p-4">
              <div className="text-muted-foreground text-xs">Burstiness CV</div>
              <div className="mt-1 font-bold font-mono text-2xl tabular-nums">
                {report.stylometrics.burstinessCv}
              </div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                Human band 0.40–0.70
              </div>
            </div>
            <div className="p-4">
              <div className="text-muted-foreground text-xs">Flags &amp; Defects</div>
              <div className="mt-1 font-bold font-mono text-2xl tabular-nums">
                {report.hardDefects.length}
                <span className="ml-1.5 font-normal text-muted-foreground text-xs">
                  hard · {report.warnings.length} tells
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                {report.stylometrics.wordCount} words · {report.stylometrics.sentenceCount} sentences
              </div>
            </div>
          </div>
        </div>

        {/* Row 1: 50-Point Stop-Slop Rubric + Sentence Cadence Wave */}
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-baseline justify-between gap-2">
                <CardTitle className="text-base">
                  50-Point Stop-Slop Rubric
                </CardTitle>
                <span
                  className={`shrink-0 whitespace-nowrap font-mono font-semibold text-sm tabular-nums ${rubricColor}`}
                >
                  {report.rubric.total} / 50
                </span>
              </div>
              <CardDescription>
                Auto-revise triggered below 35/50 (capped at 2 passes to protect human roughness).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5">
              {report.rubric.dimensions.map((dim) => (
                <div className="space-y-1" key={dim.key}>
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-medium">{dim.label}</span>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      <strong className="text-foreground">{dim.score}</strong> / {dim.maxScore}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-xs bg-muted">
                    <div
                      className={`h-full rounded-xs ${
                        dim.score >= 7
                          ? "bg-emerald-500"
                          : dim.score >= 5
                            ? "bg-amber-500"
                            : "bg-destructive"
                      }`}
                      style={{ width: `${(dim.score / dim.maxScore) * 100}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {dim.rationale}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-baseline justify-between gap-2">
                <CardTitle className="text-base">
                  EQ-Bench Decomposition &amp; Sentence Wave
                </CardTitle>
                <span
                  className={`shrink-0 whitespace-nowrap font-mono font-semibold text-sm tabular-nums ${slopColor}`}
                >
                  {report.eqBenchSlop.overall} / 100
                </span>
              </div>
              <CardDescription>
                60% overused words ({report.eqBenchSlop.overusedWordsScore}) · 25% antithesis ({report.eqBenchSlop.antithesisScore}) · 15% trigrams ({report.eqBenchSlop.trigramScore})
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-muted-foreground">
                    Sentence-length distribution (words per sentence)
                  </span>
                  <span className="font-mono text-muted-foreground tabular-nums">
                    CV {report.stylometrics.burstinessCv}
                  </span>
                </div>
                <div className="flex h-32 items-end gap-1.5 rounded-md border bg-muted/20 p-3">
                  {report.stylometrics.sentenceLengths.length === 0 ? (
                    <span className="m-auto text-muted-foreground text-xs">
                      Enter prose to render sentence burstiness.
                    </span>
                  ) : (
                    report.stylometrics.sentenceLengths
                      .slice(0, 36)
                      .map((len, idx) => (
                        <div
                          className="group relative flex flex-1 flex-col items-center justify-end"
                          key={`sent-${idx}-${len}`}
                          style={{ height: "100%" }}
                          title={`Sentence ${idx + 1}: ${len} words`}
                        >
                          <div
                            className="w-full min-w-[6px] rounded-t-xs bg-primary/75 transition-colors group-hover:bg-primary"
                            style={{
                              height: `${Math.max(12, Math.round((len / maxSentenceLen) * 100))}%`,
                            }}
                          />
                        </div>
                      ))
                  )}
                </div>
              </div>

              <div className="border-t pt-3 text-xs">
                <span className="font-medium text-muted-foreground">
                  Flagged AI trigrams:{" "}
                </span>
                {report.eqBenchSlop.flaggedTrigrams.length > 0 ? (
                  <span className="font-mono text-amber-700 dark:text-amber-400">
                    {report.eqBenchSlop.flaggedTrigrams
                      .map((t) => `"${t}"`)
                      .join(", ")}
                  </span>
                ) : (
                  <span className="text-emerald-600 dark:text-emerald-400">
                    None detected
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Row 2: Quantitative Stylometric Table (Zero Pills — Clean Scannable Readout) */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Quantitative Stylometrics vs. 2026 Research Bands
            </CardTitle>
            <CardDescription>
              Reinhart et al. (PNAS 2025), Shan et al. (EMNLP 2026), Graphite 2026, and Snoika baselines.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-y bg-muted/30 text-[11px] text-muted-foreground uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Metric</th>
                    <th className="px-4 py-2.5 font-medium">Measured</th>
                    <th className="px-4 py-2.5 font-medium">AI Baseline</th>
                    <th className="px-4 py-2.5 font-medium">Human Target</th>
                    <th className="px-5 py-2.5 font-medium">Guidance</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {report.stylometrics.readings.map((m) => (
                    <tr className="hover:bg-muted/20" key={m.key}>
                      <td className="whitespace-nowrap px-5 py-3 font-medium">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className={`size-2 shrink-0 rounded-xs ${
                              m.health === "good"
                                ? "bg-emerald-500"
                                : m.health === "warn"
                                  ? "bg-amber-500"
                                  : "bg-destructive"
                            }`}
                          />
                          {m.label}
                        </span>
                      </td>
                      <td
                        className={`whitespace-nowrap px-4 py-3 font-mono font-semibold tabular-nums ${
                          m.health === "good"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : m.health === "warn"
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-destructive dark:text-red-400"
                        }`}
                      >
                        {m.value}{" "}
                        <span className="font-normal text-muted-foreground">
                          {m.unit}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-muted-foreground">
                        {m.aiBaseline}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-foreground/90">
                        {m.humanTarget}
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">
                        {m.note}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Row 3: Forensic Evidence Ledger (Left Severity Accent — Zero Pills) */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Evidence-Only Flagged Spans
            </CardTitle>
            <CardDescription>
              Exact matched text with line numbers and repair guidance—never invents fake &ldquo;AI %&rdquo; guesses.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {report.hardDefects.length === 0 &&
            report.warnings.length === 0 &&
            report.structuralFlags.length === 0 ? (
              <div className="border-t px-5 py-4 text-emerald-600 text-sm dark:text-emerald-400">
                Clean draft — zero hard defects, zero structural warnings, and zero active pattern hits.
              </div>
            ) : (
              <div className="divide-y border-t">
                {report.hardDefects.map((d, idx) => (
                  <div
                    className="grid gap-2 border-l-2 border-l-destructive bg-destructive/5 px-5 py-3 text-xs sm:grid-cols-[110px_1fr]"
                    key={`e-hard-${d.ruleId}-${idx}`}
                  >
                    <div className="font-mono font-semibold text-destructive">
                      HARD · L{d.line}
                    </div>
                    <div className="space-y-0.5">
                      <div>
                        <span className="font-semibold">{d.label}:</span>{" "}
                        <code className="rounded bg-background/80 px-1.5 py-0.5 text-destructive">
                          {d.matchedText}
                        </code>
                      </div>
                      <p className="text-muted-foreground">{d.suggestion}</p>
                    </div>
                  </div>
                ))}

                {report.structuralFlags.map((flag) => (
                  <div
                    className="grid gap-2 border-l-2 border-l-amber-500 bg-amber-500/5 px-5 py-3 text-xs sm:grid-cols-[110px_1fr]"
                    key={flag}
                  >
                    <div className="font-mono font-semibold text-amber-700 dark:text-amber-400">
                      STRUCTURE
                    </div>
                    <div>{flag}</div>
                  </div>
                ))}

                {report.warnings.map((w, idx) => (
                  <div
                    className="grid gap-2 border-l-2 border-l-border px-5 py-3 text-xs hover:bg-muted/20 sm:grid-cols-[110px_1fr]"
                    key={`e-warn-${w.ruleId}-${idx}`}
                  >
                    <div className="font-mono text-muted-foreground">
                      T{w.tier} · L{w.line}
                    </div>
                    <div className="space-y-0.5">
                      <div>
                        <span className="font-medium">{w.label}:</span>{" "}
                        <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">
                          {w.matchedText}
                        </code>
                      </div>
                      <p className="text-muted-foreground">{w.suggestion}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
