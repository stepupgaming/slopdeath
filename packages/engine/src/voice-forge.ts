import { scanPatterns } from "@workspace/engine/patterns";
import { computeStylometrics, splitWords } from "@workspace/engine/stylometrics";
import type {
  EditDeltaRecord,
  GenreId,
  MicroPromptItem,
  TasteTestPair,
  VoiceConflictOverride,
  VoiceDnaProfile,
  VoiceTraitSliders,
} from "@workspace/engine/types";

export interface VoiceArchetypePreset {
  analogyDomains: string[];
  id: string;
  name: string;
  petConnectives: string[];
  protectedPermissions: string[];
  sliders: VoiceTraitSliders;
  tagline: string;
}

export const VOICE_ARCHETYPES: VoiceArchetypePreset[] = [
  {
    id: "field-engineer",
    name: "Field Engineer",
    tagline:
      "Claim-first, concrete, zero fluff, allergic to hype, respects tradeoffs.",
    sliders: {
      directness: 9,
      formality: 4,
      rhythmPunch: 7,
      skepticism: 8,
      warmth: 4,
      humorDryness: 6,
      contractionUse: 8,
      emDashTolerance: 5,
      bulletTolerance: 4,
      evidenceFirst: false,
    },
    petConnectives: ["So", "In practice", "The catch is", "Still"],
    analogyDomains: [
      "debugging",
      "plumbing/infrastructure",
      "mechanical failure modes",
    ],
    protectedPermissions: [
      "Plain verbs (is, has, broke, ran)",
      "Contractions in technical prose",
      "Honest single hedges when data is incomplete",
      "Short 5-word verdict sentences",
    ],
  },
  {
    id: "sharp-essayist",
    name: "Sharp Essayist",
    tagline:
      "High-burstiness literary clarity, strong thesis, parenthetical asides, zero corporate polish.",
    sliders: {
      directness: 7,
      formality: 6,
      rhythmPunch: 8,
      skepticism: 7,
      warmth: 5,
      humorDryness: 7,
      contractionUse: 6,
      emDashTolerance: 8,
      bulletTolerance: 1,
      evidenceFirst: true,
    },
    petConnectives: ["And yet", "Put differently", "Which is why", "Oddly"],
    analogyDomains: ["history", "architecture", "everyday human habits"],
    protectedPermissions: [
      "Em dashes as intentional pacing beats",
      "Parenthetical dry asides",
      "Starting sentences with And or But",
      "One-sentence pivot paragraphs",
    ],
  },
  {
    id: "plainspoken-founder",
    name: "Plainspoken Operator",
    tagline:
      "Crisp, practical, warm without being sycophantic; talks like a real person across a table.",
    sliders: {
      directness: 8,
      formality: 3,
      rhythmPunch: 8,
      skepticism: 6,
      warmth: 7,
      humorDryness: 5,
      contractionUse: 9,
      emDashTolerance: 4,
      bulletTolerance: 6,
      evidenceFirst: false,
    },
    petConnectives: [
      "Look",
      "Here's what actually happened",
      "Honestly",
      "Bottom line",
    ],
    analogyDomains: ["small teams", "customer calls", "kitchen/workshop craft"],
    protectedPermissions: [
      "Direct conversational contractions",
      "Occasional blunt one-liners",
      "Compact bullets when listing concrete actions",
    ],
  },
  {
    id: "conversational-host",
    name: "Conversational Host",
    tagline:
      "Oral rhythm first—built for YouTube, podcasts, and reader-friendly explainers.",
    sliders: {
      directness: 7,
      formality: 2,
      rhythmPunch: 9,
      skepticism: 5,
      warmth: 8,
      humorDryness: 6,
      contractionUse: 10,
      emDashTolerance: 3,
      bulletTolerance: 2,
      evidenceFirst: true,
    },
    petConnectives: ["Okay so", "Wait", "Think about it", "Turns out"],
    analogyDomains: ["everyday errands", "games/sports", "live demos"],
    protectedPermissions: [
      "Spoken sentence fragments",
      "Direct second-person 'you'",
      "Contractions everywhere natural speech uses them",
    ],
  },
  {
    id: "measured-researcher",
    name: "Measured Researcher",
    tagline:
      "Evidence-first, calibrated hedges, clean passive voice where appropriate, zero inflated verbs.",
    sliders: {
      directness: 6,
      formality: 8,
      rhythmPunch: 5,
      skepticism: 8,
      warmth: 3,
      humorDryness: 2,
      contractionUse: 2,
      emDashTolerance: 3,
      bulletTolerance: 3,
      evidenceFirst: true,
    },
    petConnectives: [
      "Notably",
      "By contrast",
      "Under these conditions",
      "Even so",
    ],
    analogyDomains: ["measurement", "control groups", "experimental design"],
    protectedPermissions: [
      "Natural agentless passive voice for methods and measurements",
      "Single honest epistemic hedges (suggests, appears, within)",
      "Exact noun repetition instead of synonym cycling",
    ],
  },
];

