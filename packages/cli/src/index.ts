#!/usr/bin/env bun
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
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
  type RewriteMode,
  renderVoiceDnaMarkdown,
  type SlopTrackerState,
  TASTE_TEST_PAIRS,
  trackDocumentInSlopTracker,
  VOICE_ARCHETYPES,
  type VoiceDnaProfile,
  verifyFactLock,
} from "@workspace/engine";

function getDataDir(): string {
  const dir = process.env.SLOPDEATH_HOME || join(homedir(), ".slopdeath");
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function loadVoice(): VoiceDnaProfile | undefined {
  const file = join(getDataDir(), "voice-dna.json");
  if (!existsSync(file)) {
    return;
  }
  return JSON.parse(readFileSync(file, "utf8")) as VoiceDnaProfile;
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
  const file = join(getDataDir(), "slop-tracker.json");
  if (!existsSync(file)) {
    return createSlopTrackerState();
  }
  return JSON.parse(readFileSync(file, "utf8")) as SlopTrackerState;
}

function saveTracker(state: SlopTrackerState): void {
  writeFileSync(
    join(getDataDir(), "slop-tracker.json"),
    JSON.stringify(state, null, 2),
    "utf8"
  );
}

function parseFlags(args: string[]): {
  positional: string[];
  flags: Record<string, string | boolean>;
} {
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < args.length; i += 1) {
    const token = args[i] ?? "";
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = args[i + 1];
      if (next && !next.startsWith("--")) {
        flags[key] = next;
        i += 1;
      } else {
        flags[key] = true;
      }
    } else {
      positional.push(token);
    }
  }
  return { positional, flags };
}

async function readInputText(fileArg?: string): Promise<string> {
  if (fileArg) {
    return readFileSync(resolve(fileArg), "utf8");
  }
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString("utf8");
}

function printHelp(): void {
  process.stdout.write(`slopdeath — 2026 Six-Layer Anti-Slop, Fact-Lock & Voice Forge CLI

Usage:
  slopdeath audit [file] [--genre <id>] [--json] [--sarif]
  slopdeath verify --orig <file> --revised <file> [--genre <id>] [--max-ratio 1.25] [--json]
  slopdeath lock [file] [--json]
  slopdeath prompt [file] [--mode refactor|recreate|audit|calibrate] [--genre <id>] [--tier 1|2|3] [--origin claude|gemini|openai|human] [--verbalized]
  slopdeath forge [--archetype <id>] [--name "<name>"] [--pick "id=A,id2=B"] [--sample <file>] [--export <path>] [--list-taste]
  slopdeath learn-edit --ai <file> --human <file> [--genre <id>]
  slopdeath tracker <status|reset|add> [docId] [file]
  slopdeath genres [scripts|articles|replies|comments|copy|fiction]
`);
}

function toSarif(report: ReturnType<typeof auditText>, uri: string) {
  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: { driver: { name: "slopdeath-cli", version: "0.1.0" } },
        results: [...report.hardDefects, ...report.warnings].map((item) => ({
          ruleId: item.ruleId,
          level: item.tier === "hard-defect" ? "error" : "warning",
          message: { text: `${item.label}: ${item.suggestion}` },
          locations: [
            {
              physicalLocation: {
                artifactLocation: { uri },
                region: { startLine: item.line },
              },
            },
          ],
        })),
      },
    ],
  };
}

