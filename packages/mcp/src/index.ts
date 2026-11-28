import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  applyTasteTestPicks,
  auditText,
  buildPromptPacket,
  calibrateVoiceFromTexts,
  createColdStartVoice,
  createSlopTrackerState,
  detectGenreHeuristic,
  extractFactLockBundle,
  GENRE_LIST,
  GENRE_PLAYBOOKS,
  type GenreId,
  getBoltzmannAvoidanceList,
  learnFromEditDelta,
  renderVoiceDnaMarkdown,
  resolveVoiceConflicts,
  type SlopTrackerState,
  TASTE_TEST_PAIRS,
  trackDocumentInSlopTracker,
  VOICE_ARCHETYPES,
  VOICE_MICRO_PROMPTS,
  type VoiceDnaProfile,
  verifyFactLock,
} from "@workspace/engine";
import { z } from "zod";

const GENRE_ENUM = z.enum([
  "scripts",
  "articles",
  "replies",
  "comments",
  "copy",
  "fiction",
]);

function getDataDir(): string {
  const dir = process.env.SLOPDEATH_HOME || join(homedir(), ".slopdeath");
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function loadVoice(): VoiceDnaProfile | undefined {
  const path = join(getDataDir(), "voice-dna.json");
  if (!existsSync(path)) {
    return;
  }
  return JSON.parse(readFileSync(path, "utf8")) as VoiceDnaProfile;
}

function saveVoice(profile: VoiceDnaProfile): {
  jsonPath: string;
  mdPath: string;
} {
  const dir = getDataDir();
  const jsonPath = join(dir, "voice-dna.json");
  const mdPath = join(dir, "voice-dna.md");
  writeFileSync(jsonPath, JSON.stringify(profile, null, 2), "utf8");
  writeFileSync(mdPath, renderVoiceDnaMarkdown(profile), "utf8");
  return { jsonPath, mdPath };
}

function loadTracker(): SlopTrackerState {
  const path = join(getDataDir(), "slop-tracker.json");
  if (!existsSync(path)) {
    return createSlopTrackerState();
  }
  return JSON.parse(readFileSync(path, "utf8")) as SlopTrackerState;
}

function saveTracker(state: SlopTrackerState): void {
  writeFileSync(
    join(getDataDir(), "slop-tracker.json"),
    JSON.stringify(state, null, 2),
    "utf8"
  );
}

function registerJsonTool<S extends z.ZodRawShape>(
  server: McpServer,
  name: string,
  meta: { description: string; inputSchema: S; title: string },
  handler: (args: z.infer<z.ZodObject<S>>) => Promise<unknown>
): void {
  const register = server.registerTool.bind(server) as unknown as (
    toolName: string,
    config: { description: string; inputSchema: S; title: string },
    cb: (args: z.infer<z.ZodObject<S>>) => Promise<{
      content: Array<{ text: string; type: "text" }>;
    }>
  ) => void;

  register(name, meta, async (args) => {
    const result = await handler(args);
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  });
}

function registerCoreTools(server: McpServer): void {
  registerJsonTool(
    server,
    "slopdeath_audit",
    {
      title: "Audit Text for 2026 AI Slop & Stylometrics",
      description:
        "Runs deterministic stylometric profiling (burstiness CV, mean word length, trailing -ing, triplets, MTLD), Tier 1A/1B/2/3 & hard-defect detection, EQ-Bench Slop Score, and 50-point Stop-Slop rubric with Voice DNA conflict resolution.",
      inputSchema: {
        text: z.string().min(1).describe("The prose draft to audit."),
        genre: GENRE_ENUM.optional().describe(
          "Genre playbook to evaluate against (auto-detected if omitted)."
        ),
      },
    },
    async ({ text, genre }) => {
      const resolvedGenre: GenreId = genre ?? detectGenreHeuristic(text);
      return auditText(text, { genre: resolvedGenre, voice: loadVoice() });
    }
  );

  registerJsonTool(
    server,
    "slopdeath_verify_fact_lock",
    {
      title: "Verify Pre/Post-Edit Fact-Lock & 5 Sloptrim Invariants",
      description:
        "Diffs original vs. revised text to enforce 100% survival of numbers, dates, verbatim quotes, URLs, citations, and {{merge_tokens}}, plus Sloptrim's 5 semantic invariants and <=1.25x word-count cap.",
      inputSchema: {
        original: z.string().min(1).describe("Original source draft."),
        revised: z.string().min(1).describe("Rewritten output draft."),
        genre: GENRE_ENUM.optional(),
        maxLengthRatio: z.number().min(0.5).max(2).optional(),
      },
    },
    async ({ original, revised, genre, maxLengthRatio }) => {
      const resolvedGenre: GenreId = genre ?? detectGenreHeuristic(revised);
      const factDiff = verifyFactLock(original, revised, {
        maxLengthRatio: maxLengthRatio ?? 1.25,
      });
      const audit = auditText(revised, {
        genre: resolvedGenre,
        voice: loadVoice(),
      });
      return {
        passed: factDiff.passed && audit.hardDefects.length === 0,
        factDiff,
        auditSummary: {
          passed: audit.passed,
          eqBenchSlop: audit.eqBenchSlop.overall,
          rubricTotal: audit.rubric.total,
          hardDefects: audit.hardDefects,
        },
      };
    }
  );

  registerJsonTool(
    server,
    "slopdeath_extract_facts",
    {
      title: "Extract Fact-Lock Bundle Before Editing",
      description:
        "Deterministically extracts numbers, number-noun pairs, dates, quotes, URLs, citations, merge tokens, and epistemic hedges that must survive rewriting.",
      inputSchema: {
        text: z.string().min(1),
      },
    },
    async ({ text }) => extractFactLockBundle(text)
  );

  registerJsonTool(
    server,
    "slopdeath_build_prompt_packet",
    {
      title: "Build Six-Layer Rewrite / Recreate Prompt Packet",
      description:
        "Assembles an anti-backfire system/user prompt packet incorporating active Voice DNA, conflict overrides, SlopTracker cross-doc avoidance, Verbalized Sampling prompt, and post-Aug 2026 watermark hygiene warnings.",
      inputSchema: {
        text: z.string().min(1),
        mode: z.enum(["audit", "refactor", "recreate", "calibrate"]).optional(),
        genre: GENRE_ENUM.optional(),
        tier: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
        sourceOrigin: z
          .enum(["human", "claude", "gemini", "openai", "local", "unknown"])
          .optional(),
        thesis: z.string().optional(),
        concreteProof: z.string().optional(),
        deadEndOrCaveat: z.string().optional(),
        rawNotes: z.string().optional(),
      },
    },
    async ({
      text,
      mode,
      genre,
      tier,
      sourceOrigin,
      thesis,
      concreteProof,
      deadEndOrCaveat,
      rawNotes,
    }) => {
      const resolvedGenre: GenreId = genre ?? detectGenreHeuristic(text);
      return buildPromptPacket({
        text,
        mode: mode ?? "refactor",
        genre: resolvedGenre,
        tier: tier ?? 2,
        voice: loadVoice(),
        tracker: loadTracker(),
        sourceOrigin,
        epistemic: { thesis, concreteProof, deadEndOrCaveat, rawNotes },
      });
    }
  );

  registerJsonTool(
    server,
    "slopdeath_get_genre_playbook",
    {
      title: "Get 2026 Genre Playbook Rules & Examples",
      description:
        "Loads the dedicated operational playbook for scripts, articles, workplace replies, community comments, conversion copy, or creative fiction.",
      inputSchema: {
        genre: GENRE_ENUM.optional().describe(
          "Specific genre ID, or omit to list all 6 playbooks."
        ),
        sampleText: z
          .string()
          .optional()
          .describe("Optional draft text to auto-detect the matching genre."),
      },
    },
    async ({ genre, sampleText }) => {
      const resolved =
        genre ?? (sampleText ? detectGenreHeuristic(sampleText) : undefined);
      return resolved ? GENRE_PLAYBOOKS[resolved] : GENRE_LIST;
    }
  );
}

function registerVoiceAndTrackerTools(server: McpServer): void {
  registerJsonTool(
    server,
    "slopdeath_voice_forge_start",
    {
      title: "Start Cold-Start Voice Forge Calibration",
      description:
        "Returns the current Voice DNA (if any) plus starter archetypes, 8 blind A/B taste-test pairs (zero writing needed), and 4 quick micro-prompts to create a voice from scratch.",
      inputSchema: {},
    },
    async () => ({
      currentVoice: loadVoice() ?? null,
      archetypes: VOICE_ARCHETYPES,
      tasteTestPairs: TASTE_TEST_PAIRS,
      microPrompts: VOICE_MICRO_PROMPTS,
    })
  );

  registerJsonTool(
    server,
    "slopdeath_voice_forge_apply",
    {
      title: "Apply Cold-Start Voice Forge Choices & Save Voice DNA",
      description:
        "Creates or updates the user's persistent Voice DNA profile from an archetype, blind A/B taste-test picks, slider overrides, micro-prompt replies, or writing samples, and exports voice-dna.md.",
      inputSchema: {
        name: z.string().optional(),
        archetypeId: z.string().optional(),
        tastePicks: z.record(z.enum(["A", "B"])).optional(),
        sliderOverrides: z
          .object({
            directness: z.number().min(1).max(10).optional(),
            formality: z.number().min(1).max(10).optional(),
            rhythmPunch: z.number().min(1).max(10).optional(),
            skepticism: z.number().min(1).max(10).optional(),
            warmth: z.number().min(1).max(10).optional(),
            humorDryness: z.number().min(0).max(10).optional(),
            contractionUse: z.number().min(0).max(10).optional(),
            emDashTolerance: z.number().min(0).max(10).optional(),
            bulletTolerance: z.number().min(0).max(10).optional(),
            evidenceFirst: z.boolean().optional(),
          })
          .optional(),
        samples: z
          .array(
            z.object({
              title: z.string(),
              genre: GENRE_ENUM.optional(),
              text: z.string().min(10),
            })
          )
          .optional(),
      },
    },
    async ({ name, archetypeId, tastePicks, sliderOverrides, samples }) => {
      const existing = loadVoice();
      let profile: VoiceDnaProfile =
        archetypeId || !existing
          ? createColdStartVoice(
              archetypeId ?? "field-engineer",
              name ?? existing?.name ?? "My Voice DNA"
            )
          : existing;

      if (name) {
        profile = { ...profile, name };
      }

      if (tastePicks && Object.keys(tastePicks).length > 0) {
        profile = applyTasteTestPicks(profile, {
          ...profile.tastePicks,
          ...tastePicks,
        });
      }

      if (sliderOverrides) {
        const mergedSliders = { ...profile.sliders, ...sliderOverrides };
        profile = {
          ...profile,
          sliders: mergedSliders,
          conflictOverrides: resolveVoiceConflicts(
            mergedSliders,
            profile.quantitativeFingerprint.emDashPer1k
          ),
          updatedAt: new Date().toISOString(),
        };
      }

      if (samples && samples.length > 0) {
        const nextCorpus = [
          ...profile.corpusSamples,
          ...samples.map((s, idx) => ({
            id: `mcp-sample-${Date.now()}-${idx}`,
            title: s.title,
            genre: s.genre ?? detectGenreHeuristic(s.text),
            text: s.text,
          })),
        ];
        profile = calibrateVoiceFromTexts(
          profile,
          profile.microPromptSamples,
          nextCorpus
        );
      }

      const saved = saveVoice(profile);
      return {
        saved,
        maturity: profile.maturity,
        voiceDnaMarkdown: renderVoiceDnaMarkdown(profile),
      };
    }
  );

  registerJsonTool(
    server,
    "slopdeath_voice_learn_edit",
    {
      title: "Evolve Voice DNA From Real User Edits",
      description:
        "Compares an AI-generated draft against the user's actual edited final version to infer vocabulary, cadence, contraction, and punctuation preferences automatically.",
      inputSchema: {
        aiDraft: z.string().min(10),
        humanFinal: z.string().min(10),
        genre: GENRE_ENUM.optional(),
      },
    },
    async ({ aiDraft, humanFinal, genre }) => {
      const resolvedGenre: GenreId = genre ?? detectGenreHeuristic(humanFinal);
      const current = loadVoice() ?? createColdStartVoice();
      const { profile, delta } = learnFromEditDelta(
        current,
        aiDraft,
        humanFinal,
        resolvedGenre
      );
      const saved = saveVoice(profile);
      return { saved, delta, maturity: profile.maturity };
    }
  );

  registerJsonTool(
    server,
    "slopdeath_slop_tracker",
    {
      title: "Cross-Document SlopTracker & 3-Doc Replacement Tics",
      description:
        "Tracks recurring attractor names, hooks, metaphors, and substitute phrases across documents to prevent the Balloon Effect and enforce the 3-Document Replacement Tics Rule.",
      inputSchema: {
        action: z.enum(["status", "track", "reset"]).optional(),
        docId: z.string().optional(),
        text: z.string().optional(),
      },
    },
    async ({ action, docId, text }) => {
      const op = action ?? "status";
      if (op === "reset") {
        const fresh = createSlopTrackerState();
        saveTracker(fresh);
        return fresh;
      }
      if (op === "track") {
        if (!(docId && text)) {
          throw new Error("action='track' requires both docId and text");
        }
        const { state, newAlerts } = trackDocumentInSlopTracker(
          loadTracker(),
          docId,
          text
        );
        saveTracker(state);
        return {
          newAlerts,
          avoidanceList: getBoltzmannAvoidanceList(state),
          documentsProcessed: state.documentsProcessed,
        };
      }
      const state = loadTracker();
      return {
        documentsProcessed: state.documentsProcessed,
        avoidanceList: getBoltzmannAvoidanceList(state),
        entries: state.entries,
      };
    }
  );
}

export function createSlopdeathMcpServer(): McpServer {
  const server = new McpServer({
    name: "slopdeath",
    version: "0.1.0",
  });

  registerCoreTools(server);
  registerVoiceAndTrackerTools(server);

  server.registerResource(
    "voice-dna",
    "slopdeath://voice-dna",
    {
      title: "Active Voice DNA Profile (Markdown)",
      description: "The user's calibrated or forged Voice DNA profile.",
      mimeType: "text/markdown",
    },
    async (uri) => {
      const voice = loadVoice() ?? createColdStartVoice();
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "text/markdown",
            text: renderVoiceDnaMarkdown(voice),
          },
        ],
      };
    }
  );

  server.registerResource(
    "genres",
    "slopdeath://genres",
    {
      title: "Slopdeath 6 Genre Playbooks",
      description:
        "Complete 2026 operational playbooks across all 6 writing formats.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(GENRE_LIST, null, 2),
        },
      ],
    })
  );

  server.registerPrompt(
    "slopdeath-voice-forge",
    {
      title: "Forge Your Voice DNA From Scratch",
      description:
        "Interactive cold-start Voice Forge interview using blind A/B taste tests and micro-prompts—no writing samples required.",
    },
    async () => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: "Call `slopdeath_voice_forge_start` right now and walk me through building my Voice DNA from scratch. Present the blind A/B taste-test pairs 2 at a time so I can pick naturally, then offer the optional quick micro-prompts, and finally call `slopdeath_voice_forge_apply` to save my calibrated voice-dna.md.",
          },
        },
      ],
    })
  );

  const registerRefactorPrompt = server.registerPrompt.bind(
    server
  ) as unknown as (
    name: string,
    config: {
      argsSchema: { draft: z.ZodString; genre: z.ZodOptional<z.ZodString> };
      description: string;
      title: string;
    },
    cb: (args: { draft: string; genre?: string }) => Promise<{
      messages: Array<{
        content: { text: string; type: "text" };
        role: "user";
      }>;
    }>
  ) => void;

  registerRefactorPrompt(
    "slopdeath-refactor",
    {
      title: "3-Pass Anti-Slop Refactor with Fact-Lock",
      description:
        "Audits your draft, runs 3-pass Architecture → Discourse → Surface surgery under your Voice DNA, and verifies 100% Fact-Lock.",
      argsSchema: {
        draft: z.string().describe("Draft text to refactor"),
        genre: z
          .string()
          .optional()
          .describe("Target genre: scripts|articles|replies|comments|copy|fiction"),
      },
    },
    async ({ draft, genre }) => {
      const validGenres = new Set<GenreId>([
        "scripts",
        "articles",
        "replies",
        "comments",
        "copy",
        "fiction",
      ]);
      const resolved: GenreId =
        genre && validGenres.has(genre as GenreId)
          ? (genre as GenreId)
          : detectGenreHeuristic(draft);
      const packet = buildPromptPacket({
        text: draft,
        mode: "refactor",
        genre: resolved,
        tier: 2,
        voice: loadVoice(),
        tracker: loadTracker(),
      });
      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `${packet.systemPrompt}\n\n${packet.userPrompt}\n\nAfter rewriting, call \`slopdeath_verify_fact_lock\` to confirm zero factual loss and <= 1.25x word cap before returning the final prose.`,
            },
          },
        ],
      };
    }
  );

  return server;
}

async function main(): Promise<void> {
  const server = createSlopdeathMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

if (import.meta.main) {
  main().catch((err) => {
    process.stderr.write(`slopdeath-mcp fatal error: ${String(err)}\n`);
    process.exit(1);
  });
}