export const TASTE_TEST_PAIRS: TasteTestPair[] = [
  {
    id: "tt-opening-direction",
    dimension: "evidenceFirst",
    topic: "Opening Direction (Claim-First vs. Evidence-First)",
    promptContext: "Explaining why a team switched away from microservices",
    optionA: {
      label: "Claim-First & Blunt",
      text: "We ripped out six microservices last month and merged them into one Rails app. Deploy times fell from 34 minutes to 4, and nobody misses the YAML.",
      traits: { directness: 9, evidenceFirst: false, rhythmPunch: 8 },
      hypothesis:
        "Lead with the verdict in sentence one, then drop the single strongest number.",
    },
    optionB: {
      label: "Evidence-First & Measured",
      text: "After tracking 19 broken releases over two quarters—14 of them caused by schema drift between services—we consolidated six services back into a single deployable app.",
      traits: { directness: 6, evidenceFirst: true, formality: 6 },
      hypothesis:
        "Build from observed evidence or failure data into the conclusion.",
    },
  },
  {
    id: "tt-register-contractions",
    dimension: "formality",
    topic: "Register & Contractions",
    promptContext: "Advising someone on choosing a database",
    optionA: {
      label: "Plain & Conversational",
      text: "Don't overthink it. Start with Postgres, keep backups tested, and wait until a real bottleneck proves you need something weirder.",
      traits: { formality: 3, contractionUse: 9, warmth: 7 },
      hypothesis:
        "Prefer casual contractions and spoken imperative phrasing over formal prose.",
    },
    optionB: {
      label: "Crisp & Publication-Grade",
      text: "Start with PostgreSQL and verified automated backups. Introduce a specialized datastore only after production profiling identifies a specific bottleneck.",
      traits: { formality: 8, contractionUse: 2, warmth: 4 },
      hypothesis:
        "Maintain clean publication register with minimal contractions and precise technical nouns.",
    },
  },
  {
    id: "tt-rhythm-cadence",
    dimension: "rhythmPunch",
    topic: "Sentence Cadence & Burstiness",
    promptContext: "Describing a failed product launch",
    optionA: {
      label: "High-Contrast Staccato",
      text: "We spent four months polishing onboarding animations nobody asked for. Launch day arrived. Twelve people signed up, and nine bounced on the pricing page before seeing a single screen.",
      traits: { rhythmPunch: 9, directness: 8 },
      hypothesis:
        "Alternate 3–5 word punch sentences beside 20+ word narrative beats for high CV burstiness.",
    },
    optionB: {
      label: "Steady Measured Flow",
      text: "Four months went into onboarding polish that customers never requested, and when we finally opened registration only twelve people tried the product while nine left at the pricing step.",
      traits: { rhythmPunch: 4, formality: 6 },
      hypothesis:
        "Favor longer connected clauses with steady pacing rather than short staccato fragments.",
    },
  },
  {
    id: "tt-stance-skepticism",
    dimension: "skepticism",
    topic: "Stance & Diplomatic Framing",
    promptContext: "Reacting to a new AI benchmark announcement",
    optionA: {
      label: "Skeptical & Sharp",
      text: "A 98% vendor benchmark on an anonymized dataset tells you almost nothing. Until they publish the failure cases and false-positive rate on messy real inputs, treat the number as marketing.",
      traits: { skepticism: 9, directness: 9, warmth: 3 },
      hypothesis:
        "Call out weak evidence directly; reject diplomatic cushioning around inflated claims.",
    },
    optionB: {
      label: "Constructive & Calibrated",
      text: "The 98% score is encouraging on paper, though it is hard to weigh without an independent test set and public false-positive numbers on everyday drafts.",
      traits: { skepticism: 5, warmth: 7, formality: 6 },
      hypothesis:
        "Keep critique calm and measured while still naming the exact missing evidence.",
    },
  },
  {
    id: "tt-humor-asides",
    dimension: "humorDryness",
    topic: "Dry Wit & Parenthetical Asides",
    promptContext: "Commenting on enterprise software documentation",
    optionA: {
      label: "Dry Wit + Parenthetical",
      text: "The migration guide spans 48 pages (roughly half of them warnings written after someone broke production on a Friday) and still forgets to mention the required environment variable.",
      traits: { humorDryness: 8, warmth: 6 },
      hypothesis:
        "Allow occasional dry parenthetical asides that ground observations in lived irony.",
    },
    optionB: {
      label: "Straight & Zero-Aside",
      text: "The 48-page migration guide spends half its length on rollback warnings yet omits the required environment variable needed for step one.",
      traits: { humorDryness: 1, formality: 7, directness: 8 },
      hypothesis:
        "Skip jokes and parentheticals; keep every word strictly load-bearing.",
    },
  },
  {
    id: "tt-punctuation-emdash",
    dimension: "emDashTolerance",
    topic: "Em-Dash vs. Clean Punctuation (Conflict Resolver)",
    promptContext: "Explaining a subtle bug",
    optionA: {
      label: "Em-Dash Pacing Habit",
      text: "The cache looked healthy—99.2% hit rate across the cluster—right up until a timezone edge case quietly served yesterday's prices for six hours.",
      traits: { emDashTolerance: 9, rhythmPunch: 7 },
      hypothesis:
        "Preserve intentional em dashes as a personal pacing signature (override generic em-dash bans).",
    },
    optionB: {
      label: "Periods & Commas Only",
      text: "The cache showed a 99.2% hit rate across the cluster. Meanwhile, a timezone edge case quietly served yesterday's prices for six hours.",
      traits: { emDashTolerance: 1, directness: 8 },
      hypothesis: "Avoid em dashes in favor of clean periods and commas.",
    },
  },
  {
    id: "tt-structure-bullets",
    dimension: "bulletTolerance",
    topic: "Continuous Prose vs. Compact Lists",
    promptContext: "Sharing a weekly project update",
    optionA: {
      label: "Flowing Paragraph Prose",
      text: "Billing webhook retries are live in production, cutting silent invoice drops to zero since Tuesday. The remaining blocker is Stripe test-mode parity, which Elena is wrapping up before Friday's cutover.",
      traits: { bulletTolerance: 2, formality: 5 },
      hypothesis:
        "Default to tight prose paragraphs rather than bulleted summaries.",
    },
    optionB: {
      label: "Terse Action Bullets",
      text: "Status:\n- Billing webhook retries live since Tuesday (0 silent drops)\n- Remaining blocker: Stripe test-mode parity (Elena, target Friday)",
      traits: { bulletTolerance: 8, directness: 9, formality: 3 },
      hypothesis:
        "Use compact, unpadded bullets for operational updates without bold-lead bloat.",
    },
  },
  {
    id: "tt-warmth-closing",
    dimension: "warmth",
    topic: "Ending Energy (Hard Stop vs. Warm Close)",
    promptContext: "Ending a note to a teammate after reviewing their draft",
    optionA: {
      label: "Hard Stop on the Fix",
      text: "Section 2 repeats the intro—cut the first two paragraphs and lead with the latency chart. Everything else is ready to go.",
      traits: { warmth: 3, directness: 9 },
      hypothesis:
        "Stop immediately once the actionable point lands; skip polite wrap-up sentences.",
    },
    optionB: {
      label: "Direct + Human Warmth",
      text: "The latency chart in Section 2 is killer—I'd cut the first two intro paragraphs so readers hit it right away. Rest of this is in great shape.",
      traits: { warmth: 8, directness: 7, contractionUse: 8 },
      hypothesis:
        "Pair direct edits with one grounded, specific nod to what actually worked.",
    },
  },
];

