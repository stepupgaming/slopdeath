import {
  computeEqBenchSlopScore,
  scanPatterns,
} from "@workspace/engine/patterns";
import type {
  AuditReport,
  GenreId,
  MetricHealth,
  MetricReading,
  PatternMatch,
  PatternTier,
  RubricDimension,
  RubricScore,
  StylometricMetrics,
  VoiceDnaProfile,
} from "@workspace/engine/types";

const ABBREVIATIONS =
  /\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e|Fig|No|U\.S|U\.K)\./g;

const NOMINALIZATION_REGEX =
  /\b[a-z]{4,}(?:tion|sion|ment|ance|ence|ity|ness|ship|ism)s?\b/gi;

const CONTRACTION_REGEX =
  /\b(?:i'm|i've|i'll|i'd|you're|you've|you'll|you'd|he's|she's|it's|we're|we've|we'll|we'd|they're|they've|they'll|they'd|that's|there's|here's|what's|who's|can't|won't|don't|doesn't|didn't|isn't|aren't|wasn't|weren't|haven't|hasn't|hadn't|wouldn't|couldn't|shouldn't|let's)\b/gi;

const AGENTLESS_PASSIVE_REGEX =
  /\b(?:is|are|was|were|be|been|being)\s+[a-z]{3,}(?:ed|en|wn|ht|lt)\b(?!\s+by\b)/gi;

const TRIPLET_REGEX =
  /\b[a-z][a-z0-9'-]{1,20}(?:\s+[a-z0-9'-]{1,16}){0,2},\s+[a-z][a-z0-9'-]{1,20}(?:\s+[a-z0-9'-]{1,16}){0,2},?\s+(?:and|or)\s+[a-z][a-z0-9'-]{1,20}(?:\s+[a-z0-9'-]{1,16}){0,2}\b/gi;

const TRAILING_ING_REGEX = /,\s+[a-z]{4,}ing\b[^.!?\n]{3,90}[.!?]/gi;

const CONCRETE_ANCHOR_REGEX =
  /(?:\b\d+(?:\.\d+)?%|\$\d[\d,.]*|\b(?:19|20)\d{2}\b|\b\d+(?:\.\d+)?\s?(?:ms|s|sec|min|hr|kb|mb|gb|tb|x|×|pts?|words?|rows?|users?)\b|https?:\/\/\S+|\b[a-zA-Z0-9_/-]+\.[a-z]{1,4}:\d+\b|arXiv:\d{4}\.\d{4,5})/gi;

export function splitWords(text: string): string[] {
  return text
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^\p{L}\p{N}'’-]+/gu, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^['’-]+|['’-]+$/g, ""))
    .filter((w) => w.length > 0);
}

export function splitSentences(text: string): string[] {
  const cleaned = text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(ABBREVIATIONS, (match) => match.replace(/\./g, "<DOT>"))
    .replace(/(\d)\.(\d)/g, "$1<DOT>$2");

  const raw = cleaned
    .split(/(?<=[.!?])\s+|\n{2,}/)
    .map((s) => s.replace(/<DOT>/g, ".").trim())
    .filter((s) => splitWords(s).length > 0);

  return raw;
}

export function computeMtld(words: string[], threshold = 0.72): number {
  if (words.length < 15) {
    const unique = new Set(words.map((w) => w.toLowerCase())).size;
    return words.length === 0 ? 0 : Math.round((unique / words.length) * 100);
  }

  const runDirection = (seq: string[]): number => {
    let factors = 0;
    let tokenCount = 0;
    const seen = new Set<string>();

    for (const token of seq) {
      seen.add(token.toLowerCase());
      tokenCount += 1;
      const ttr = seen.size / tokenCount;
      if (ttr <= threshold) {
        factors += 1;
        seen.clear();
        tokenCount = 0;
      }
    }

    if (tokenCount > 0) {
      const ttr = seen.size / tokenCount;
      const partial = (1 - ttr) / (1 - threshold);
      factors += Math.max(0, Math.min(1, partial));
    }

    return factors === 0 ? seq.length : seq.length / factors;
  };

  const forward = runDirection(words);
  const backward = runDirection([...words].reverse());
  return Math.round(((forward + backward) / 2) * 10) / 10;
}

