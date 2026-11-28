"use client";

import {
  applyTasteTestPicks,
  calibrateVoiceFromTexts,
  createColdStartVoice,
  createSlopTrackerState,
  DEFAULT_LOCAL_SAMPLER_PRESET,
  type DeploymentTier,
  type EpistemicPacket,
  GENRE_PLAYBOOKS,
  type GenreId,
  type LlmProviderConfig,
  learnFromEditDelta,
  type RewriteMode,
  resolveVoiceConflicts,
  type SlopTrackerState,
  trackDocumentInSlopTracker,
  type VoiceDnaProfile,
  type VoiceTraitSliders,
} from "@workspace/engine";
import { create } from "zustand";
import { persist } from "zustand/middleware";

const DEFAULT_DRAFT = `In today's fast-paced digital landscape, remote teams must navigate the complexities of async communication. Daily standups serve as a pivotal mechanism for fostering alignment, empowering teams to ship faster without sacrificing clarity. It's not just about status updates—it's about unlocking seamless collaboration. In March 2026, our 14-person team cut meeting time from 11 hours to 3 hours a week, which likely saved everyone's sanity. Ultimately, rethinking meetings stands as a testament to intentional culture. [Insert Quote]`;

const DEFAULT_REVISED = `Our 14-person team used to spend 11 hours a week in status meetings. Half the room answered Slack on mute while waiting to read a Jira ticket out loud. In March 2026 we killed every recurring standup except Monday planning and a Friday demo, dropping meeting time to 3 hours a week. A few bugs still slip through in chat, sure—but nobody wants the daily call back, and we likely gained an extra afternoon of real work every week.`;

const DEFAULT_EPISTEMIC: EpistemicPacket = {
  thesis:
    "Feature flags become operational debt unless every flag ships with an enforced expiration date.",
  stakes:
    "A stale billing flag caused a 22-minute production outage in April 2026.",
  concreteProof:
    "Cut active flags from 143 to 19; two straight on-call weekends with zero stale-config incidents.",
  deadEndOrCaveat:
    "We tried quarterly manual cleanup sprints first—nobody attended. Engineers can still extend a flag by 14 days if a rollout stalls.",
  audience: "Backend and platform engineers shipping weekly releases.",
  rawNotes:
    "Raw thought: don't preach about DevOps culture. Just tell them what broke, what number dropped, and why the CI check didn't piss everyone off.",
};

interface SlopdeathStoreState {
  addCorpusSample: (title: string, genre: GenreId, text: string) => void;
  advancedMode: boolean;
  captureEditDelta: () => string;
  draftText: string;
  epistemic: EpistemicPacket;
  genre: GenreId;
  hasCompletedWizard: boolean;
  llmConfig: LlmProviderConfig;
  loadGenreSample: (genre: GenreId) => void;
  mode: RewriteMode;
  removeCorpusSample: (id: string) => void;
  resetTastePicks: () => void;
  resetTracker: () => void;
  revisedText: string;
  saveMicroPrompt: (promptId: string, text: string) => void;
  selectArchetype: (archetypeId: string) => void;
  setAdvancedMode: (enabled: boolean) => void;
  setDraftText: (text: string) => void;
  setEpistemic: (patch: Partial<EpistemicPacket>) => void;

  setGenre: (genre: GenreId) => void;
  setHasCompletedWizard: (done: boolean) => void;
  setLlmConfig: (patch: Partial<LlmProviderConfig>) => void;
  setMode: (mode: RewriteMode) => void;
  setRevisedText: (text: string) => void;
  setSourceOrigin: (
    origin: NonNullable<LlmProviderConfig["sourceDraftOrigin"]>
  ) => void;
  setTastePick: (pairId: string, choice: "A" | "B") => void;
  setTier: (tier: DeploymentTier) => void;

  // Voice Forge actions
  setVoiceName: (name: string) => void;
  sourceOrigin: NonNullable<LlmProviderConfig["sourceDraftOrigin"]>;
  tier: DeploymentTier;

  // SlopTracker actions
  trackDocument: (docId: string, text: string) => number;
  tracker: SlopTrackerState;
  updateSlider: <K extends keyof VoiceTraitSliders>(
    key: K,
    value: VoiceTraitSliders[K]
  ) => void;
  voice: VoiceDnaProfile;
}