export const VOICE_MICRO_PROMPTS: MicroPromptItem[] = [
  {
    id: "mp-rant",
    title: "1. The 60-Second Rant (Casual Voice)",
    prompt:
      "Explain a tool, habit, or industry trend that annoys you—like you're texting a sharp friend. Don't edit yourself.",
    placeholder:
      "Honestly, I hate how every SaaS onboarding forces a 15-minute 'discovery call' just to show pricing...",
    targetGenre: "comments",
  },
  {
    id: "mp-pushback",
    title: "2. Workplace Pushback (Email/Slack Voice)",
    prompt:
      "A teammate wants to ship a feature Friday that you think isn't ready. Write the 3–5 sentence reply you'd actually send.",
    placeholder:
      "Hold off on Friday—checkout retries still time out on large carts. If we push to Tuesday I can...",
    targetGenre: "replies",
  },
  {
    id: "mp-explain",
    title: "3. Explain Something You Know Well (Article/Script Voice)",
    prompt:
      "In 4–6 sentences, explain one non-obvious lesson you learned the hard way in your work or hobby.",
    placeholder:
      "The biggest mistake people make when recording voiceovers at home is buying a $400 mic before...",
    targetGenre: "articles",
  },
  {
    id: "mp-hook",
    title: "4. Spoken Opening Hook (Oral Syntax)",
    prompt:
      "Imagine hitting record on a video or podcast about a topic you care about. Write the first 3 spoken sentences verbatim.",
    placeholder:
      "I wasted three weekends building a scraper before realizing the site had a public JSON endpoint...",
    targetGenre: "scripts",
  },
];