function round(value: number, digits = 2): number {
  const mult = 10 ** digits;
  return Math.round(value * mult) / mult;
}

export function computeStylometrics(
  text: string,
  matches: PatternMatch[]
): StylometricMetrics {
  const words = splitWords(text);
  const wordCount = words.length;
  const sentences = splitSentences(text);
  const sentenceCount = sentences.length;
  const paragraphs = text
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
  const paragraphCount = paragraphs.length;

  const sentenceLengths = sentences.map((s) => splitWords(s).length);
  const meanSentenceLength =
    sentenceCount > 0
      ? sentenceLengths.reduce((acc, n) => acc + n, 0) / sentenceCount
      : 0;

  const variance =
    sentenceCount > 1
      ? sentenceLengths.reduce(
          (acc, n) => acc + (n - meanSentenceLength) ** 2,
          0
        ) / sentenceCount
      : 0;
  const sentenceLengthStdDev = Math.sqrt(variance);
  const burstinessCv =
    meanSentenceLength > 0 ? sentenceLengthStdDev / meanSentenceLength : 0;

  const alphaWords = words.filter((w) => /[a-zA-Z]/.test(w));
  const totalChars = alphaWords.reduce(
    (acc, w) => acc + w.replace(/[^a-zA-Z]/g, "").length,
    0
  );
  const meanWordLength =
    alphaWords.length > 0 ? totalChars / alphaWords.length : 0;

  const trailingIngCount = (text.match(TRAILING_ING_REGEX) ?? []).length;
  const trailingIngPer1k =
    wordCount > 0 ? (trailingIngCount / wordCount) * 1000 : 0;

  const tripletCount = (text.match(TRIPLET_REGEX) ?? []).length;
  const nominalizationCount = (text.match(NOMINALIZATION_REGEX) ?? []).length;
  const nominalizationPer1k =
    wordCount > 0 ? (nominalizationCount / wordCount) * 1000 : 0;

  const mtld = computeMtld(alphaWords);
  const agentlessPassiveCount = (text.match(AGENTLESS_PASSIVE_REGEX) ?? [])
    .length;
  const agentlessPassivePer1k =
    wordCount > 0 ? (agentlessPassiveCount / wordCount) * 1000 : 0;

  const antithesisCount = matches.filter(
    (m) => m.category === "antithesis" && !m.overriddenByVoice
  ).length;
  const antithesisPer1k =
    wordCount > 0 ? (antithesisCount / wordCount) * 1000 : 0;

  const contractionCount = (text.match(CONTRACTION_REGEX) ?? []).length;
  const contractionRate =
    wordCount > 0 ? (contractionCount / wordCount) * 100 : 0;

  let conjunctionOpeners = 0;
  const openerCounts = new Map<string, number>();
  for (const sentence of sentences) {
    const first = splitWords(sentence)[0]?.toLowerCase() ?? "";
    if (!first) {
      continue;
    }
    if (
      first === "and" ||
      first === "but" ||
      first === "so" ||
      first === "yet"
    ) {
      conjunctionOpeners += 1;
    }
    openerCounts.set(first, (openerCounts.get(first) ?? 0) + 1);
  }
  const conjunctionOpenerRate =
    sentenceCount > 0 ? (conjunctionOpeners / sentenceCount) * 100 : 0;

  const topOpeners = [...openerCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([opener, count]) => ({ opener, count }));

  let oneSentenceParagraphs = 0;
  for (const para of paragraphs) {
    if (splitSentences(para).length === 1) {
      oneSentenceParagraphs += 1;
    }
  }
  const oneSentenceParagraphRate =
    paragraphCount > 0 ? (oneSentenceParagraphs / paragraphCount) * 100 : 0;

  const parentheticalCount = (text.match(/\([^)]{3,120}\)/g) ?? []).length;
  const exclamationPer1k =
    wordCount > 0 ? ((text.match(/!/g) ?? []).length / wordCount) * 1000 : 0;
  const emDashPer1k =
    wordCount > 0 ? ((text.match(/—/g) ?? []).length / wordCount) * 1000 : 0;
  const semicolonPer1k =
    wordCount > 0 ? ((text.match(/;/g) ?? []).length / wordCount) * 1000 : 0;
  const colonPer1k =
    wordCount > 0 ? ((text.match(/:/g) ?? []).length / wordCount) * 1000 : 0;
  const commaPer100 =
    wordCount > 0 ? ((text.match(/,/g) ?? []).length / wordCount) * 100 : 0;

  const concreteAnchorCount = (text.match(CONCRETE_ANCHOR_REGEX) ?? []).length;
  const lowBurstinessVapor =
    sentenceCount >= 4 && burstinessCv < 0.24 && concreteAnchorCount === 0;

  const cvHealth: MetricHealth =
    sentenceCount < 3
      ? "good"
      : burstinessCv < 0.24
        ? "fail"
        : burstinessCv < 0.36 || burstinessCv > 0.85
          ? "warn"
          : "good";

  const wordLenHealth: MetricHealth =
    wordCount < 20
      ? "good"
      : meanWordLength > 5.35
        ? "fail"
        : meanWordLength > 5.1
          ? "warn"
          : "good";

  const ingHealth: MetricHealth =
    trailingIngCount >= 4 ? "fail" : trailingIngCount >= 2 ? "warn" : "good";

  const tripletHealth: MetricHealth =
    tripletCount >= 6 ? "fail" : tripletCount >= 4 ? "warn" : "good";

  const antithesisHealth: MetricHealth =
    antithesisPer1k > 2.5 ? "fail" : antithesisPer1k > 1 ? "warn" : "good";

  const nomHealth: MetricHealth =
    nominalizationPer1k > 55
      ? "fail"
      : nominalizationPer1k > 40
        ? "warn"
        : "good";

  const readings: MetricReading[] = [
    {
      key: "burstinessCv",
      label: "Sentence Burstiness (CV)",
      value: round(burstinessCv, 2),
      unit: "CV",
      aiBaseline: "0.15–0.25",
      humanTarget: "0.40–0.70",
      health: cvHealth,
      note: lowBurstinessVapor
        ? "Low-burstiness vapor: metronomic cadence + zero concrete anchors."
        : "Mix 4–8 word punches beside 22–32 word clauses.",
    },
    {
      key: "meanWordLength",
      label: "Mean Word Length",
      value: round(meanWordLength, 2),
      unit: "chars",
      aiBaseline: "5.20–5.70",
      humanTarget: "4.90–4.95",
      health: wordLenHealth,
      note: "Swap Latinate verbs/nouns for plain Germanic speech.",
    },
    {
      key: "trailingIng",
      label: "Trailing -ing Clauses",
      value: trailingIngCount,
      unit: "clauses",
      aiBaseline: "~9.8 / article",
      humanTarget: "≤ 1 / article",
      health: ingHealth,
      note: "Cut sentence-final commentary tails ('..., highlighting ...').",
    },
    {
      key: "triplets",
      label: "Rule-of-Three Triplets",
      value: tripletCount,
      unit: "triplets",
      aiBaseline: "~20.4 / article",
      humanTarget: "≤ 3–4 / article",
      health: tripletHealth,
      note: "Collapse triplets into 2 concrete items or an asymmetric list.",
    },
    {
      key: "antithesis",
      label: "Corrective Antithesis",
      value: round(antithesisPer1k, 1),
      unit: "/ 1k w",
      aiBaseline: "18×–576× human",
      humanTarget: "≤ 1 / 1k w",
      health: antithesisHealth,
      note: "Delete 'Not X, but Y' disavowals and assert Y directly.",
    },
    {
      key: "nominalizations",
      label: "Nominalizations",
      value: round(nominalizationPer1k, 1),
      unit: "/ 1k w",
      aiBaseline: "1.5×–2.1× human",
      humanTarget: "< 40 / 1k w",
      health: nomHealth,
      note: "Restore finite verbs and named human actors.",
    },
    {
      key: "mtld",
      label: "Lexical Diversity (MTLD)",
      value: round(mtld, 1),
      unit: "MTLD",
      aiBaseline: "+2 SD inflation",
      humanTarget: "70–105 genre band",
      health: mtld > 125 ? "warn" : "good",
      note: "Avoid synonym cycling ('elegant variation'); repeat clear nouns.",
    },
    {
      key: "passive",
      label: "Agentless Passive Voice",
      value: round(agentlessPassivePer1k, 1),
      unit: "/ 1k w",
      aiBaseline: "0.5× human (underused)",
      humanTarget: "Keep natural register",
      health: "good",
      note: "Per Reinhart et al. (PNAS 2025), never ban passive voice outright.",
    },
  ];

  return {
    wordCount,
    sentenceCount,
    paragraphCount,
    meanSentenceLength: round(meanSentenceLength, 1),
    sentenceLengthStdDev: round(sentenceLengthStdDev, 1),
    burstinessCv: round(burstinessCv, 2),
    meanWordLength: round(meanWordLength, 2),
    trailingIngCount,
    trailingIngPer1k: round(trailingIngPer1k, 1),
    tripletCount,
    nominalizationCount,
    nominalizationPer1k: round(nominalizationPer1k, 1),
    mtld,
    agentlessPassiveCount,
    agentlessPassivePer1k: round(agentlessPassivePer1k, 1),
    antithesisCount,
    antithesisPer1k: round(antithesisPer1k, 1),
    contractionRate: round(contractionRate, 2),
    conjunctionOpenerRate: round(conjunctionOpenerRate, 1),
    oneSentenceParagraphRate: round(oneSentenceParagraphRate, 1),
    parentheticalCount,
    exclamationPer1k: round(exclamationPer1k, 1),
    emDashPer1k: round(emDashPer1k, 1),
    semicolonPer1k: round(semicolonPer1k, 1),
    colonPer1k: round(colonPer1k, 1),
    commaPer100: round(commaPer100, 1),
    concreteAnchorCount,
    lowBurstinessVapor,
    sentenceLengths,
    topOpeners,
    readings,
  };
}

