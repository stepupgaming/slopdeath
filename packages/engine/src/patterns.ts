import type {
  EqBenchSlopBreakdown,
  GenreId,
  PatternMatch,
  PatternRule,
  VoiceDnaProfile,
} from "@workspace/engine/types";

export const PATTERN_RULES: PatternRule[] = [
  // Hard defects (Exit Code 1)
  {
    id: "defect-chatbot-preamble",
    label: "Leftover chatbot preamble/wrapper",
    tier: "hard-defect",
    category: "defect",
    pattern:
      "^(?:sure[,!]|certainly[,!]|of course[,!]|absolutely[,!]|great question[!.]|here(?:'s| is) (?:a |the |your )?(?:revised|humanized|updated|draft|rewritten|polished)|i(?:'d| would) be happy to|as an ai(?: language model)?)",
    flags: "gim",
    weight: 10,
    suggestion:
      "Strip conversational wrapper completely; start directly with the content.",
  },
  {
    id: "defect-chatbot-outro",
    label: "Leftover chatbot sign-off",
    tier: "hard-defect",
    category: "defect",
    pattern:
      "(?:hope this helps[!.]|let me know if you(?:'d| would) like me to (?:adjust|tweak|expand|refine)|feel free to ask if you need)",
    flags: "gi",
    weight: 10,
    suggestion: "Delete AI assistant closing chatter.",
  },
  {
    id: "defect-unfilled-placeholder",
    label: "Unfilled template placeholder",
    tier: "hard-defect",
    category: "defect",
    pattern:
      "\\[(?:insert [^\\]]+|todo|tbd|your [a-z ]+|company name|date|link|metric|name here|placeholder)\\]",
    flags: "gi",
    weight: 10,
    suggestion:
      "Replace placeholder with a verified concrete fact or delete the span.",
  },
  {
    id: "defect-ai-utm-link",
    label: "AI tracking UTM parameter left in URL",
    tier: "hard-defect",
    category: "defect",
    pattern: "utm_source=(?:chatgpt\\.com|claude|perplexity|openai)",
    flags: "gi",
    weight: 10,
    suggestion: "Strip AI referral query parameters from links.",
  },
  {
    id: "defect-unanchored-multiplier",
    label: "Unanchored multiplier claim (reg-unanchored-multiplier)",
    tier: "hard-defect",
    category: "defect",
    pattern:
      "\\b(?:\\d+(?:\\.\\d+)?\\s?[x×]\\s+(?:faster|better|cheaper|higher|more|quicker|stronger)|(?:up to\\s+)?\\d{2,3}%\\s+(?:faster|more efficient|productivity|boost|increase))\\b",
    flags: "gi",
    weight: 8,
    suggestion:
      "Pair every multiplier with a real before/after baseline and workload (e.g., 'from 18s to 1.8s on 10M rows').",
  },

  // 2026 Syntactic & Rhetorical Frames (Primary durable tells)
  {
    id: "frame-corrective-antithesis",
    label: "Corrective antithesis ('not X, but Y')",
    tier: "2",
    category: "antithesis",
    pattern:
      "\\b(?:it(?:'s| is) not (?:just |merely |simply |about )?[^.,;\\n]{2,55}(?:—|--|,)?\\s*(?:it(?:'s| is)|but)|not (?:just|merely|simply) [^.,;\\n]{2,45},\\s*but(?: also)?|rather than merely [^.,;\\n]{2,45},|less (?:about )?[a-z]+(?: [a-z]+)?,\\s*more (?:about )?[a-z]+)",
    flags: "gi",
    weight: 5,
    suggestion: "Delete the negative disavowal and state Y directly.",
  },
  {
    id: "frame-staged-runup",
    label: "Staged run-up / faux-insight opener",
    tier: "2",
    category: "staged-runup",
    pattern:
      "\\b(?:here(?:'s| is) the (?:thing|truth|catch|kicker|reality|secret|part)|here(?:'s| is) why|the truth is|what nobody tells you|plot twist|let(?:'s| us) (?:unpack|dive in|dive into|break this down)|spoiler alert)\\s*[:—,-]?",
    flags: "gi",
    weight: 4,
    suggestion: "Cut the theatrical ramp-up and start with the claim itself.",
  },
  {
    id: "frame-importance-flag",
    label: "Self-announcing importance flagging",
    tier: "2",
    category: "importance-flag",
    pattern:
      "\\b(?:this (?:distinction |shift |change )?matters because|cannot be overstated|stands as a testament|underscores the (?:enduring |growing |critical )?(?:importance|significance|need)|highlights the (?:crucial|vital|pivotal) role)\\b",
    flags: "gi",
    weight: 4,
    suggestion:
      "Show the consequence with concrete stakes instead of announcing that it matters.",
  },
  {
    id: "frame-tradeoff-avoidance",
    label: "Tradeoff-avoidance crutch",
    tier: "2",
    category: "tradeoff-crutch",
    pattern:
      "\\b(?:without sacrificing|without compromising|best of both worlds|seamlessly blending|striking the (?:perfect|delicate) balance)\\b",
    flags: "gi",
    weight: 4,
    suggestion:
      "Name the real tradeoff you accepted instead of claiming zero downside.",
  },
  {
    id: "frame-false-agency",
    label: "False agency (inanimate subject acting like a person)",
    tier: "2",
    category: "false-agency",
    pattern:
      "\\bthe (?:decision|architecture|landscape|ecosystem|framework|approach|shift|data|platform|solution) (?:emerged|demands|speaks|invites|empowers|unlocks|drives|promises|delivers)\\b",
    flags: "gi",
    weight: 4,
    suggestion:
      "Name the actual human or system actor and use a concrete verb.",
  },
  {
    id: "frame-trailing-ing",
    label: "Trailing present-participial -ing commentary clause",
    tier: "2",
    category: "trailing-ing",
    pattern:
      ",\\s+(?:highlighting|underscoring|ensuring|demonstrating|fostering|paving the way|reflecting|signaling|enabling|allowing|creating|making it|ultimately leading|leaving readers|offering a|providing a)\\b[^.!?\\n]{4,90}[.!?]",
    flags: "gi",
    weight: 4,
    suggestion:
      "Delete the commentary tail or split into a crisp finite-verb sentence.",
  },
  {
    id: "frame-copula-avoidance",
    label: "Copula avoidance (evading plain 'is/are/has')",
    tier: "1B",
    category: "copula-avoidance",
    pattern:
      "\\b(?:serves as a|stands as a|acts as a|boasts a|represents a key)\\b",
    flags: "gi",
    weight: 2,
    suggestion: "Replace with plain 'is', 'are', or 'has'.",
  },
  {
    id: "frame-summary-bookend",
    label: "Tell-it-three-times roadmap or recap ending",
    tier: "structural",
    category: "bookend",
    pattern:
      "\\b(?:in this (?:guide|article|post|essay|piece), we (?:will |'ll )?(?:explore|examine|cover|walk through)|in conclusion,|to summarize,|in summary,|all in all,|ultimately, it comes down to|at its core,)\\b",
    flags: "gi",
    weight: 5,
    suggestion:
      "Delete roadmap intros and summary recaps; start at the problem and end on a concrete detail or implication.",
  },
  {
    id: "frame-sycophancy-workplace",
    label: "Scripted workplace / social sycophancy",
    tier: "2",
    category: "sycophancy",
    pattern:
      "\\b(?:i hope this (?:email|message|note) finds you well|let me know if you have any questions!|great point!|you(?:'re| are) (?:totally |absolutely )?right to point that out|i (?:completely )?share your frustration|thank you for raising this important|what do you think\\?\\s*$|saying the quiet part out loud|with (?:his|her|their) full chest)\\b",
    flags: "gim",
    weight: 4,
    suggestion:
      "Lead directly with your actual answer or narrow point; skip performative warmth.",
    genres: ["replies", "comments"],
  },
  {
    id: "frame-script-cliche-hook",
    label: "Cliché YouTube / podcast opener",
    tier: "2",
    category: "staged-runup",
    pattern:
      "\\b(?:have you ever wondered|in today(?:'s|s) (?:video|episode)|what if i told you|welcome back to the channel|now, let(?:'s| us) move on to|there are pros and cons to both)\\b",
    flags: "gi",
    weight: 5,
    suggestion:
      "Delete everything before the first concrete fact, number, or contrarian hook (<15s aloud).",
    genres: ["scripts"],
  },
  {
    id: "frame-fiction-somatic",
    label: "Fiction somatic cliché (compulsive 'show don't tell')",
    tier: "2",
    category: "fiction-cliche",
    pattern:
      "\\b(?:breath (?:he|she|they|i) didn(?:'t| not) know (?:he|she|they|i) (?:was|were) holding|chest tightened|cold sweat|white knuckles|heart hammered against|shiver (?:ran )?down (?:his|her|their|my) spine|eyes widened in|let out a shaky breath|ozone and rain)\\b",
    flags: "gi",
    weight: 5,
    suggestion:
      "Mix plain emotion naming with specific behavioral detail instead of stock body tics.",
    genres: ["fiction"],
  },
  {
    id: "frame-fiction-attractor-name",
    label: "LLM fiction attractor character name",
    tier: "2",
    category: "fiction-cliche",
    pattern:
      "\\b(?:Elara|Kael|Elias|Lyra|Aria Vance|Marcus Thorne|Seraphina|Aurelia|Kaelen)\\b",
    flags: "g",
    weight: 5,
    suggestion:
      "Replace attractor name using SlopTracker / ordinary grounded names.",
    genres: ["fiction"],
  },

  // Tier 1A: Provenance frequency markers (high AI over-representation)
  {
    id: "tier1a-delve",
    label: "Tier 1A provenance word: delve",
    tier: "1A",
    category: "lexical-1a",
    pattern: "\\bdelv(?:e|es|ed|ing)\\b",
    flags: "gi",
    weight: 3,
    suggestion: "Use 'look at', 'dig into', or cut.",
  },
  {
    id: "tier1a-tapestry",
    label: "Tier 1A provenance word: tapestry",
    tier: "1A",
    category: "lexical-1a",
    pattern: "\\btapestry\\b",
    flags: "gi",
    weight: 3,
    suggestion: "Name the actual mix of parts instead of 'tapestry'.",
  },
  {
    id: "tier1a-underscores",
    label: "Tier 1A provenance word: underscores",
    tier: "1A",
    category: "lexical-1a",
    pattern: "\\bunderscor(?:e|es|ed|ing)\\b",
    flags: "gi",
    weight: 3,
    suggestion: "Use 'shows', 'proves', or state the fact directly.",
  },
  {
    id: "tier1a-showcasing",
    label: "Tier 1A provenance word: showcasing",
    tier: "1A",
    category: "lexical-1a",
    pattern: "\\bshowcas(?:e|es|ed|ing)\\b",
    flags: "gi",
    weight: 3,
    suggestion: "Use 'showing' or describe the concrete example.",
  },
  {
    id: "tier1a-meticulous-intricate",
    label:
      "Tier 1A provenance adjectives: meticulous / intricate / multifaceted",
    tier: "1A",
    category: "lexical-1a",
    pattern:
      "\\b(?:meticulous(?:ly)?|intricate(?:ly)?|multifaceted|nuanced|paramount|pivotal|vibrant|groundbreaking|transformative|holistic|seamless(?:ly)?)\\b",
    flags: "gi",
    weight: 2.5,
    suggestion: "Replace abstract praise with one verifiable concrete detail.",
  },
  {
    id: "tier1a-foster-realm-beacon",
    label: "Tier 1A provenance words: foster / realm / beacon / synergy",
    tier: "1A",
    category: "lexical-1a",
    pattern:
      "\\b(?:foster(?:s|ed|ing)?|in the realm of|beacon of|synerg(?:y|ies)|testament to|ever-evolving|evolving landscape)\\b",
    flags: "gi",
    weight: 3,
    suggestion: "Replace inflated metaphor with plain Germanic wording.",
  },
  {
    id: "tier1a-latinate-verbs",
    label:
      "Latinate verb inflation (utilize / commence / facilitate / leverage)",
    tier: "1A",
    category: "latinate",
    pattern:
      "\\b(?:utiliz(?:e|es|ed|ing)|commenc(?:e|es|ed|ing)|facilitat(?:e|es|ed|ing)|leverag(?:e|es|ed|ing)|streamlin(?:e|es|ed|ing)|elevat(?:e|es|ed|ing)|ameliorat(?:e|es|ed|ing))\\b",
    flags: "gi",
    weight: 2,
    suggestion: "Use plain verbs: use, start, help, speed up, improve.",
  },

  // Tier 1B: Clarity/wordiness edits (weighted lower to avoid false AI attribution)
  {
    id: "tier1b-wordy-filler",
    label: "Tier 1B clarity filler",
    tier: "1B",
    category: "clarity-1b",
    pattern:
      "\\b(?:in order to|due to the fact that|it is worth noting that|needless to say|at the end of the day|a wide range of|plays a (?:crucial|key|vital) role|in today(?:'s|s) (?:fast-paced|modern|digital) world)\\b",
    flags: "gi",
    weight: 1.2,
    suggestion:
      "Tighten for clarity (clarity edit, not standalone proof of AI).",
  },

  // Tier 3: Multi-word boilerplate (high weight when >= 3 stack)
  {
    id: "tier3-boilerplate",
    label: "Tier 3 boilerplate phrase",
    tier: "3",
    category: "boilerplate-3",
    pattern:
      "\\b(?:navigate the complexities|unlock the full potential|bridge the gap between|game-?changer|double-edged sword|paradigm shift|push the boundaries|a testament to|only time will tell|remains to be seen|in a world where|when it comes to)\\b",
    flags: "gi",
    weight: 2.5,
    suggestion: "Delete stock boilerplate; write the concrete mechanism.",
  },
  {
    id: "voice-em-dash-cluster",
    label: "Heavy em-dash usage",
    tier: "1B",
    category: "clarity-1b",
    pattern: "—",
    flags: "g",
    weight: 0.4,
    suggestion:
      "Vary punctuation with commas, periods, or parentheses unless em dashes are part of your Voice DNA.",
    overridableByVoice: "emDashTolerance",
  },
];

