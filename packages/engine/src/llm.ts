import { verifyFactLock } from "@workspace/engine/fact-lock";
import { buildPromptPacket } from "@workspace/engine/prompts";
import { auditText } from "@workspace/engine/stylometrics";
import type {
  BestOfNCandidate,
  BestOfNResult,
  EpistemicPacket,
  GenreId,
  LlmProviderConfig,
  LocalSamplerPreset,
  RewriteMode,
  SlopTrackerState,
  VoiceDnaProfile,
  WatermarkHygieneWarning,
} from "@workspace/engine/types";

export const DEFAULT_LOCAL_SAMPLER_PRESET: LocalSamplerPreset = {
  temperature: 0.95,
  minP: 0.07,
  topK: 0,
  dryMultiplier: 0.8,
  dryBase: 1.75,
  dryAllowedLength: 2,
  xtcThreshold: 0.12,
  xtcProbability: 0,
  enableAntislopSampler: true,
};

export function checkWatermarkHygiene(
  config: LlmProviderConfig
): WatermarkHygieneWarning[] {
  const warnings: WatermarkHygieneWarning[] = [];

  if (
    config.sourceDraftOrigin === "claude" &&
    config.provider === "anthropic"
  ) {
    warnings.push({
      severity: "critical",
      code: "claude-on-claude-watermark",
      message:
        "Watermark Hygiene Alert: Round-tripping Claude prose back through Claude re-stamps Anthropic's post-Aug 2026 SynthID-Text watermark. Switch provider/family or edit semantically by hand.",
    });
  }

  if (config.sourceDraftOrigin === "gemini" && config.provider === "gemini") {
    warnings.push({
      severity: "critical",
      code: "gemini-on-gemini-watermark",
      message:
        "Watermark Hygiene Alert: Rewriting Gemini prose through Gemini preserves SynthID-Text statistical marking. Use a different model family or an unwatermarked local model.",
    });
  }

  if (
    config.tier === 3 &&
    (config.provider === "anthropic" || config.provider === "gemini")
  ) {
    warnings.push({
      severity: "warn",
      code: "tier3-watermarked-api",
      message:
        "Tier 3 Maximum Distributional Resilience recommends an unwatermarked local open-weight endpoint (Ollama/vLLM with min-p + DRY + Antislop sampler) rather than a watermarked commercial API.",
    });
  }

  return warnings;
}

interface ChatCallResult {
  text: string;
}

async function callProviderDirect(
  config: LlmProviderConfig,
  systemPrompt: string,
  userPrompt: string,
  temperature: number
): Promise<ChatCallResult> {
  if (config.proxyEndpoint) {
    const res = await fetch(config.proxyEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: config.provider,
        model: config.model,
        apiKey: config.apiKey,
        baseUrl: config.baseUrl,
        systemPrompt,
        userPrompt,
        temperature,
        localSampler: config.localSampler,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`LLM proxy error (${res.status}): ${errText}`);
    }
    const data = (await res.json()) as { text?: string; error?: string };
    if (data.error) {
      throw new Error(data.error);
    }
    return { text: data.text ?? "" };
  }

  if (config.provider === "anthropic") {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": config.apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: config.model || "claude-sonnet-4-5",
        max_tokens: 4096,
        temperature,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }],
      }),
    });
    if (!res.ok) {
      throw new Error(
        `Anthropic API error (${res.status}): ${await res.text()}`
      );
    }
    const json = (await res.json()) as {
      content?: Array<{ type: string; text?: string }>;
    };
    const text = (json.content ?? [])
      .filter((c) => c.type === "text")
      .map((c) => c.text ?? "")
      .join("\n")
      .trim();
    return { text };
  }

  if (config.provider === "gemini") {
    const model = config.model || "gemini-2.5-pro";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: { temperature },
      }),
    });
    if (!res.ok) {
      throw new Error(`Gemini API error (${res.status}): ${await res.text()}`);
    }
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = (json.candidates?.[0]?.content?.parts ?? [])
      .map((p) => p.text ?? "")
      .join("\n")
      .trim();
    return { text };
  }

  // OpenAI or OpenAI-compatible (Ollama / vLLM / LM Studio)
  const baseUrl = (
    config.baseUrl?.trim() ||
    (config.provider === "openai-compatible"
      ? "http://localhost:11434/v1"
      : "https://api.openai.com/v1")
  ).replace(/\/+$/, "");

  const body: Record<string, unknown> = {
    model: config.model || "gpt-4.1",
    temperature,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  };

  if (config.provider === "openai-compatible") {
    body.min_p = config.localSampler.minP;
    body.top_k = config.localSampler.topK;
    if (config.localSampler.dryMultiplier > 0) {
      body.dry_multiplier = config.localSampler.dryMultiplier;
      body.dry_base = config.localSampler.dryBase;
      body.dry_allowed_length = config.localSampler.dryAllowedLength;
    }
    if (config.localSampler.xtcProbability > 0) {
      body.xtc_threshold = config.localSampler.xtcThreshold;
      body.xtc_probability = config.localSampler.xtcProbability;
    }
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (config.apiKey.trim()) {
    headers.Authorization = `Bearer ${config.apiKey.trim()}`;
  }

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`LLM API error (${res.status}): ${await res.text()}`);
  }
  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return { text: json.choices?.[0]?.message?.content?.trim() ?? "" };
}