function detectStructuralFlags(
  text: string,
  stylo: StylometricMetrics,
  matches: PatternMatch[]
): string[] {
  const flags: string[] = [];
  const paragraphs = text
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const bookends = matches.filter((m) => m.category === "bookend");
  if (bookends.length > 0) {
    flags.push(
      "Tell-it-three-times structure detected (roadmap intro or summary recap ending)."
    );
  }

  if (paragraphs.length >= 4) {
    const paraWordCounts = paragraphs.map((p) => splitWords(p).length);
    const mean =
      paraWordCounts.reduce((a, b) => a + b, 0) / paraWordCounts.length;
    const sd = Math.sqrt(
      paraWordCounts.reduce((a, b) => a + (b - mean) ** 2, 0) /
        paraWordCounts.length
    );
    const paraCv = mean > 0 ? sd / mean : 0;
    if (paraCv < 0.2 && mean > 25) {
      flags.push(
        "Democratic attention allocation: paragraphs are suspiciously equal in length (CV < 0.20). Compress minor points and expand the hardest claim."
      );
    }
  }

  // Detect runs of >= 3 consecutive sentences with similar length (within ±3 words)
  let equalRun = 1;
  for (let i = 1; i < stylo.sentenceLengths.length; i += 1) {
    const prev = stylo.sentenceLengths[i - 1] ?? 0;
    const curr = stylo.sentenceLengths[i] ?? 0;
    if (Math.abs(curr - prev) <= 3) {
      equalRun += 1;
      if (equalRun === 3) {
        flags.push(
          "Metronomic run: 3+ consecutive sentences have nearly identical length."
        );
        break;
      }
    } else {
      equalRun = 1;
    }
  }

  if (stylo.wordCount >= 120 && stylo.concreteAnchorCount === 0) {
    flags.push(
      "Zero concrete anchors (no numbers, dates, citations, file paths, or real metrics). Add unfakeable Layer 0 specifics."
    );
  }

  const tier3Distinct = new Set(
    matches
      .filter((m) => m.tier === "3")
      .map((m) => m.matchedText.toLowerCase())
  );
  if (tier3Distinct.size >= 3) {
    flags.push(
      `Tier 3 boilerplate stacking (${tier3Distinct.size} distinct stock clichés co-occurring).`
    );
  }

  return flags;
}

