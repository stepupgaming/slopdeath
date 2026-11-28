export {
  extractFactLockBundle,
  verifyFactLock,
} from "@workspace/engine/fact-lock";
export {
  detectGenreHeuristic,
  GENRE_LIST,
  GENRE_PLAYBOOKS,
} from "@workspace/engine/genres";
export {
  checkWatermarkHygiene,
  DEFAULT_LOCAL_SAMPLER_PRESET,
  runHybridRewrite,
  scoreCandidate,
} from "@workspace/engine/llm";
export {
  AI_OVERUSED_WORDS,
  AI_SLOP_TRIGRAMS,
  computeEqBenchSlopScore,
  PATTERN_RULES,
  scanPatterns,
} from "@workspace/engine/patterns";
export { buildPromptPacket } from "@workspace/engine/prompts";
export {
  auditText,
  computeMtld,
  computeStylometrics,
  estimateStopSlopRubric,
  splitSentences,
  splitWords,
} from "@workspace/engine/stylometrics";
export {
  createSlopTrackerState,
  getBoltzmannAvoidanceList,
  trackDocumentInSlopTracker,
} from "@workspace/engine/tracker";
export type * from "@workspace/engine/types";
export {
  applyTasteTestPicks,
  calibrateVoiceFromTexts,
  createColdStartVoice,
  learnFromEditDelta,
  renderVoiceDnaMarkdown,
  resolveVoiceConflicts,
  TASTE_TEST_PAIRS,
  VOICE_ARCHETYPES,
  VOICE_MICRO_PROMPTS,
} from "@workspace/engine/voice-forge";