export function resolveVoiceConflicts(
  sliders: VoiceTraitSliders,
  emDashPer1k: number
): VoiceConflictOverride[] {
  const overrides: VoiceConflictOverride[] = [];

  const allowEmDash = sliders.emDashTolerance >= 6 || emDashPer1k >= 6;
  overrides.push({
    ruleId: "voice-em-dash-cluster",
    reason: allowEmDash
      ? `Author Voice DNA favors em dashes (tolerance ${sliders.emDashTolerance}/10, observed ${emDashPer1k}/1k words). Generic em-dash bans dropped.`
      : "Em dashes kept low per Voice DNA preference.",
    active: allowEmDash,
  });

  const allowCompactBullets = sliders.bulletTolerance >= 7;
  overrides.push({
    ruleId: "voice-compact-bullets",
    reason: allowCompactBullets
      ? `Author prefers compact operational bullets (${sliders.bulletTolerance}/10). Prose-only conversion disabled for updates.`
      : "Default to continuous prose outside operational lists.",
    active: allowCompactBullets,
  });

  const keepFormalContractionsOff = sliders.contractionUse <= 2;
  overrides.push({
    ruleId: "voice-formal-no-contractions",
    reason: keepFormalContractionsOff
      ? `Formal register selected (contractions ${sliders.contractionUse}/10). Skip forced contraction insertion.`
      : "Natural contractions enabled.",
    active: keepFormalContractionsOff,
  });

  return overrides;
}

