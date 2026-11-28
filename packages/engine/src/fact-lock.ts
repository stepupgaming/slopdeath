import { splitWords } from "@workspace/engine/stylometrics";
import type {
  FactLockBundle,
  FactLockDiff,
  NumberNounPair,
  SemanticInvariantViolation,
} from "@workspace/engine/types";

const NUMBER_REGEX =
  /(?:\$\d[\d,]*(?:\.\d+)?[kKmMbB]?|\b\d[\d,]*(?:\.\d+)?(?:\s?%|×|x|\s?(?:ms|s|sec|min|hr|hours|days|weeks|months|years|kb|mb|gb|tb|pts?|words?|rows?|tokens?))\b|\b\d+(?:,\d{3})+(?:\.\d+)?\b|\b\d+\.\d+\b)/g;

const NUMBER_NOUN_REGEX =
  /\b(\d[\d,.]*(?:%|×|x|[kKmMbB])?)\s+([a-zA-Z][a-zA-Z0-9_-]{2,20})\b/g;

const NON_NOUN_WORDS = new Set([
  "and",
  "the",
  "for",
  "with",
  "from",
  "into",
  "that",
  "than",
  "over",
  "our",
  "your",
  "their",
  "his",
  "her",
  "its",
  "this",
  "these",
  "those",
  "was",
  "were",
  "are",
  "has",
  "had",
  "have",
  "will",
  "would",
  "could",
  "should",
  "may",
  "might",
  "can",
  "not",
  "but",
  "when",
  "where",
  "which",
  "while",
  "who",
  "all",
  "any",
  "out",
  "off",
  "also",
  "only",
  "still",
  "just",
  "even",
]);

const DATE_REGEX =
  /\b(?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:,\s*\d{4})?|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{4}|\d{4}-\d{2}-\d{2}|(?:19|20)\d{2})\b/g;

const QUOTE_REGEX = /"([^"\n]{6,260})"|“([^”\n]{6,260})”/g;

const URL_REGEX = /https?:\/\/[^\s)\]>]+/g;

const CITATION_REGEX =
  /(?:\([A-Z][A-Za-z-]+(?:\s+et\s+al\.?)?(?:,\s*(?:19|20)\d{2}[a-z]?)\)|arXiv:\d{4}\.\d{4,5}(?:v\d+)?|\[\d{1,3}(?:,\s*\d{1,3})*\])/g;

const MERGE_TOKEN_REGEX =
  /(?:\{\{[^{}\n]+\}\}|\{[a-zA-Z_][a-zA-Z0-9_]*\}|%[sd])/g;

const FILE_LINE_REGEX = /\b[a-zA-Z0-9_./-]+\.[a-z]{1,5}:\d+\b/g;

