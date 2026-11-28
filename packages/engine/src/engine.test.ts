import { describe, expect, it } from "bun:test";
import {
  applyTasteTestPicks,
  auditText,
  buildPromptPacket,
  calibrateVoiceFromTexts,
  checkWatermarkHygiene,
  createColdStartVoice,
  createSlopTrackerState,
  DEFAULT_LOCAL_SAMPLER_PRESET,
  detectGenreHeuristic,
  extractFactLockBundle,
  GENRE_LIST,
  learnFromEditDelta,
  renderVoiceDnaMarkdown,
  scoreCandidate,
  trackDocumentInSlopTracker,
  verifyFactLock,
} from "./index";

const SLOPPY_DRAFT = `Sure! Here's a revised version of your blog post.

In this guide, we will explore how modern engineering teams navigate the complexities of feature flags. Feature flags serve as a pivotal, multifaceted mechanism for seamless deployments, empowering developers to ship 10x faster without sacrificing stability. It's not just about toggling code—it's about unlocking transformative agility, highlighting the enduring importance of holistic DevOps practices.

Ultimately, adopting a robust feature-flag strategy stands as a testament to meticulous engineering. [Insert Case Study]

Hope this helps!`;

const CLEAN_DRAFT = `A stale feature flag took down billing for 22 minutes in April 2026 because nobody owned cleanup after launch. We cut our active flag count from 143 to 19 by attaching an expiration date to every pull request that adds one.

That rule felt strict at first. Then two on-call weekends passed without a single stale-config incident, and the skepticism disappeared. Our CI job still lets engineers extend a flag by 14 days if a rollout stalls, which suggests the friction is low enough to keep.`;

describe("@workspace/engine — audit & stylometrics", () => {
  it("flags hard defects, antithesis, Tier 1A words, and low rubric on sloppy drafts", () => {
    const report = auditText(SLOPPY_DRAFT, { genre: "articles" });
    expect(report.exitCode).toBe(1);
    expect(report.passed).toBe(false);
    expect(report.hardDefects.length).toBeGreaterThanOrEqual(3);
    expect(report.eqBenchSlop.overall).toBeGreaterThan(35);
    expect(report.rubric.total).toBeLessThan(35);
    expect(report.recommendedAction).toBe("recreate");
  });

  it("passes clean, concrete human prose with good burstiness and low slop", () => {
    const report = auditText(CLEAN_DRAFT, { genre: "articles" });
    expect(report.exitCode).toBe(0);
    expect(report.hardDefects.length).toBe(0);
    expect(report.rubric.passing).toBe(true);
    expect(report.eqBenchSlop.overall).toBeLessThan(20);
  });

  it("respects Voice DNA em-dash conflict overrides", () => {
    const voice = createColdStartVoice("sharp-essayist");
    const sample =
      "We cut latency in half—from 240ms to 112ms—by removing one redundant query.";
    const report = auditText(sample, { genre: "articles", voice });
    const emDashMatches = report.matches.filter(
      (m) => m.ruleId === "voice-em-dash-cluster"
    );
    expect(emDashMatches.length).toBeGreaterThan(0);
    expect(emDashMatches.every((m) => m.overriddenByVoice)).toBe(true);
  });
});

describe("@workspace/engine — Fact-Lock & 5 sloptrim invariants", () => {
  it("extracts numbers, dates, quotes, merge tokens, citations, and hedges", () => {
    const src = `Hi {{first_name}}, on April 14, 2026 we cut latency from 18s to 1.8s (Smith et al., 2026). Our engineer said "never ship without rollback metrics" and noted it might still spike on cold caches.`;
    const bundle = extractFactLockBundle(src);
    expect(bundle.mergeTokens).toContain("{{first_name}}");
    expect(bundle.dates.length).toBeGreaterThan(0);
    expect(bundle.citations).toContain("(Smith et al., 2026)");
    expect(bundle.quotes).toContain("never ship without rollback metrics");
    expect(bundle.hedges).toContain("might");
  });

  it("fails when numbers, merge tokens, last hedge, or length cap are violated", () => {
    const orig =
      "Hi {{first_name}}, tests suggest latency dropped from 18s to 1.8s on 10M rows in April 2026, though cold caches may still stall.";
    const bad =
      "Hello friend, latency dropped dramatically across every workload in April 2026 and works reliably everywhere with zero cold cache issues whatsoever and massive improvements across every single benchmark we will ever run in the future across our entire fleet of servers.";
    const diff = verifyFactLock(orig, bad);
    expect(diff.passed).toBe(false);
    expect(diff.exitCode).toBe(1);
    const invariants = diff.violations.map((v) => v.invariant);
    expect(invariants).toContain("merge-token-altered");
    expect(invariants).toContain("last-hedge-dropped");
    expect(invariants).toContain("word-count-cap");
  });

  it("passes when facts, quotes, merge tokens, and honest hedges survive", () => {
    const orig =
      "Hi {{first_name}}, in April 2026 our profiler cut query time from 18s to 1.8s on 10M rows, though cold caches may still spike.";
    const good =
      "Hi {{first_name}}, in April 2026 we cut query time from 18s to 1.8s on 10M rows. Cold caches may still spike.";
    const diff = verifyFactLock(orig, good);
    expect(diff.passed).toBe(true);
    expect(diff.exitCode).toBe(0);
  });
});

