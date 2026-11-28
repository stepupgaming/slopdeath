import type { LocalSamplerPreset } from "@workspace/engine";
import { NextResponse } from "next/server";

interface LlmProxyRequest {
  apiKey: string;
  baseUrl?: string;
  localSampler?: LocalSamplerPreset;
  model: string;
  provider: "openai" | "anthropic" | "gemini" | "openai-compatible";
  systemPrompt: string;
  temperature?: number;
  userPrompt: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as LlmProxyRequest;
    const temperature = body.temperature ?? 0.75;

    if (body.provider === "anthropic") {
      if (!body.apiKey) {
        return NextResponse.json(
          { error: "Missing Anthropic API key" },
          { status: 400 }
        );
      }
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": body.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: body.model || "claude-sonnet-4-5",
          max_tokens: 4096,
          temperature,
          system: body.systemPrompt,
          messages: [{ role: "user", content: body.userPrompt }],
        }),
      });
      if (!res.ok) {
        return NextResponse.json(
          { error: `Anthropic API (${res.status}): ${await res.text()}` },
          { status: res.status }
        );
      }
      const data = (await res.json()) as {
        content?: Array<{ type: string; text?: string }>;
      };
      const text = (data.content ?? [])
        .filter((c) => c.type === "text")
        .map((c) => c.text ?? "")
        .join("\n")
        .trim();
      return NextResponse.json({ text });
    }

    if (body.provider === "gemini") {
      if (!body.apiKey) {
        return NextResponse.json(
          { error: "Missing Gemini API key" },
          { status: 400 }
        );
      }
      const model = body.model || "gemini-2.5-pro";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(body.apiKey)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: body.systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: body.userPrompt }] }],
          generationConfig: { temperature },
        }),
      });
      if (!res.ok) {
        return NextResponse.json(
          { error: `Gemini API (${res.status}): ${await res.text()}` },
          { status: res.status }
        );
      }
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = (data.candidates?.[0]?.content?.parts ?? [])
        .map((p) => p.text ?? "")
        .join("\n")
        .trim();
      return NextResponse.json({ text });
    }

    const baseUrl = (
      body.baseUrl?.trim() ||
      (body.provider === "openai-compatible"
        ? "http://localhost:11434/v1"
        : "https://api.openai.com/v1")
    ).replace(/\/+$/, "");

    if (body.provider === "openai" && !body.apiKey) {
      return NextResponse.json(
        { error: "Missing OpenAI API key" },
        { status: 400 }
      );
    }

    const payload: Record<string, unknown> = {
      model: body.model || "gpt-4.1",
      temperature,
      messages: [
        { role: "system", content: body.systemPrompt },
        { role: "user", content: body.userPrompt },
      ],
    };

    if (body.provider === "openai-compatible" && body.localSampler) {
      payload.min_p = body.localSampler.minP;
      payload.top_k = body.localSampler.topK;
      if (body.localSampler.dryMultiplier > 0) {
        payload.dry_multiplier = body.localSampler.dryMultiplier;
        payload.dry_base = body.localSampler.dryBase;
        payload.dry_allowed_length = body.localSampler.dryAllowedLength;
      }
      if (body.localSampler.xtcProbability > 0) {
        payload.xtc_threshold = body.localSampler.xtcThreshold;
        payload.xtc_probability = body.localSampler.xtcProbability;
      }
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (body.apiKey?.trim()) {
      headers.Authorization = `Bearer ${body.apiKey.trim()}`;
    }

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      return NextResponse.json(
        { error: `LLM API (${res.status}): ${await res.text()}` },
        { status: res.status }
      );
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return NextResponse.json({
      text: data.choices?.[0]?.message?.content?.trim() ?? "",
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown proxy error" },
      { status: 500 }
    );
  }
}