export async function runCli(argv: string[]): Promise<number> {
  const [command, ...rest] = argv;
  if (
    !command ||
    command === "--help" ||
    command === "-h" ||
    command === "help"
  ) {
    printHelp();
    return 0;
  }

  const { positional, flags } = parseFlags(rest);
  const asJson = Boolean(flags.json);

  if (command === "audit") {
    const fileArg = positional[0];
    const text = await readInputText(fileArg);
    const genre =
      (flags.genre as GenreId | undefined) ?? detectGenreHeuristic(text);
    const voice = loadVoice();
    const report = auditText(text, { genre, voice });

    if (flags.sarif) {
      process.stdout.write(
        `${JSON.stringify(toSarif(report, fileArg ?? "stdin"), null, 2)}\n`
      );
    } else if (asJson) {
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    } else {
      const s = report.stylometrics;
      process.stdout.write(
        `Slopdeath Audit [${report.genre}] — ${report.passed ? "PASS" : "NEEDS WORK"} (action: ${report.recommendedAction}, exit: ${report.exitCode})\n`
      );
      process.stdout.write(
        `  Words: ${s.wordCount} | CV: ${s.burstinessCv} | WordLen: ${s.meanWordLength} | EQ-Slop: ${report.eqBenchSlop.overall}/100 | Rubric: ${report.rubric.total}/50\n`
      );
      for (const d of report.hardDefects) {
        process.stdout.write(
          `  [HARD L${d.line}] ${d.label}: "${d.matchedText}" -> ${d.suggestion}\n`
        );
      }
      for (const f of report.structuralFlags) {
        process.stdout.write(`  [STRUCTURAL] ${f}\n`);
      }
      for (const w of report.warnings.slice(0, 10)) {
        process.stdout.write(
          `  [${w.tier} L${w.line}] ${w.label}: "${w.matchedText}"\n`
        );
      }
    }
    return report.exitCode;
  }

  if (command === "verify") {
    const origPath = flags.orig as string | undefined;
    const revPath = flags.revised as string | undefined;
    if (!(origPath && revPath)) {
      process.stderr.write(
        "Error: verify requires --orig <file> and --revised <file>\n"
      );
      return 1;
    }
    const origText = readFileSync(resolve(origPath), "utf8");
    const revText = readFileSync(resolve(revPath), "utf8");
    const maxRatio = flags["max-ratio"] ? Number(flags["max-ratio"]) : 1.25;
    const genre =
      (flags.genre as GenreId | undefined) ?? detectGenreHeuristic(revText);
    const voice = loadVoice();
    const factDiff = verifyFactLock(origText, revText, {
      maxLengthRatio: maxRatio,
    });
    const audit = auditText(revText, { genre, voice });
    const exitCode = factDiff.exitCode === 1 || audit.exitCode === 1 ? 1 : 0;

    if (asJson) {
      process.stdout.write(
        `${JSON.stringify({ exitCode, factDiff, audit }, null, 2)}\n`
      );
    } else {
      process.stdout.write(
        `Slopdeath Verify [${genre}] — Fact-Lock: ${factDiff.passed ? "PASS" : "FAIL"} (${factDiff.lengthRatio}x/${factDiff.maxLengthRatio}x) | Rubric: ${audit.rubric.total}/50 | EQ-Slop: ${audit.eqBenchSlop.overall}/100\n`
      );
      for (const v of factDiff.violations) {
        process.stdout.write(
          `  [${v.severity.toUpperCase()}] ${v.invariant}: ${v.message}\n`
        );
      }
      for (const d of audit.hardDefects) {
        process.stdout.write(
          `  [HARD L${d.line}] ${d.label}: "${d.matchedText}"\n`
        );
      }
    }
    return exitCode;
  }

  if (command === "lock") {
    const text = await readInputText(positional[0]);
    const bundle = extractFactLockBundle(text);
    process.stdout.write(`${JSON.stringify(bundle, null, 2)}\n`);
    return 0;
  }

  if (command === "prompt") {
    const text = await readInputText(positional[0]);
    const genre =
      (flags.genre as GenreId | undefined) ?? detectGenreHeuristic(text);
    const mode = (flags.mode as RewriteMode | undefined) ?? "refactor";
    const tier = Number(flags.tier ?? 2) as 1 | 2 | 3;
    const origin = flags.origin as
      | "human"
      | "claude"
      | "gemini"
      | "openai"
      | "local"
      | "unknown"
      | undefined;

    const packet = buildPromptPacket({
      text,
      mode,
      genre,
      tier,
      voice: loadVoice(),
      tracker: loadTracker(),
      sourceOrigin: origin,
    });

    if (asJson) {
      process.stdout.write(`${JSON.stringify(packet, null, 2)}\n`);
    } else if (flags.verbalized) {
      process.stdout.write(`${packet.verbalizedSamplingPrompt}\n`);
    } else {
      if (packet.watermarkWarnings.length > 0) {
        process.stdout.write(
          `=== WATERMARK WARNINGS ===\n${packet.watermarkWarnings.join("\n")}\n\n`
        );
      }
      process.stdout.write(
        `=== SYSTEM PROMPT ===\n${packet.systemPrompt}\n\n=== USER PROMPT ===\n${packet.userPrompt}\n`
      );
    }
    return 0;
  }

  if (command === "forge") {
    if (flags["list-taste"]) {
      process.stdout.write(
        `${JSON.stringify({ archetypes: VOICE_ARCHETYPES, tasteTestPairs: TASTE_TEST_PAIRS }, null, 2)}\n`
      );
      return 0;
    }

    let profile =
      loadVoice() ??
      createColdStartVoice(
        (flags.archetype as string | undefined) ?? "field-engineer",
        (flags.name as string | undefined) ?? "My Voice DNA"
      );

    if (flags.archetype && typeof flags.archetype === "string") {
      profile = createColdStartVoice(
        flags.archetype,
        (flags.name as string | undefined) ?? profile.name
      );
    }

    if (flags.pick && typeof flags.pick === "string") {
      const picks: Record<string, "A" | "B"> = { ...profile.tastePicks };
      for (const pair of flags.pick.split(",")) {
        const [id, choice] = pair.split("=").map((s) => s.trim());
        if (id && (choice === "A" || choice === "B")) {
          picks[id] = choice;
        }
      }
      profile = applyTasteTestPicks(profile, picks);
    }

    if (flags.sample && typeof flags.sample === "string") {
      const sampleText = readFileSync(resolve(flags.sample), "utf8");
      const nextSamples = [
        ...profile.corpusSamples,
        {
          id: `sample-${Date.now()}`,
          title: flags.sample,
          genre: detectGenreHeuristic(sampleText),
          text: sampleText,
        },
      ];
      profile = calibrateVoiceFromTexts(
        profile,
        profile.microPromptSamples,
        nextSamples
      );
    }

    const saved = saveVoice(profile);
    if (flags.export && typeof flags.export === "string") {
      writeFileSync(
        resolve(flags.export),
        renderVoiceDnaMarkdown(profile),
        "utf8"
      );
    }

    if (asJson) {
      process.stdout.write(`${JSON.stringify({ saved, profile }, null, 2)}\n`);
    } else {
      process.stdout.write(
        `Voice DNA forged (${profile.maturity} — ${profile.archetype}).\n  Saved: ${saved.mdPath}\n  Overrides active: ${
          profile.conflictOverrides
            .filter((o) => o.active)
            .map((o) => o.ruleId)
            .join(", ") || "none"
        }\n`
      );
    }
    return 0;
  }

  if (command === "learn-edit") {
    const aiPath = flags.ai as string | undefined;
    const humanPath = flags.human as string | undefined;
    if (!(aiPath && humanPath)) {
      process.stderr.write(
        "Error: learn-edit requires --ai <file> and --human <file>\n"
      );
      return 1;
    }
    const aiText = readFileSync(resolve(aiPath), "utf8");
    const humanText = readFileSync(resolve(humanPath), "utf8");
    const genre =
      (flags.genre as GenreId | undefined) ?? detectGenreHeuristic(humanText);
    const current = loadVoice() ?? createColdStartVoice();
    const { profile, delta } = learnFromEditDelta(
      current,
      aiText,
      humanText,
      genre
    );
    saveVoice(profile);
    process.stdout.write(
      asJson
        ? `${JSON.stringify({ delta, profile }, null, 2)}\n`
        : `Voice DNA updated from edit: ${delta.inferredRule}\n`
    );
    return 0;
  }

  if (command === "tracker") {
    const sub = positional[0] ?? "status";
    if (sub === "reset") {
      saveTracker(createSlopTrackerState());
      process.stdout.write("SlopTracker reset.\n");
      return 0;
    }
    if (sub === "add") {
      const docId = positional[1];
      const file = positional[2];
      if (!(docId && file)) {
        process.stderr.write("Usage: slopdeath tracker add <docId> <file>\n");
        return 1;
      }
      const text = readFileSync(resolve(file), "utf8");
      const { state, newAlerts } = trackDocumentInSlopTracker(
        loadTracker(),
        docId,
        text
      );
      saveTracker(state);
      process.stdout.write(
        asJson
          ? `${JSON.stringify({ state, newAlerts }, null, 2)}\n`
          : `Tracked "${docId}" (${state.documentsProcessed} docs total). New alerts: ${newAlerts.length}\n`
      );
      return 0;
    }
    const state = loadTracker();
    const avoidance = getBoltzmannAvoidanceList(state);
    process.stdout.write(
      asJson
        ? `${JSON.stringify({ state, avoidance }, null, 2)}\n`
        : `SlopTracker: ${state.documentsProcessed} doc(s), ${state.entries.length} tracked tokens.\n${avoidance.map((a) => `  - ${a}`).join("\n") || "  (No collisions flagged yet)"}\n`
    );
    return 0;
  }

  if (command === "genres") {
    const id = positional[0] as GenreId | undefined;
    if (id && GENRE_PLAYBOOKS[id]) {
      process.stdout.write(`${JSON.stringify(GENRE_PLAYBOOKS[id], null, 2)}\n`);
    } else {
      for (const g of GENRE_LIST) {
        process.stdout.write(
          `${g.id.padEnd(10)} | ${g.name}\n  ${g.tagline}\n`
        );
      }
    }
    return 0;
  }

  process.stderr.write(`Unknown command: ${command}\n`);
  printHelp();
  return 1;
}

if (import.meta.main) {
  runCli(process.argv.slice(2)).then((code) => {
    process.exit(code);
  });
}
