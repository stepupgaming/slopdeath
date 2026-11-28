export type GenreId =
  | "scripts"
  | "articles"
  | "replies"
  | "comments"
  | "copy"
  | "fiction";

export type DeploymentTier = 1 | 2 | 3;

export type RewriteMode = "audit" | "refactor" | "recreate" | "calibrate";

export type PatternTier =
  | "hard-defect"
  | "1A"
  | "1B"
  | "2"
  | "3"
  | "structural";

export type MetricHealth = "good" | "warn" | "fail";

export interface PatternRule {
  category:
    | "defect"
    | "antithesis"
    | "staged-runup"
    | "importance-flag"
    | "tradeoff-crutch"
    | "false-agency"
    | "trailing-ing"
    | "copula-avoidance"
    | "latinate"
    | "bookend"
    | "sycophancy"
    | "fiction-cliche"
    | "lexical-1a"
    | "clarity-1b"
    | "boilerplate-3";
  flags?: string;
  genres?: GenreId[];
  id: string;
  label: string;
  overridableByVoice?: string;
  pattern: string;
  suggestion: string;
  tier: PatternTier;
  weight: number;
}

export interface PatternMatch {
  category: PatternRule["category"];
  endIndex: number;
  index: number;
  label: string;
  line: number;
  matchedText: string;
  overriddenByVoice?: boolean;
  ruleId: string;
  suggestion: string;
  tier: PatternTier;
}

export interface MetricReading {
  aiBaseline: string;
  health: MetricHealth;
  humanTarget: string;
  key: string;
  label: string;
  note: string;
  unit: string;
  value: number;
}

export interface StylometricMetrics {
  agentlessPassiveCount: number;
  agentlessPassivePer1k: number;
  antithesisCount: number;
  antithesisPer1k: number;
  burstinessCv: number;
  colonPer1k: number;
  commaPer100: number;
  concreteAnchorCount: number;
  conjunctionOpenerRate: number;
  contractionRate: number;
  emDashPer1k: number;
  exclamationPer1k: number;
  lowBurstinessVapor: boolean;
  meanSentenceLength: number;
  meanWordLength: number;
  mtld: number;
  nominalizationCount: number;
  nominalizationPer1k: number;
  oneSentenceParagraphRate: number;
  paragraphCount: number;
  parentheticalCount: number;
  readings: MetricReading[];
  semicolonPer1k: number;
  sentenceCount: number;
  sentenceLengthStdDev: number;
  sentenceLengths: number[];
  topOpeners: Array<{ opener: string; count: number }>;
  trailingIngCount: number;
  trailingIngPer1k: number;
  tripletCount: number;
  wordCount: number;
}

export interface EqBenchSlopBreakdown {
  antithesisScore: number;
  flaggedTrigrams: string[];
  overall: number;
  overusedWordsScore: number;
  trigramScore: number;
}

export interface RubricDimension {
  key: "directness" | "rhythm" | "trust" | "authenticity" | "density";
  label: string;
  maxScore: 10;
  rationale: string;
  score: number;
}

export interface RubricScore {
  dimensions: RubricDimension[];
  maxTotal: 50;
  passing: boolean;
  threshold: 35;
  total: number;
}

export interface AuditReport {
  eqBenchSlop: EqBenchSlopBreakdown;
  exitCode: 0 | 1;
  genre: GenreId;
  hardDefects: PatternMatch[];
  matches: PatternMatch[];
  passed: boolean;
  recommendedAction: "ship" | "refactor" | "recreate";
  rubric: RubricScore;
  structuralFlags: string[];
  stylometrics: StylometricMetrics;
  summary: string;
  tierCounts: Record<PatternTier, number>;
  warnings: PatternMatch[];
}

export interface NumberNounPair {
  noun: string;
  number: string;
  raw: string;
}

export interface FactLockBundle {
  attributionCount: number;
  citations: string[];
  dates: string[];
  entities: string[];
  fileLines: string[];
  hedges: string[];
  measurementCount: number;
  mergeTokens: string[];
  numberNounPairs: NumberNounPair[];
  numbers: string[];
  quotes: string[];
  urls: string[];
  wordCount: number;
}

export interface SemanticInvariantViolation {
  details?: string[];
  invariant:
    | "measurement-vs-claim"
    | "last-hedge-dropped"
    | "criticism-inverted"
    | "number-noun-detached"
    | "merge-token-altered"
    | "word-count-cap"
    | "entity-loss"
    | "quote-altered";
  message: string;
  severity: "hard" | "warn";
}

export interface FactLockDiff {
  addedNumbers: string[];
  droppedCitations: string[];
  droppedDates: string[];
  droppedEntities: string[];
  droppedMergeTokens: string[];
  droppedNumbers: string[];
  droppedQuotes: string[];
  droppedUrls: string[];
  exitCode: 0 | 1;
  lengthRatio: number;
  maxLengthRatio: number;
  originalWordCount: number;
  passed: boolean;
  revisedWordCount: number;
  violations: SemanticInvariantViolation[];
}

export interface GenrePlaybook {
  checklist: string[];
  doList: string[];
  dominantRiskVector: string;
  dontList: string[];
  hardRules: string[];
  id: GenreId;
  layerEmphasis: string;
  mandatoryHumanInput: string;
  maxWordsPerSentence: number;
  name: string;
  preferredOpeners: string[];
  primaryFailureMode: string;
  sampleBad: string;
  sampleGood: string;
  shortName: string;
  tagline: string;
  targetBurstiness: [number, number];
  targetCadence: string;
  targetWordLength: [number, number];
}