export const AI_SLOP_TRIGRAMS: string[] = [
  "in today's world",
  "it is important",
  "plays a crucial",
  "a wide range",
  "when it comes",
  "at its core",
  "on the other",
  "the other hand",
  "in the realm",
  "as a result",
  "more than just",
  "not just a",
  "not merely a",
  "it's not just",
  "stands as a",
  "serves as a",
  "paving the way",
  "in a world",
  "it is worth",
  "worth noting that",
  "the landscape of",
  "a testament to",
  "without sacrificing the",
  "the power of",
  "take it to",
  "the next level",
  "navigate the complexities",
  "ever evolving landscape",
  "here is why",
  "here's the thing",
];

export const AI_OVERUSED_WORDS: Set<string> = new Set([
  "delve",
  "delves",
  "delving",
  "tapestry",
  "underscores",
  "underscore",
  "underscoring",
  "showcasing",
  "showcase",
  "meticulous",
  "meticulously",
  "intricate",
  "multifaceted",
  "nuanced",
  "paramount",
  "pivotal",
  "vibrant",
  "seamless",
  "seamlessly",
  "holistic",
  "groundbreaking",
  "transformative",
  "foster",
  "fostering",
  "realm",
  "testament",
  "beacon",
  "synergy",
  "utilize",
  "utilizing",
  "leverage",
  "leveraging",
  "streamline",
  "elevate",
  "unlock",
  "empower",
  "landscape",
  "ecosystem",
  "comprehensive",
  "robust",
  "furthermore",
  "moreover",
  "consequently",
  "ultimately",
]);