export function estimateStopSlopRubric(
  stylo: StylometricMetrics,
  matches: PatternMatch[],
  structuralFlags: string[],
  eqSlopOverall: number
): RubricScore {
  const activeMatches = matches.filter((m) => !m.overriddenByVoice);
  const runups = activeMatches.filter(
    (m) =>
      m.category === "staged-runup" ||
      m.category === "bookend" ||
      m.category === "importance-flag"
  ).length;
  const falseAgency = activeMatches.filter(
    (m) => m.category === "false-agency" || m.category === "copula-avoidance"
  ).length;
  const defects = activeMatches.filter((m) => m.tier === "hard-defect").length;
  const sycophancy = activeMatches.filter(
    (m) => m.category === "sycophancy" || m.category === "tradeoff-crutch"
  ).length;

  const directness = Math.max(
    1,
    Math.min(
      10,
      Math.round(10 - runups * 1.6 - falseAgency * 0.9 - defects * 2)
    )
  );

  let rhythm = 8;
  if (stylo.sentenceCount >= 4) {
    if (stylo.burstinessCv < 0.24) {
      rhythm -= 4;
    } else if (stylo.burstinessCv < 0.35) {
      rhythm -= 2;
    } else if (stylo.burstinessCv >= 0.4 && stylo.burstinessCv <= 0.72) {
      rhythm += 1.5;
    }
  }
  rhythm -= Math.min(3, stylo.trailingIngCount * 0.8);
  rhythm -= Math.min(2, Math.max(0, stylo.tripletCount - 3) * 0.6);
  rhythm = Math.max(1, Math.min(10, Math.round(rhythm)));

  let trust = 8;
  if (stylo.wordCount >= 100 && stylo.concreteAnchorCount === 0) {
    trust -= 3;
  } else if (stylo.concreteAnchorCount >= 2) {
    trust += 1;
  }
  trust -= defects * 2.5;
  trust -= sycophancy * 1.2;
  trust = Math.max(1, Math.min(10, Math.round(trust)));

  let authenticity = 9;
  authenticity -= eqSlopOverall / 18;
  authenticity -= structuralFlags.length * 1.1;
  if (stylo.contractionRate > 0.4 || stylo.conjunctionOpenerRate > 5) {
    authenticity += 0.8;
  }
  authenticity = Math.max(1, Math.min(10, Math.round(authenticity)));

  let density = 8.5;
  if (stylo.meanWordLength > 5.3) {
    density -= 2.5;
  } else if (stylo.meanWordLength > 5.1) {
    density -= 1.2;
  }
  density -=
    activeMatches.filter((m) => m.tier === "1B" || m.tier === "3").length * 0.8;
  density = Math.max(1, Math.min(10, Math.round(density)));

  const dimensions: RubricDimension[] = [
    {
      key: "directness",
      label: "Directness",
      score: directness,
      maxScore: 10,
      rationale:
        runups > 0
          ? `${runups} staged run-ups/bookends/importance flags dilute the lead.`
          : "Opens cleanly without throat-clearing or false agency.",
    },
    {
      key: "rhythm",
      label: "Rhythm",
      score: rhythm,
      maxScore: 10,
      rationale: `Burstiness CV ${stylo.burstinessCv} (target 0.40–0.70); ${stylo.trailingIngCount} trailing -ing tails.`,
    },
    {
      key: "trust",
      label: "Trust",
      score: trust,
      maxScore: 10,
      rationale: `${stylo.concreteAnchorCount} concrete anchors; ${defects} hard defects.`,
    },
    {
      key: "authenticity",
      label: "Authenticity",
      score: authenticity,
      maxScore: 10,
      rationale: `EQ-Bench Slop Index ${eqSlopOverall}/100; ${structuralFlags.length} macro-structure flags.`,
    },
    {
      key: "density",
      label: "Density",
      score: density,
      maxScore: 10,
      rationale: `Mean word length ${stylo.meanWordLength} chars (human target ~4.90–4.95).`,
    },
  ];

  const total = dimensions.reduce((acc, d) => acc + d.score, 0);
  return {
    total,
    maxTotal: 50,
    passing: total >= 35,
    threshold: 35,
    dimensions,
  };
}