function buildHypothesesFromSliders(
  sliders: VoiceTraitSliders,
  tastePicks: Record<string, "A" | "B">
): string[] {
  const hypotheses: string[] = [];

  for (const pair of TASTE_TEST_PAIRS) {
    const pick = tastePicks[pair.id];
    if (pick === "A") {
      hypotheses.push(pair.optionA.hypothesis);
    } else if (pick === "B") {
      hypotheses.push(pair.optionB.hypothesis);
    }
  }

  if (hypotheses.length === 0) {
    hypotheses.push(
      sliders.evidenceFirst
        ? "Open with concrete evidence or observed data before stating the takeaway."
        : "Lead with the thesis or verdict in sentence one, then anchor with specifics."
    );
    hypotheses.push(
      sliders.rhythmPunch >= 7
        ? "Contrast short 4–8 word punch sentences against 20–30 word clauses (target CV 0.48–0.70)."
        : "Maintain smooth varied cadence inside 0.40–0.58 CV without choppy fragments."
    );
    hypotheses.push(
      sliders.skepticism >= 7
        ? "Take explicit, falsifiable stances; strip diplomatic 'both sides' filler."
        : "Keep critiques calm, specific, and grounded in concrete examples."
    );
    hypotheses.push(
      sliders.contractionUse >= 6
        ? "Use natural contractions (don't, it's, we're) and plain Germanic verbs."
        : "Keep contractions sparse while still avoiding Latinate inflation (utilize/commence)."
    );
  }

  // Non-negotiable guardrails per unslop & sepia
  hypotheses.push(
    "Guardrail: Personal voice never authorizes invented anecdotes, altered numbers, or metronomic cadence."
  );

  return [...new Set(hypotheses)];
}

export function createColdStartVoice(
  archetypeId = "field-engineer",
  name = "My Voice DNA"
): VoiceDnaProfile {
  const preset =
    VOICE_ARCHETYPES.find((a) => a.id === archetypeId) ?? VOICE_ARCHETYPES[0]!;
  const now = new Date().toISOString();
  const conflictOverrides = resolveVoiceConflicts(preset.sliders, 0);

  return {
    id: `voice-${Date.now()}`,
    name,
    createdAt: now,
    updatedAt: now,
    maturity: "cold-start",
    archetype: preset.name,
    summary: preset.tagline,
    sliders: { ...preset.sliders },
    tastePicks: {},
    behavioralHypotheses: buildHypothesesFromSliders(preset.sliders, {}),
    petConnectives: [...preset.petConnectives],
    analogyDomains: [...preset.analogyDomains],
    bannedPersonalTics: [],
    protectedPermissions: [...preset.protectedPermissions],
    conflictOverrides,
    quantitativeFingerprint: {
      sampleCount: 0,
      totalWords: 0,
      meanSentenceLength: preset.sliders.rhythmPunch >= 7 ? 14.5 : 18.5,
      burstinessCv: preset.sliders.rhythmPunch >= 7 ? 0.56 : 0.44,
      meanWordLength: preset.sliders.formality >= 7 ? 5.0 : 4.75,
      oneSentenceParagraphRate: preset.sliders.rhythmPunch >= 7 ? 28 : 14,
      contractionRate: Number(
        (preset.sliders.contractionUse * 0.22).toFixed(2)
      ),
      commaPer100: 5.4,
      emDashPer1k: preset.sliders.emDashTolerance >= 6 ? 8.0 : 1.0,
      semicolonPer1k: preset.sliders.formality >= 7 ? 3.5 : 0.5,
      colonPer1k: 2.2,
      exclamationPer1k: preset.sliders.warmth >= 8 ? 3.0 : 0.5,
      topOpeners: ["the", "we", "if", "but", "it"],
    },
    microPromptSamples: [],
    corpusSamples: [],
    editHistory: [],
  };
}