function hasNearbyBaseline(
  text: string,
  index: number,
  endIndex: number
): boolean {
  const windowStart = Math.max(0, index - 80);
  const windowEnd = Math.min(text.length, endIndex + 100);
  const snippet = text.slice(windowStart, windowEnd);
  return /\b(?:from\s+\d|to\s+\d|vs\.?|versus|compared\s+to|baseline|down\s+from|up\s+from|on\s+\d|benchmarked|measured)\b/i.test(
    snippet
  );
}

function getLineNumber(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index; i += 1) {
    if (text[i] === "\n") {
      line += 1;
    }
  }
  return line;
}

export function scanPatterns(
  text: string,
  genre?: GenreId,
  voice?: VoiceDnaProfile
): PatternMatch[] {
  const matches: PatternMatch[] = [];
  const activeVoiceOverrides = new Set(
    (voice?.conflictOverrides ?? [])
      .filter((o) => o.active)
      .map((o) => o.ruleId)
  );

  for (const rule of PATTERN_RULES) {
    if (rule.genres && genre && !rule.genres.includes(genre)) {
      continue;
    }

    const regex = new RegExp(rule.pattern, rule.flags ?? "gi");
    let found = regex.exec(text);
    while (found !== null) {
      const matchedText = found[0];
      const index = found.index;
      const endIndex = index + matchedText.length;

      if (
        rule.id === "defect-unanchored-multiplier" &&
        hasNearbyBaseline(text, index, endIndex)
      ) {
        found = regex.exec(text);
        continue;
      }

      const overriddenByVoice =
        activeVoiceOverrides.has(rule.id) ||
        (rule.overridableByVoice === "emDashTolerance" &&
          (voice?.sliders.emDashTolerance ?? 0) >= 6);

      matches.push({
        ruleId: rule.id,
        label: rule.label,
        tier: rule.tier,
        category: rule.category,
        matchedText,
        index,
        endIndex,
        line: getLineNumber(text, index),
        suggestion: rule.suggestion,
        overriddenByVoice,
      });

      if (matchedText.length === 0) {
        regex.lastIndex += 1;
      }
      found = regex.exec(text);
    }
  }

  return matches.sort((a, b) => a.index - b.index);
}

