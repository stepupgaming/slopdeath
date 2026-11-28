import { extractFactLockBundle } from "@workspace/engine/fact-lock";
import { GENRE_PLAYBOOKS } from "@workspace/engine/genres";
import { auditText } from "@workspace/engine/stylometrics";
import { getBoltzmannAvoidanceList } from "@workspace/engine/tracker";
import type {
  DeploymentTier,
  EpistemicPacket,
  GenreId,
  PromptPacket,
  RewriteMode,
  SlopTrackerState,
  VoiceDnaProfile,
} from "@workspace/engine/types";
import { renderVoiceDnaMarkdown } from "@workspace/engine/voice-forge";

export function buildPromptPacket(options: {
  text: string;
  mode: RewriteMode;
  genre: GenreId;
  tier: DeploymentTier;
  voice?: VoiceDnaProfile;
  epistemic?: Partial<EpistemicPacket>;
  tracker?: SlopTrackerState;
  sourceOrigin?: "human" | "claude" | "gemini" | "openai" | "local" | "unknown";
}): PromptPacket {
  const { text, mode, genre, tier, voice, epistemic, tracker, sourceOrigin } =
    options;
  const playbook = GENRE_PLAYBOOKS[genre];
  const audit = auditText(text, { genre, voice });
  const facts = extractFactLockBundle(text);

  const activeOverrides = (voice?.conflictOverrides ?? [])
    .filter((o) => o.active)
    .map((o) => `${o.ruleId}: ${o.reason}`);

  const watermarkWarnings: string[] = [];
  if (sourceOrigin === "claude") {
    watermarkWarnings.push(
      "Post-Aug 2026 Claude outputs carry SynthID-Text statistical watermarks. Do NOT round-trip Claude prose back through Claude—switch model families or edit semantically by hand."
    );
  }
  if (sourceOrigin === "gemini") {
    watermarkWarnings.push(
      "Gemini outputs carry SynthID-Text statistical watermarks. Rewrite structurally across model families or draft from human notes for high-scrutiny prose."
    );
  }

  const avoidFromTracker = tracker ? getBoltzmannAvoidanceList(tracker) : [];

  const lockedFactsSummary = [
    facts.numbers.length > 0 ? `Numbers: ${facts.numbers.join(", ")}` : null,
    facts.dates.length > 0 ? `Dates: ${facts.dates.join(", ")}` : null,
    facts.citations.length > 0
      ? `Citations: ${facts.citations.join(", ")}`
      : null,
    facts.mergeTokens.length > 0
      ? `Merge Tokens (MUST stay verbatim): ${facts.mergeTokens.join(", ")}`
      : null,
    facts.quotes.length > 0
      ? `Verbatim Quotes (${facts.quotes.length}): ${facts.quotes.map((q) => `"${q}"`).join(" | ")}`
      : null,
  ]
    .filter(Boolean)
    .join("\n");

  const systemPrompt = [
    `You are Slopdeath (Tier ${tier}), a precision editorial engine operating under the 2026 Six-Layer Humanization & Authenticity Architecture.`,
    `Mode: ${mode.toUpperCase()} | Genre: ${playbook.name}`,
    "",
    "ANTI-BACKFIRE HYGIENE:",
    "- Prefer positive craft targets over long negative banlists (avoid Pink Elephant rebound).",
    "- Return ONLY the finished prose with zero conversational preamble or sign-off.",
    "",
    "FIVE HARD FACT-LOCK INVARIANTS (Sloptrim):",
    "1. Never convert a direct measurement into an attributed claim (or vice versa).",
    "2. Never drop the LAST qualifying hedge (trim stacked hedges only).",
    "3. Never invert or soften criticism into approval.",
    "4. Never detach a number from its measured noun.",
    "5. Preserve every number, date, URL, citation, verbatim quote, and merge token ({{...}}) 100% intact. Strict length cap: <= 1.25x original word count (cutting is encouraged).",
    "",
    `GENRE TARGETS (${playbook.shortName}):`,
    `- Cadence: ${playbook.targetCadence}`,
    ...playbook.hardRules.map((r) => `- ${r}`),
    "",
    "POSITIVE CRAFT EXAMPLE FOR THIS GENRE:",
    `Good: ${playbook.sampleGood}`,
    "",
    voice
      ? `ACTIVE VOICE DNA:\n${renderVoiceDnaMarkdown(voice)}`
      : "ACTIVE VOICE DNA: Plainspoken, direct, concrete, human-register prose (~4.90 chars/word, CV 0.45–0.65).",
    activeOverrides.length > 0
      ? `\nVOICE CONFLICT OVERRIDES (HONOR THESE):\n${activeOverrides.map((o) => `- ${o}`).join("\n")}`
      : "",
    avoidFromTracker.length > 0
      ? `\nSLOPTRACKER CROSS-DOC AVOIDANCE (Boltzmann penalty — do not reuse):\n${avoidFromTracker.map((a) => `- ${a}`).join("\n")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  const defectList = [
    ...audit.hardDefects.map(
      (d) => `[HARD] ${d.label}: "${d.matchedText}" -> ${d.suggestion}`
    ),
    ...audit.structuralFlags.map((f) => `[STRUCTURAL] ${f}`),
    ...audit.warnings
      .slice(0, 12)
      .map(
        (w) => `[${w.tier}] ${w.label}: "${w.matchedText}" -> ${w.suggestion}`
      ),
  ].join("\n");

  const epistemicBlock =
    epistemic &&
    (epistemic.thesis ||
      epistemic.concreteProof ||
      epistemic.deadEndOrCaveat ||
      epistemic.rawNotes)
      ? [
          "LAYER 0 — RAW HUMAN NOTES (treat these as unfinished notes I am still thinking through; preserve every concrete detail without inventing anecdotes):",
          epistemic.thesis ? `- Thesis / Stance: ${epistemic.thesis}` : null,
          epistemic.stakes ? `- Stakes: ${epistemic.stakes}` : null,
          epistemic.concreteProof
            ? `- Unfakeable Proof / Numbers: ${epistemic.concreteProof}`
            : null,
          epistemic.deadEndOrCaveat
            ? `- Real Dead End / Caveat: ${epistemic.deadEndOrCaveat}`
            : null,
          epistemic.audience ? `- Audience: ${epistemic.audience}` : null,
          epistemic.rawNotes
            ? `- Raw Voice Memo / Notes:\n${epistemic.rawNotes}`
            : null,
        ]
          .filter(Boolean)
          .join("\n")
      : "";

  const modeInstructions: Record<RewriteMode, string> = {
    audit:
      "Perform an evidence-only audit. Quote exact flagged lines, cite the structural or stylometric defect, and recommend Refactor vs. Recreate. Never invent authorship percentages.",
    refactor:
      "Execute surgical 3-pass Refactor (target ~74% replacement, 18% deletion, 8% insertion): Pass 1 Architecture (cut roadmap/recap bookends, break equal paragraph lengths) -> Pass 2 Discourse (sharpen stance, kill false agency & antithesis frames) -> Pass 3 Surface (plain Germanic verbs, target CV 0.40–0.70, keep Fact-Lock 100%). Cap revisions at 2 passes so human texture survives.",
    recreate:
      "Execute Recreate mode: extract ONLY the verified facts, numbers, quotes, and real human claims below, discard the AI skeleton completely, and write fresh from scratch under the Genre Playbook and Voice DNA.",
    calibrate:
      "Compare the human writing samples against default AI phrasing on the same topics and distill 5–8 executable behavioral Voice DNA hypotheses (never vague adjectives like 'engaging').",
  };

  const userPrompt = [
    modeInstructions[mode],
    "",
    epistemicBlock,
    lockedFactsSummary
      ? `\nLOCKED FACTS TO PRESERVE VERBATIM:\n${lockedFactsSummary}`
      : "",
    defectList
      ? `\nSTRUCTURED DEFECT LIST FROM DETERMINISTIC PROBE:\n${defectList}`
      : "",
    `\nSOURCE DRAFT (${audit.stylometrics.wordCount} words, CV ${audit.stylometrics.burstinessCv}, EQ-Bench Slop ${audit.eqBenchSlop.overall}/100, Rubric ${audit.rubric.total}/50):\n---\n${text}\n---`,
  ]
    .filter(Boolean)
    .join("\n");

  const verbalizedSamplingPrompt = `Before drafting, propose 5 structurally distinct angles/outlines for this ${playbook.shortName} piece with estimated typicality probabilities (p). Include at least 2 unconventional low-probability angles (p < 0.15) that avoid the standard claim->3-bullets->recap template. Wait for selection or expand the sharpest low-probability angle directly using the Layer 0 notes below.\n\n${epistemicBlock || `Topic / Source:\n${text.slice(0, 800)}`}`;

  const passSequence = [
    {
      pass: 1,
      name: "Pass 1 — Macro-Structure (Sepia Architecture)",
      instructions:
        "Delete roadmap intros and summary recaps. Allocate ~60% of length to the hardest claim and compress minor points to one sentence. Commit to a stance and keep one real dead end or caveat.",
    },
    {
      pass: 2,
      name: "Pass 2 — Discourse & Syntax (Anti-Slop Surgery)",
      instructions:
        "Collapse 'Not X, but Y' antithesis frames, replace false agency with named actors, cut trailing -ing commentary clauses, and vary sentence lengths into 0.40–0.70 CV.",
    },
    {
      pass: 3,
      name: "Pass 3 — Surface & Fact-Lock Verification",
      instructions:
        "Restore plain Germanic verbs (is/has/use/wrote), halt synonym cycling on core nouns, verify 100% locked facts/quotes/merge tokens and <= 1.25x word cap, and run a final read-aloud stumble check.",
    },
  ];

  return {
    mode,
    genre,
    tier,
    systemPrompt,
    userPrompt,
    verbalizedSamplingPrompt,
    watermarkWarnings,
    activeOverrides,
    passSequence,
  };
}