export function auditText(
  text: string,
  options?: { genre?: GenreId; voice?: VoiceDnaProfile }
): AuditReport {
  const genre: GenreId = options?.genre ?? "articles";
  const matches = scanPatterns(text, genre, options?.voice);
  const stylometrics = computeStylometrics(text, matches);
  const eqBenchSlop = computeEqBenchSlopScore(text, matches);
  const structuralFlags = detectStructuralFlags(text, stylometrics, matches);
  const rubric = estimateStopSlopRubric(
    stylometrics,
    matches,
    structuralFlags,
    eqBenchSlop.overall
  );

  const activeMatches = matches.filter((m) => !m.overriddenByVoice);
  const hardDefects = activeMatches.filter((m) => m.tier === "hard-defect");
  if (stylometrics.lowBurstinessVapor) {
    hardDefects.push({
      ruleId: "defect-low-burstiness-vapor",
      label: "Low-burstiness vapor (CV < 0.24 + zero anchors)",
      tier: "hard-defect",
      category: "defect",
      matchedText: `CV=${stylometrics.burstinessCv}, anchors=0`,
      index: 0,
      endIndex: 0,
      line: 1,
      suggestion:
        "Break metronomic sentence cadence and add at least one concrete verifiable detail.",
    });
  }

  const warnings = activeMatches.filter((m) => m.tier !== "hard-defect");
  const tierCounts: Record<PatternTier, number> = {
    "hard-defect": hardDefects.length,
    "1A": 0,
    "1B": 0,
    "2": 0,
    "3": 0,
    structural: 0,
  };
  for (const m of warnings) {
    tierCounts[m.tier] += 1;
  }

  const passed =
    hardDefects.length === 0 && rubric.passing && eqBenchSlop.overall <= 45;
  const exitCode: 0 | 1 = hardDefects.length > 0 ? 1 : 0;

  let recommendedAction: AuditReport["recommendedAction"] = "ship";
  if (
    structuralFlags.length >= 2 ||
    eqBenchSlop.overall >= 55 ||
    rubric.total < 28
  ) {
    recommendedAction = "recreate";
  } else if (!passed || warnings.length >= 3) {
    recommendedAction = "refactor";
  }

  const summary =
    recommendedAction === "ship"
      ? `Clean draft (${rubric.total}/50 rubric, ${eqBenchSlop.overall}/100 EQ-Bench slop, CV ${stylometrics.burstinessCv}). Ready to ship after read-aloud check.`
      : recommendedAction === "refactor"
        ? `Local flaws detected (${hardDefects.length} hard defects, ${warnings.length} tells, ${rubric.total}/50 rubric). Run surgical Refactor (74% replace / 18% delete / 8% insert).`
        : `Macro-structure is AI-shaped (${structuralFlags.length} structural flags, ${eqBenchSlop.overall}/100 slop, ${rubric.total}/50 rubric). Extract verified facts and Recreate fresh.`;

  return {
    passed,
    exitCode,
    genre,
    hardDefects,
    warnings,
    matches,
    tierCounts,
    stylometrics,
    eqBenchSlop,
    rubric,
    structuralFlags,
    recommendedAction,
    summary,
  };
}