export function applyTasteTestPicks(
  profile: VoiceDnaProfile,
  picks: Record<string, "A" | "B">
): VoiceDnaProfile {
  const nextSliders: VoiceTraitSliders = { ...profile.sliders };
  const numericAccum: Partial<Record<keyof VoiceTraitSliders, number[]>> = {};

  for (const pair of TASTE_TEST_PAIRS) {
    const choice = picks[pair.id];
    if (!choice) {
      continue;
    }
    const chosenTraits =
      choice === "A" ? pair.optionA.traits : pair.optionB.traits;
    for (const [key, val] of Object.entries(chosenTraits)) {
      if (key === "evidenceFirst" && typeof val === "boolean") {
        nextSliders.evidenceFirst = val;
      } else if (typeof val === "number") {
        const k = key as keyof VoiceTraitSliders;
        const arr = numericAccum[k] ?? [];
        arr.push(val);
        numericAccum[k] = arr;
      }
    }
  }

  for (const [key, values] of Object.entries(numericAccum)) {
    if (values && values.length > 0 && key !== "evidenceFirst") {
      const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
      (nextSliders as unknown as Record<string, number>)[key] = avg;
    }
  }

  const pickCount = Object.keys(picks).length;
  const maturity: VoiceDnaProfile["maturity"] =
    profile.quantitativeFingerprint.totalWords >= 1200
      ? "calibrated"
      : pickCount >= 4 || profile.microPromptSamples.length > 0
        ? "forging"
        : "cold-start";

  const conflictOverrides = resolveVoiceConflicts(
    nextSliders,
    profile.quantitativeFingerprint.emDashPer1k
  );

  return {
    ...profile,
    updatedAt: new Date().toISOString(),
    maturity,
    sliders: nextSliders,
    tastePicks: { ...picks },
    behavioralHypotheses: buildHypothesesFromSliders(nextSliders, picks),
    conflictOverrides,
  };
}

export function calibrateVoiceFromTexts(
  profile: VoiceDnaProfile,
  microPromptSamples: Array<{ promptId: string; text: string }>,
  corpusSamples: Array<{
    id: string;
    title: string;
    genre: GenreId;
    text: string;
  }>
): VoiceDnaProfile {
  const allTexts = [
    ...microPromptSamples.map((s) => s.text.trim()),
    ...corpusSamples.map((s) => s.text.trim()),
  ].filter((t) => splitWords(t).length >= 8);

  if (allTexts.length === 0) {
    return {
      ...profile,
      microPromptSamples,
      corpusSamples,
      updatedAt: new Date().toISOString(),
    };
  }

  const combined = allTexts.join("\n\n");
  const matches = scanPatterns(combined);
  const stylo = computeStylometrics(combined, matches);

  const nextSliders: VoiceTraitSliders = { ...profile.sliders };
  // Gently blend empirical observations into sliders once we have >= 120 words
  if (stylo.wordCount >= 120) {
    nextSliders.contractionUse = Math.max(
      0,
      Math.min(10, Math.round(stylo.contractionRate * 3.8))
    );
    nextSliders.emDashTolerance = Math.max(
      0,
      Math.min(10, Math.round(stylo.emDashPer1k * 0.9))
    );
    nextSliders.rhythmPunch = Math.max(
      1,
      Math.min(10, Math.round(stylo.burstinessCv * 12))
    );
  }

  const maturity: VoiceDnaProfile["maturity"] =
    stylo.wordCount >= 1200 || corpusSamples.length >= 6
      ? "calibrated"
      : "forging";

  const conflictOverrides = resolveVoiceConflicts(
    nextSliders,
    stylo.emDashPer1k
  );

  return {
    ...profile,
    updatedAt: new Date().toISOString(),
    maturity,
    sliders: nextSliders,
    microPromptSamples,
    corpusSamples,
    conflictOverrides,
    behavioralHypotheses: buildHypothesesFromSliders(
      nextSliders,
      profile.tastePicks
    ),
    quantitativeFingerprint: {
      sampleCount: allTexts.length,
      totalWords: stylo.wordCount,
      meanSentenceLength: stylo.meanSentenceLength,
      burstinessCv: stylo.burstinessCv,
      meanWordLength: stylo.meanWordLength,
      oneSentenceParagraphRate: stylo.oneSentenceParagraphRate,
      contractionRate: stylo.contractionRate,
      commaPer100: stylo.commaPer100,
      emDashPer1k: stylo.emDashPer1k,
      semicolonPer1k: stylo.semicolonPer1k,
      colonPer1k: stylo.colonPer1k,
      exclamationPer1k: stylo.exclamationPer1k,
      topOpeners: stylo.topOpeners.map((o) => o.opener),
    },
  };
}