describe("@workspace/engine — Cold-Start Voice Forge & Edit Learning", () => {
  it("forges a cold-start Voice DNA from taste test picks and micro-prompts", () => {
    let voice = createColdStartVoice("field-engineer", "Steve Draft Voice");
    expect(voice.maturity).toBe("cold-start");

    voice = applyTasteTestPicks(voice, {
      "tt-opening-direction": "A",
      "tt-register-contractions": "A",
      "tt-punctuation-emdash": "A",
      "tt-rhythm-cadence": "A",
    });
    expect(voice.maturity).toBe("forging");
    expect(voice.sliders.emDashTolerance).toBeGreaterThanOrEqual(6);
    expect(
      voice.conflictOverrides.some(
        (o) => o.ruleId === "voice-em-dash-cluster" && o.active
      )
    ).toBe(true);

    voice = calibrateVoiceFromTexts(
      voice,
      [
        {
          promptId: "mp-rant",
          text: "I can't stand landing pages that hide pricing behind a 30-minute demo call. Just show me the tier table. If your tool costs $2,000 a month, say so on line one so neither of us wastes Tuesday afternoon.",
        },
      ],
      []
    );
    expect(voice.quantitativeFingerprint.sampleCount).toBe(1);
    expect(voice.quantitativeFingerprint.totalWords).toBeGreaterThan(25);

    const md = renderVoiceDnaMarkdown(voice);
    expect(md).toContain("# Voice DNA Profile — Steve Draft Voice");
    expect(md).toContain("OVERRIDE `voice-em-dash-cluster`");
  });

  it("learns behavioral deltas when a user edits an AI draft", () => {
    const voice = createColdStartVoice("measured-researcher");
    const aiDraft =
      "We will utilize comprehensive metrics to facilitate improved performance across the entire organization.";
    const humanFinal =
      "We'll use two real numbers to fix the bottleneck. Everything else is noise.";
    const { profile, delta } = learnFromEditDelta(
      voice,
      aiDraft,
      humanFinal,
      "articles"
    );
    expect(delta.deltaWordLength).toBeLessThan(0);
    expect(delta.deltaContractionRate).toBeGreaterThan(0);
    expect(profile.editHistory.length).toBe(1);
  });
});

describe("@workspace/engine — Genres, SlopTracker, Prompts & Watermark Hygiene", () => {
  it("ships all 6 genre playbooks and detects genres heuristically", () => {
    expect(GENRE_LIST.length).toBe(6);
    expect(
      detectGenreHeuristic("In today's video [pause] let's test this mic.")
    ).toBe("scripts");
    expect(
      detectGenreHeuristic("Elara felt a cold sweat as her chest tightened.")
    ).toBe("fiction");
  });

  it("flags repeated attractor names and 3-doc replacement tics in SlopTracker", () => {
    let state = createSlopTrackerState();
    const r1 = trackDocumentInSlopTracker(
      state,
      "doc-1",
      "Elara walked in. Crucially, the double-edged sword stayed hidden."
    );
    state = r1.state;
    const r2 = trackDocumentInSlopTracker(
      state,
      "doc-2",
      "Elara returned. Crucially, the double-edged sword returned too."
    );
    state = r2.state;
    expect(r2.newAlerts.some((a) => a.key === "Elara")).toBe(true);
    const r3 = trackDocumentInSlopTracker(
      state,
      "doc-3",
      "Crucially, this third piece repeats the same replacement tic."
    );
    expect(r3.newAlerts.some((a) => a.key === "crucially")).toBe(true);
  });

  it("warns on Claude-on-Claude watermark round-trips and scores Best-of-N candidates", () => {
    const warnings = checkWatermarkHygiene({
      provider: "anthropic",
      model: "claude-sonnet-4-5",
      apiKey: "test",
      sourceDraftOrigin: "claude",
      tier: 2,
      localSampler: DEFAULT_LOCAL_SAMPLER_PRESET,
    });
    expect(warnings.some((w) => w.code === "claude-on-claude-watermark")).toBe(
      true
    );

    const packet = buildPromptPacket({
      text: SLOPPY_DRAFT,
      mode: "recreate",
      genre: "articles",
      tier: 2,
      sourceOrigin: "claude",
    });
    expect(packet.watermarkWarnings.length).toBeGreaterThan(0);
    expect(packet.passSequence.length).toBe(3);

    const scored = scoreCandidate(CLEAN_DRAFT, CLEAN_DRAFT, "articles");
    expect(scored.disqualifiedReason).toBeUndefined();
  });
});