export function scoreCandidate(
  originalText: string,
  candidateText: string,
  genre: GenreId,
  voice?: VoiceDnaProfile,
  index = 0
): BestOfNCandidate {
  const audit = auditText(candidateText, { genre, voice });
  const factDiff = verifyFactLock(originalText, candidateText);

  let disqualifiedReason: string | undefined;
  if (!factDiff.passed) {
    disqualifiedReason = `Failed Fact-Lock (${factDiff.violations
      .filter((v) => v.severity === "hard")
      .map((v) => v.invariant)
      .join(", ")})`;
  } else if (audit.hardDefects.length > 0) {
    disqualifiedReason = `Contains ${audit.hardDefects.length} hard defect(s)`;
  } else if (!audit.rubric.passing) {
    disqualifiedReason = `Rubric below 35/50 (${audit.rubric.total}/50)`;
  }

  // Higher compositeScore is better: reward rubric (0..50) and low EQ-Bench slop (100 - slop)
  // plus burstiness fit toward 0.52
  const cvDistance = Math.abs(audit.stylometrics.burstinessCv - 0.52);
  const cvBonus = Math.max(0, 15 - cvDistance * 25);
  const compositeScore = Math.round(
    audit.rubric.total * 1.2 +
      (100 - audit.eqBenchSlop.overall) * 0.4 +
      cvBonus -
      (disqualifiedReason ? 100 : 0)
  );

  return {
    index,
    text: candidateText,
    audit,
    factDiff,
    compositeScore,
    disqualifiedReason,
  };
}

export async function runHybridRewrite(options: {
  text: string;
  mode: RewriteMode;
  genre: GenreId;
  config: LlmProviderConfig;
  voice?: VoiceDnaProfile;
  epistemic?: Partial<EpistemicPacket>;
  tracker?: SlopTrackerState;
  bestOfN?: number;
}): Promise<BestOfNResult> {
  const { text, mode, genre, config, voice, epistemic, tracker } = options;
  const n = Math.max(1, Math.min(5, options.bestOfN ?? 1));
  const warnings = checkWatermarkHygiene(config);

  const packet = buildPromptPacket({
    text,
    mode,
    genre,
    tier: config.tier,
    voice,
    epistemic,
    tracker,
    sourceOrigin: config.sourceDraftOrigin,
  });

  const baseTemp =
    config.provider === "openai-compatible"
      ? config.localSampler.temperature
      : 0.75;

  const calls = Array.from({ length: n }, (_, i) => {
    const temp = Math.min(1.15, Number((baseTemp + i * 0.08).toFixed(2)));
    const variationHint =
      n > 1
        ? `\n\n[Candidate ${i + 1}/${n}: choose a distinct structural angle and sentence cadence from standard template order.]`
        : "";
    return callProviderDirect(
      config,
      packet.systemPrompt,
      `${packet.userPrompt}${variationHint}`,
      temp
    ).then((res) => scoreCandidate(text, res.text, genre, voice, i));
  });

  const candidates = await Promise.all(calls);
  const sorted = [...candidates].sort(
    (a, b) => b.compositeScore - a.compositeScore
  );
  const winner = sorted.find((c) => !c.disqualifiedReason) ?? sorted[0] ?? null;

  return {
    winner,
    candidates: sorted,
    warnings,
  };
}