export const useSlopdeathStore = create<SlopdeathStoreState>()(
  persist(
    (set, get) => ({
      voice: createColdStartVoice("field-engineer", "My Voice"),
      genre: "articles",
      mode: "refactor",
      tier: 2,
      advancedMode: false,
      sourceOrigin: "unknown",
      draftText: DEFAULT_DRAFT,
      revisedText: DEFAULT_REVISED,
      epistemic: DEFAULT_EPISTEMIC,
      tracker: createSlopTrackerState(),
      llmConfig: {
        provider: "openai",
        model: "gpt-4.1",
        apiKey: "",
        baseUrl: "",
        sourceDraftOrigin: "unknown",
        tier: 2,
        localSampler: DEFAULT_LOCAL_SAMPLER_PRESET,
      },
      hasCompletedWizard: true,

      setAdvancedMode: (advancedMode) => set({ advancedMode }),
      setHasCompletedWizard: (hasCompletedWizard) =>
        set({ hasCompletedWizard }),
      setGenre: (genre) => set({ genre }),
      setMode: (mode) => set({ mode }),
      setTier: (tier) =>
        set((s) => ({
          tier,
          llmConfig: { ...s.llmConfig, tier },
        })),
      setSourceOrigin: (sourceOrigin) =>
        set((s) => ({
          sourceOrigin,
          llmConfig: { ...s.llmConfig, sourceDraftOrigin: sourceOrigin },
        })),
      setDraftText: (draftText) => set({ draftText }),
      setRevisedText: (revisedText) => set({ revisedText }),
      loadGenreSample: (genre) => {
        const pb = GENRE_PLAYBOOKS[genre];
        set({
          genre,
          draftText: pb.sampleBad,
          revisedText: pb.sampleGood,
        });
      },
      setEpistemic: (patch) =>
        set((s) => ({ epistemic: { ...s.epistemic, ...patch } })),
      setLlmConfig: (patch) =>
        set((s) => ({
          llmConfig: { ...s.llmConfig, ...patch },
          tier: patch.tier ?? s.tier,
        })),

      setVoiceName: (name) =>
        set((s) => ({
          voice: { ...s.voice, name, updatedAt: new Date().toISOString() },
        })),
      selectArchetype: (archetypeId) =>
        set((s) => {
          const fresh = createColdStartVoice(archetypeId, s.voice.name);
          return {
            voice: {
              ...fresh,
              microPromptSamples: s.voice.microPromptSamples,
              corpusSamples: s.voice.corpusSamples,
              editHistory: s.voice.editHistory,
            },
          };
        }),
      setTastePick: (pairId, choice) =>
        set((s) => {
          const nextPicks = { ...s.voice.tastePicks, [pairId]: choice };
          return { voice: applyTasteTestPicks(s.voice, nextPicks) };
        }),
      resetTastePicks: () =>
        set((s) => ({ voice: applyTasteTestPicks(s.voice, {}) })),
      updateSlider: (key, value) =>
        set((s) => {
          const nextSliders: VoiceTraitSliders = {
            ...s.voice.sliders,
            [key]: value,
          };
          const conflictOverrides = resolveVoiceConflicts(
            nextSliders,
            s.voice.quantitativeFingerprint.emDashPer1k
          );
          return {
            voice: {
              ...s.voice,
              sliders: nextSliders,
              conflictOverrides,
              updatedAt: new Date().toISOString(),
            },
          };
        }),
      saveMicroPrompt: (promptId, text) =>
        set((s) => {
          const filtered = s.voice.microPromptSamples.filter(
            (m) => m.promptId !== promptId
          );
          const nextMicro = text.trim()
            ? [...filtered, { promptId, text }]
            : filtered;
          return {
            voice: calibrateVoiceFromTexts(
              s.voice,
              nextMicro,
              s.voice.corpusSamples
            ),
          };
        }),
      addCorpusSample: (title, genre, text) =>
        set((s) => {
          const nextCorpus = [
            ...s.voice.corpusSamples,
            {
              id: `sample-${Date.now()}`,
              title:
                title.trim() || `Sample ${s.voice.corpusSamples.length + 1}`,
              genre,
              text,
            },
          ];
          return {
            voice: calibrateVoiceFromTexts(
              s.voice,
              s.voice.microPromptSamples,
              nextCorpus
            ),
          };
        }),
      removeCorpusSample: (id) =>
        set((s) => {
          const nextCorpus = s.voice.corpusSamples.filter((c) => c.id !== id);
          return {
            voice: calibrateVoiceFromTexts(
              s.voice,
              s.voice.microPromptSamples,
              nextCorpus
            ),
          };
        }),
      captureEditDelta: () => {
        const s = get();
        const { profile, delta } = learnFromEditDelta(
          s.voice,
          s.draftText,
          s.revisedText,
          s.genre
        );
        set({ voice: profile });
        return delta.inferredRule;
      },

      trackDocument: (docId, text) => {
        const s = get();
        const { state, newAlerts } = trackDocumentInSlopTracker(
          s.tracker,
          docId,
          text
        );
        set({ tracker: state });
        return newAlerts.length;
      },
      resetTracker: () => set({ tracker: createSlopTrackerState() }),
    }),
    {
      name: "slopdeath-studio-v1",
    }
  )
);