const ENTITY_REGEX =
  /(?<=[a-z,;(\s])([A-Z][a-z]+(?:\s+[A-Z][a-z0-9]+){1,2}|[A-Z]{2,}(?:-[A-Z0-9]+)*)\b/g;

const HEDGE_REGEX =
  /\b(?:may|might|could|suggests?|appears?\s+to|likely|unlikely|roughly|approximately|around|about|tends?\s+to|risk\s+of|can\s+lead\s+to|in\s+some\s+cases|preliminary|unverified)\b/gi;

const MEASUREMENT_REGEX =
  /\b(?:measured|recorded|scored|reached|dropped|fell|rose|reduced|cut|averaged|found)\s+(?:to\s+|from\s+|by\s+|at\s+)?\d/gi;

const ATTRIBUTION_REGEX =
  /\b(?:claimed|claims|argued|argues|reportedly|allegedly|according\s+to|vendor\s+claims?|self-reports?)\b/gi;

const CRITICISM_NEGATIVE =
  /\b(?:fails?|failed|failure|broken|degrades?|degraded|corrupts?|corrupted|flawed|weak|weaker|worse|worsens?|collapses?|collapsed|unreliable|fragile|cannot|never|not\s+reliable)\b/gi;

const CRITICISM_POSITIVE =
  /\b(?:succeeds?|reliable|robust|strong|flawless|seamless|accurate|solves?|guarantees?|eliminates?\s+all)\b/gi;

function unique(items: string[]): string[] {
  return [...new Set(items.map((item) => item.trim()).filter(Boolean))];
}

function normalizeToken(token: string): string {
  return token.toLowerCase().replace(/\s+/g, " ").trim();
}

export function extractFactLockBundle(text: string): FactLockBundle {
  const numbers = unique(text.match(NUMBER_REGEX) ?? []);

  const numberNounPairs: NumberNounPair[] = [];
  const nnRegex = new RegExp(NUMBER_NOUN_REGEX.source, "g");
  let nnMatch = nnRegex.exec(text);
  while (nnMatch !== null) {
    const num = nnMatch[1] ?? "";
    const noun = (nnMatch[2] ?? "").toLowerCase();
    const isYear = /^(?:19|20)\d{2}$/.test(num);
    if (num && noun && !isYear && !NON_NOUN_WORDS.has(noun)) {
      numberNounPairs.push({ number: num, noun, raw: nnMatch[0] });
    }
    nnMatch = nnRegex.exec(text);
  }

  const dates = unique(text.match(DATE_REGEX) ?? []);

  const quotes: string[] = [];
  const qRegex = new RegExp(QUOTE_REGEX.source, "g");
  let qMatch = qRegex.exec(text);
  while (qMatch !== null) {
    const span = (qMatch[1] ?? qMatch[2] ?? "").trim();
    if (span.length >= 6) {
      quotes.push(span);
    }
    qMatch = qRegex.exec(text);
  }

  const urls = unique(text.match(URL_REGEX) ?? []);
  const citations = unique(text.match(CITATION_REGEX) ?? []);
  const mergeTokens = unique(text.match(MERGE_TOKEN_REGEX) ?? []);
  const fileLines = unique(text.match(FILE_LINE_REGEX) ?? []);

  const rawEntities: string[] = [];
  const eRegex = new RegExp(ENTITY_REGEX.source, "g");
  let eMatch = eRegex.exec(text);
  while (eMatch !== null) {
    const candidate = (eMatch[1] ?? "").trim();
    if (
      candidate.length >= 2 &&
      !["AI", "LLM", "LLMs", "The", "This", "That", "In", "On", "For"].includes(
        candidate
      )
    ) {
      rawEntities.push(candidate);
    }
    eMatch = eRegex.exec(text);
  }
  const entities = unique(rawEntities);

  const hedges = unique(
    (text.match(HEDGE_REGEX) ?? []).map((h) => h.toLowerCase())
  );
  const measurementCount = (text.match(MEASUREMENT_REGEX) ?? []).length;
  const attributionCount = (text.match(ATTRIBUTION_REGEX) ?? []).length;

  return {
    wordCount: splitWords(text).length,
    numbers,
    numberNounPairs,
    dates,
    quotes: unique(quotes),
    urls,
    citations,
    mergeTokens,
    fileLines,
    entities,
    hedges,
    measurementCount,
    attributionCount,
  };
}

export function verifyFactLock(
  originalText: string,
  revisedText: string,
  options?: { maxLengthRatio?: number }
): FactLockDiff {
  const maxLengthRatio = options?.maxLengthRatio ?? 1.25;
  const orig = extractFactLockBundle(originalText);
  const rev = extractFactLockBundle(revisedText);
  const revisedLower = revisedText.toLowerCase();

  const origNumSet = new Set(orig.numbers.map(normalizeToken));
  const revNumSet = new Set(rev.numbers.map(normalizeToken));

  const droppedNumbers = orig.numbers.filter(
    (n) =>
      !(
        revNumSet.has(normalizeToken(n)) ||
        revisedLower.includes(normalizeToken(n))
      )
  );
  const addedNumbers = rev.numbers.filter(
    (n) => !origNumSet.has(normalizeToken(n))
  );

  const droppedDates = orig.dates.filter(
    (d) => !revisedLower.includes(d.toLowerCase())
  );
  const droppedQuotes = orig.quotes.filter((q) => !revisedText.includes(q));
  const droppedUrls = orig.urls.filter((u) => !revisedText.includes(u));
  const droppedCitations = orig.citations.filter(
    (c) => !revisedLower.includes(c.toLowerCase())
  );
  const droppedMergeTokens = orig.mergeTokens.filter(
    (t) => !revisedText.includes(t)
  );
  const droppedEntities = orig.entities.filter(
    (e) => !revisedLower.includes(e.toLowerCase())
  );

  const violations: SemanticInvariantViolation[] = [];

  // Invariant 0: Word count cap (<= 1.25x)
  const lengthRatio =
    orig.wordCount > 0
      ? Math.round((rev.wordCount / orig.wordCount) * 100) / 100
      : 1;
  if (orig.wordCount >= 15 && lengthRatio > maxLengthRatio) {
    violations.push({
      invariant: "word-count-cap",
      severity: "hard",
      message: `Output expanded to ${lengthRatio}× original length (${rev.wordCount} vs ${orig.wordCount} words), exceeding the ${maxLengthRatio}× cap.`,
    });
  }

  // Hard survival checks
  if (droppedMergeTokens.length > 0) {
    violations.push({
      invariant: "merge-token-altered",
      severity: "hard",
      message: `Invariant #5 violated: ${droppedMergeTokens.length} merge token(s) altered or dropped.`,
      details: droppedMergeTokens,
    });
  }

  if (droppedQuotes.length > 0) {
    violations.push({
      invariant: "quote-altered",
      severity: "hard",
      message: `${droppedQuotes.length} verbatim quote(s) altered or removed.`,
      details: droppedQuotes,
    });
  }

  if (
    droppedNumbers.length > 0 ||
    droppedDates.length > 0 ||
    droppedUrls.length > 0 ||
    droppedCitations.length > 0
  ) {
    violations.push({
      invariant: "entity-loss",
      severity: "hard",
      message:
        "Locked quantitative facts, dates, URLs, or citations were dropped.",
      details: [
        ...droppedNumbers.map((n) => `number: ${n}`),
        ...droppedDates.map((d) => `date: ${d}`),
        ...droppedUrls.map((u) => `url: ${u}`),
        ...droppedCitations.map((c) => `citation: ${c}`),
      ],
    });
  }

  if (addedNumbers.length > 0) {
    violations.push({
      invariant: "entity-loss",
      severity: "warn",
      message: `${addedNumbers.length} unverified number(s) introduced during rewrite — confirm no hallucinated metrics.`,
      details: addedNumbers,
    });
  }

  // Invariant #1: Measurement vs attributed claim shift
  if (
    orig.measurementCount > 0 &&
    rev.measurementCount === 0 &&
    rev.attributionCount > orig.attributionCount
  ) {
    violations.push({
      invariant: "measurement-vs-claim",
      severity: "warn",
      message:
        "Invariant #1 warning: direct measurement wording shifted into attributed-claim language.",
    });
  } else if (
    orig.attributionCount > 0 &&
    rev.attributionCount === 0 &&
    rev.measurementCount > orig.measurementCount
  ) {
    violations.push({
      invariant: "measurement-vs-claim",
      severity: "hard",
      message:
        "Invariant #1 violated: an attributed claim was converted into an unqualified direct measurement.",
    });
  }

  // Invariant #2: Never drop the LAST qualifying hedge
  if (orig.hedges.length > 0 && rev.hedges.length === 0) {
    violations.push({
      invariant: "last-hedge-dropped",
      severity: "hard",
      message: `Invariant #2 violated: all epistemic hedges were stripped (original had: ${orig.hedges.slice(0, 4).join(", ")}). Strip stacked hedges, never the last honest hedge.`,
      details: orig.hedges,
    });
  }

  // Invariant #3: Never invert criticism
  const origNeg = (originalText.match(CRITICISM_NEGATIVE) ?? []).length;
  const revNeg = (revisedText.match(CRITICISM_NEGATIVE) ?? []).length;
  const origPos = (originalText.match(CRITICISM_POSITIVE) ?? []).length;
  const revPos = (revisedText.match(CRITICISM_POSITIVE) ?? []).length;
  if (origNeg >= 2 && revNeg === 0 && revPos > origPos) {
    violations.push({
      invariant: "criticism-inverted",
      severity: "hard",
      message:
        "Invariant #3 violated: critical/negative findings in the source appear softened or inverted into positive claims.",
    });
  }

  // Invariant #4: Never move numbers across nouns
  const detachedPairs: string[] = [];
  for (const pair of orig.numberNounPairs) {
    const revHasPair = rev.numberNounPairs.some(
      (rp) =>
        rp.number === pair.number &&
        (rp.noun === pair.noun ||
          rp.noun.startsWith(pair.noun.slice(0, 4)) ||
          pair.noun.startsWith(rp.noun.slice(0, 4)))
    );
    const revHasNumberElsewhere = revisedText.includes(pair.number);
    if (revHasNumberElsewhere && !revHasPair) {
      const idx = revisedLower.indexOf(pair.number.toLowerCase());
      const nearby = revisedLower.slice(Math.max(0, idx - 35), idx + 45);
      if (!nearby.includes(pair.noun.slice(0, 4))) {
        detachedPairs.push(pair.raw);
      }
    }
  }
  if (detachedPairs.length > 0) {
    violations.push({
      invariant: "number-noun-detached",
      severity: "hard",
      message:
        "Invariant #4 violated: a locked number appears detached from its original measured noun.",
      details: detachedPairs,
    });
  }

  const hasHard = violations.some((v) => v.severity === "hard");

  return {
    passed: !hasHard,
    exitCode: hasHard ? 1 : 0,
    originalWordCount: orig.wordCount,
    revisedWordCount: rev.wordCount,
    lengthRatio,
    maxLengthRatio,
    droppedNumbers,
    addedNumbers,
    droppedDates,
    droppedQuotes,
    droppedUrls,
    droppedCitations,
    droppedMergeTokens,
    droppedEntities,
    violations,
  };
}