export function learnFromEditDelta(
  profile: VoiceDnaProfile,
  aiDraft: string,
  humanFinal: string,
  genre: GenreId
): { profile: VoiceDnaProfile; delta: EditDeltaRecord } {
  const aiStylo = computeStylometrics(aiDraft, scanPatterns(aiDraft, genre));
  const humanStylo = computeStylometrics(
    humanFinal,
    scanPatterns(humanFinal, genre)
  );

  const aiWords = new Set(splitWords(aiDraft).map((w) => w.toLowerCase()));
  const humanWords = new Set(
    splitWords(humanFinal).map((w) => w.toLowerCase())
  );

  const addedWords = [...humanWords]
    .filter((w) => !aiWords.has(w) && w.length >= 3)
    .slice(0, 12);
  const removedWords = [...aiWords]
    .filter((w) => !humanWords.has(w) && w.length >= 4)
    .slice(0, 12);

  const deltaBurstiness = Number(
    (humanStylo.burstinessCv - aiStylo.burstinessCv).toFixed(2)
  );
  const deltaWordLength = Number(
    (humanStylo.meanWordLength - aiStylo.meanWordLength).toFixed(2)
  );
  const deltaContractionRate = Number(
    (humanStylo.contractionRate - aiStylo.contractionRate).toFixed(2)
  );
  const deltaEmDashPer1k = Number(
    (humanStylo.emDashPer1k - aiStylo.emDashPer1k).toFixed(1)
  );

  const inferredParts: string[] = [];
  if (deltaWordLength <= -0.2) {
    inferredParts.push("shortens vocabulary toward plainer Germanic words");
  }
  if (deltaBurstiness >= 0.08) {
    inferredParts.push("increases sentence-length contrast");
  }
  if (deltaContractionRate >= 0.5) {
    inferredParts.push("adds natural contractions");
  }
  if (deltaEmDashPer1k <= -2) {
    inferredParts.push("strips em dashes");
  } else if (deltaEmDashPer1k >= 2) {
    inferredParts.push("adds em dashes for pacing");
  }

  const inferredRule =
    inferredParts.length > 0
      ? `Author consistently ${inferredParts.join("; ")}.`
      : "Refined phrasing while keeping baseline cadence intact.";

  const delta: EditDeltaRecord = {
    id: `delta-${Date.now()}`,
    timestamp: new Date().toISOString(),
    genre,
    deltaBurstiness,
    deltaWordLength,
    deltaContractionRate,
    deltaEmDashPer1k,
    addedWords,
    removedWords,
    inferredRule,
  };

  const nextSliders: VoiceTraitSliders = { ...profile.sliders };
  if (deltaContractionRate >= 0.5) {
    nextSliders.contractionUse = Math.min(10, nextSliders.contractionUse + 1);
  }
  if (deltaEmDashPer1k <= -2) {
    nextSliders.emDashTolerance = Math.max(0, nextSliders.emDashTolerance - 1);
  } else if (deltaEmDashPer1k >= 2) {
    nextSliders.emDashTolerance = Math.min(10, nextSliders.emDashTolerance + 1);
  }
  if (deltaBurstiness >= 0.08) {
    nextSliders.rhythmPunch = Math.min(10, nextSliders.rhythmPunch + 1);
  }

  const nextHypotheses = [...profile.behavioralHypotheses];
  if (inferredParts.length > 0 && !nextHypotheses.includes(inferredRule)) {
    nextHypotheses.unshift(inferredRule);
  }

  const nextEditHistory = [delta, ...profile.editHistory].slice(0, 30);
  const nextProfile: VoiceDnaProfile = {
    ...profile,
    updatedAt: delta.timestamp,
    maturity:
      nextEditHistory.length >= 5 ||
      profile.quantitativeFingerprint.totalWords >= 1200
        ? "calibrated"
        : "forging",
    sliders: nextSliders,
    behavioralHypotheses: nextHypotheses.slice(0, 12),
    conflictOverrides: resolveVoiceConflicts(
      nextSliders,
      humanStylo.emDashPer1k || profile.quantitativeFingerprint.emDashPer1k
    ),
    editHistory: nextEditHistory,
  };

  return { profile: nextProfile, delta };
}