export function computeEqBenchSlopScore(
  text: string,
  matches: PatternMatch[]
): EqBenchSlopBreakdown {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9'\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0);
  const wordCount = Math.max(words.length, 1);

  let overusedCount = 0;
  for (const word of words) {
    if (AI_OVERUSED_WORDS.has(word)) {
      overusedCount += 1;
    }
  }

  const antithesisCount = matches.filter(
    (m) => m.category === "antithesis" && !m.overriddenByVoice
  ).length;

  const normalized = words.join(" ");
  const flaggedTrigrams: string[] = [];
  let trigramHits = 0;
  for (const trigram of AI_SLOP_TRIGRAMS) {
    let pos = normalized.indexOf(trigram);
    let hit = false;
    while (pos !== -1) {
      trigramHits += 1;
      hit = true;
      pos = normalized.indexOf(trigram, pos + trigram.length);
    }
    if (hit) {
      flaggedTrigrams.push(trigram);
    }
  }

  // Per 1,000 words scaled to 0-100 bands
  const overusedPer1k = (overusedCount / wordCount) * 1000;
  const antithesisPer1k = (antithesisCount / wordCount) * 1000;
  const trigramPer1k = (trigramHits / wordCount) * 1000;

  const overusedWordsScore = Math.min(100, Math.round(overusedPer1k * 4.5));
  const antithesisScore = Math.min(100, Math.round(antithesisPer1k * 18));
  const trigramScore = Math.min(100, Math.round(trigramPer1k * 8));

  // EQ-Bench weighting: 60% words + 25% antithesis + 15% trigrams
  const overall = Math.round(
    overusedWordsScore * 0.6 + antithesisScore * 0.25 + trigramScore * 0.15
  );

  return {
    overall,
    overusedWordsScore,
    antithesisScore,
    trigramScore,
    flaggedTrigrams,
  };
}