export interface VoiceTraitSliders {
  bulletTolerance: number; // 0 (prose-only) - 10 (structured bullets)
  contractionUse: number; // 0 (none) - 10 (heavy contractions)
  directness: number; // 1 (exploratory) - 10 (blunt/claim-first)
  emDashTolerance: number; // 0 (avoid) - 10 (signature habit)
  evidenceFirst: boolean;
  formality: number; // 1 (casual chat) - 10 (formal publication)
  humorDryness: number; // 0 (serious) - 10 (dry wit/asides)
  rhythmPunch: number; // 1 (flowing long clauses) - 10 (staccato/high-CV)
  skepticism: number; // 1 (diplomatic) - 10 (sharp/contrarian)
  warmth: number; // 1 (dry/clinical) - 10 (warm/conversational)
}

export interface TasteTestPair {
  dimension: keyof VoiceTraitSliders | "stance" | "structure";
  id: string;
  optionA: {
    label: string;
    text: string;
    traits: Partial<VoiceTraitSliders>;
    hypothesis: string;
  };
  optionB: {
    label: string;
    text: string;
    traits: Partial<VoiceTraitSliders>;
    hypothesis: string;
  };
  promptContext: string;
  topic: string;
}

export interface MicroPromptItem {
  id: string;
  placeholder: string;
  prompt: string;
  targetGenre: GenreId;
  title: string;
}

export interface EditDeltaRecord {
  addedWords: string[];
  deltaBurstiness: number;
  deltaContractionRate: number;
  deltaEmDashPer1k: number;
  deltaWordLength: number;
  genre: GenreId;
  id: string;
  inferredRule: string;
  removedWords: string[];
  timestamp: string;
}

export interface VoiceConflictOverride {
  active: boolean;
  reason: string;
  ruleId: string;
}

export interface VoiceDnaProfile {
  analogyDomains: string[];
  archetype: string;
  bannedPersonalTics: string[];
  behavioralHypotheses: string[];
  conflictOverrides: VoiceConflictOverride[];
  corpusSamples: Array<{
    id: string;
    title: string;
    genre: GenreId;
    text: string;
  }>;
  createdAt: string;
  editHistory: EditDeltaRecord[];
  id: string;
  maturity: "cold-start" | "forging" | "calibrated";
  microPromptSamples: Array<{ promptId: string; text: string }>;
  name: string;
  petConnectives: string[];
  protectedPermissions: string[];
  quantitativeFingerprint: {
    sampleCount: number;
    totalWords: number;
    meanSentenceLength: number;
    burstinessCv: number;
    meanWordLength: number;
    oneSentenceParagraphRate: number;
    contractionRate: number;
    commaPer100: number;
    emDashPer1k: number;
    semicolonPer1k: number;
    colonPer1k: number;
    exclamationPer1k: number;
    topOpeners: string[];
  };
  sliders: VoiceTraitSliders;
  summary: string;
  tastePicks: Record<string, "A" | "B">;
  updatedAt: string;
}

export interface SlopTrackerEntry {
  count: number;
  docIds: string[];
  flagged: boolean;
  key: string;
  kind: "name" | "hook" | "metaphor" | "replacement-tic";
  lastSeen: string;
}

export interface SlopTrackerState {
  documentsProcessed: number;
  entries: SlopTrackerEntry[];
}

export interface EpistemicPacket {
  audience: string;
  concreteProof: string;
  deadEndOrCaveat: string;
  rawNotes: string;
  stakes: string;
  thesis: string;
}

export interface PromptPacket {
  activeOverrides: string[];
  genre: GenreId;
  mode: RewriteMode;
  passSequence: Array<{ pass: number; name: string; instructions: string }>;
  systemPrompt: string;
  tier: DeploymentTier;
  userPrompt: string;
  verbalizedSamplingPrompt: string;
  watermarkWarnings: string[];
}

export type LlmProviderId =
  | "openai"
  | "anthropic"
  | "gemini"
  | "openai-compatible";

export interface LocalSamplerPreset {
  dryAllowedLength: number;
  dryBase: number;
  dryMultiplier: number;
  enableAntislopSampler: boolean;
  minP: number;
  temperature: number;
  topK: number;
  xtcProbability: number;
  xtcThreshold: number;
}

export interface LlmProviderConfig {
  apiKey: string;
  baseUrl?: string;
  localSampler: LocalSamplerPreset;
  model: string;
  provider: LlmProviderId;
  proxyEndpoint?: string;
  sourceDraftOrigin?:
    | "human"
    | "claude"
    | "gemini"
    | "openai"
    | "local"
    | "unknown";
  tier: DeploymentTier;
}

export interface WatermarkHygieneWarning {
  code: string;
  message: string;
  severity: "warn" | "critical";
}

export interface BestOfNCandidate {
  audit: AuditReport;
  compositeScore: number;
  disqualifiedReason?: string;
  factDiff: FactLockDiff;
  index: number;
  text: string;
}

export interface BestOfNResult {
  candidates: BestOfNCandidate[];
  warnings: WatermarkHygieneWarning[];
  winner: BestOfNCandidate | null;
}