export function renderVoiceDnaMarkdown(profile: VoiceDnaProfile): string {
  const fp = profile.quantitativeFingerprint;
  const activeOverrides = profile.conflictOverrides.filter((o) => o.active);

  return `# Voice DNA Profile — ${profile.name}

> Maturity: **${profile.maturity}** | Archetype: **${profile.archetype}** | Updated: ${profile.updatedAt}
> ${profile.summary}

## 1. Behavioral Hypotheses (HyPerAlign Rules)
${profile.behavioralHypotheses.map((h) => `- ${h}`).join("\n")}

## 2. Trait Calibration (1–10)
| Dimension | Target | Operational Meaning |
| --- | --- | --- |
| Argument Direction | ${profile.sliders.evidenceFirst ? "Evidence-First" : "Claim-First"} | ${profile.sliders.evidenceFirst ? "Show observed data/incident before stating conclusion." : "Put thesis/verdict in sentence one, then back it up."} |
| Directness | ${profile.sliders.directness}/10 | ${profile.sliders.directness >= 7 ? "Zero throat-clearing; blunt, active leads." : "Allow brief context setup before verdict."} |
| Formality | ${profile.sliders.formality}/10 | ${profile.sliders.formality <= 4 ? "Conversational, plainspoken." : profile.sliders.formality >= 7 ? "Crisp publication/technical register." : "Balanced modern editorial."} |
| Rhythm Punch (Burstiness) | ${profile.sliders.rhythmPunch}/10 | Target sentence-length CV ~${fp.burstinessCv} (human band 0.40–0.70). |
| Skepticism / Stance | ${profile.sliders.skepticism}/10 | ${profile.sliders.skepticism >= 7 ? "Take explicit falsifiable stances; cut synthetic 'both sides'." : "Measured critique backed by concrete examples."} |
| Warmth | ${profile.sliders.warmth}/10 | Never use scripted empathy; keep warmth concrete. |
| Dry Humor / Asides | ${profile.sliders.humorDryness}/10 | ${profile.sliders.humorDryness >= 5 ? "Occasional dry parentheticals permitted." : "Keep prose straight and load-bearing."} |
| Contractions | ${profile.sliders.contractionUse}/10 | Target rate ~${fp.contractionRate}% of words. |
| Em-Dash Tolerance | ${profile.sliders.emDashTolerance}/10 | Observed/target ${fp.emDashPer1k} per 1k words. |
| Bullet Tolerance | ${profile.sliders.bulletTolerance}/10 | ${profile.sliders.bulletTolerance >= 7 ? "Compact bullets allowed for updates." : "Default to tight prose paragraphs."} |

## 3. Quantitative Stylometric Fingerprint (JSON)
\`\`\`json
${JSON.stringify(fp, null, 2)}
\`\`\`

## 4. Lexicon, Connectives & Permissions
- **Natural Connectives:** ${profile.petConnectives.join(", ") || "None set"}
- **Preferred Analogy Domains:** ${profile.analogyDomains.join(", ") || "Everyday lived examples"}
- **Protected Human Permissions:**
${profile.protectedPermissions.map((p) => `  - ${p}`).join("\n")}
${profile.bannedPersonalTics.length > 0 ? `- **Personal Banned Tics (3-Doc Rule):** ${profile.bannedPersonalTics.join(", ")}` : ""}

## 5. Conflict-Resolution Overrides
${
  activeOverrides.length > 0
    ? activeOverrides
        .map((o) => `- **OVERRIDE \`${o.ruleId}\`:** ${o.reason}`)
        .join("\n")
    : "- No generic anti-slop rules overridden; standard 2026 rules active."
}

> **Hard Non-Negotiables:** Personal Voice DNA overrides surface punctuation/format bans, but **NEVER** authorizes invented facts/anecdotes, **NEVER** disables Fact-Lock (100% survival + ≤1.25× length cap), and **NEVER** excuses metronomic rhythm (CV < 0.24).
`;
}
