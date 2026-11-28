"use client";

import { useSlopdeathStore } from "@workspace/core/stores/slopdeath-store";
import {
  checkWatermarkHygiene,
  type DeploymentTier,
  type LlmProviderId,
} from "@workspace/engine";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { Separator } from "@workspace/ui/components/separator";
import { AlertTriangle, Cpu, KeyRound, ShieldAlert } from "lucide-react";
import { toast } from "sonner";

const PROVIDER_DEFAULTS: Record<
  LlmProviderId,
  { label: string; model: string; baseUrl: string; hint: string }
> = {
  openai: {
    label: "OpenAI (BYO Key)",
    model: "gpt-4.1",
    baseUrl: "https://api.openai.com/v1",
    hint: "Unwatermarked publicly; pairs cleanly with Claude-origin drafts.",
  },
  anthropic: {
    label: "Anthropic Claude (BYO Key)",
    model: "claude-sonnet-4-5",
    baseUrl: "",
    hint: "Post-Aug 2026 Claude carries SynthID-Text; avoid round-tripping Claude drafts back through Claude.",
  },
  gemini: {
    label: "Google Gemini (BYO Key)",
    model: "gemini-2.5-pro",
    baseUrl: "",
    hint: "Carries SynthID-Text watermark; switch families for high-scrutiny rewrites.",
  },
  "openai-compatible": {
    label: "Local OpenAI-Compatible (Ollama / vLLM / LM Studio)",
    model: "gemma4:31b-styletune",
    baseUrl: "http://localhost:11434/v1",
    hint: "Zero watermark + full Tier 3 sampler controls (min-p, DRY, XTC, Antislop) when hooked up locally.",
  },
};

const TIER_DESCRIPTIONS: Record<
  DeploymentTier,
  { name: string; summary: string }
> = {
  1: {
    name: "Tier 1 — Daily Speed",
    summary:
      "Fast zero-slop comms (Slack, emails, comments). Skips heavy rewrites on <50w messages; instant offline lint.",
  },
  2: {
    name: "Tier 2 — High-Trust Publishing",
    summary:
      "Full 25/50/25 split, Verbalized Sampling, 3-pass Architecture→Discourse→Surface, Fact-Lock, and Best-of-N gating.",
  },
  3: {
    name: "Tier 3 — Maximum Resilience",
    summary:
      "Unwatermarked local open-weight models with min-p, DRY, selective XTC, and backtracking Antislop sampler.",
  },
};

export function LlmSettingsCard() {
  const { llmConfig, setLlmConfig, tier, setTier } = useSlopdeathStore();
  const warnings = checkWatermarkHygiene(llmConfig);
  const currentMeta = PROVIDER_DEFAULTS[llmConfig.provider];

  const handleProviderChange = (provider: LlmProviderId) => {
    const preset = PROVIDER_DEFAULTS[provider];
    setLlmConfig({
      provider,
      model: preset.model,
      baseUrl: provider === "openai-compatible" ? preset.baseUrl : "",
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="size-4 text-primary" />
            <CardTitle>Hybrid LLM Engine & Deployment Tier</CardTitle>
          </div>
          <div className="flex items-center gap-2 font-mono text-xs">
            <span
              className={`size-2 rounded-full ${
                llmConfig.apiKey || llmConfig.provider === "openai-compatible"
                  ? "bg-emerald-500"
                  : "bg-muted-foreground/50"
              }`}
            />
            <span
              className={
                llmConfig.apiKey || llmConfig.provider === "openai-compatible"
                  ? "font-semibold text-emerald-700 dark:text-emerald-400"
                  : "text-muted-foreground"
              }
            >
              {llmConfig.apiKey
                ? `${llmConfig.provider} configured`
                : llmConfig.provider === "openai-compatible"
                  ? "Local endpoint mode"
                  : "Offline / Zero-Key Mode"}
            </span>
          </div>
        </div>
        <CardDescription>
          Slopdeath works 100% offline with zero keys (auditing, Fact-Lock,
          Voice Forge, SlopTracker, and agent prompt packets). Add a BYO API key
          or local endpoint anytime to run live 1× or Best-of-N rewrites inside
          the Workbench. Keys stay strictly in local storage.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <Label>Deployment Tier</Label>
          <div className="grid gap-2 md:grid-cols-3">
            {([1, 2, 3] as DeploymentTier[]).map((t) => (
              <button
                className={`rounded-lg border p-3 text-left transition-colors ${
                  tier === t
                    ? "border-primary bg-primary/10"
                    : "border-border hover:bg-muted/60"
                }`}
                key={t}
                onClick={() => setTier(t)}
                type="button"
              >
                <div className="font-semibold text-sm">
                  {TIER_DESCRIPTIONS[t].name}
                </div>
                <p className="mt-1 text-muted-foreground text-xs leading-relaxed">
                  {TIER_DESCRIPTIONS[t].summary}
                </p>
              </button>
            ))}
          </div>
        </div>

        <Separator />

        <div className="space-y-3">
          <Label>Provider</Label>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(PROVIDER_DEFAULTS) as LlmProviderId[]).map((pid) => (
              <Button
                key={pid}
                onClick={() => handleProviderChange(pid)}
                size="sm"
                variant={llmConfig.provider === pid ? "default" : "outline"}
              >
                {PROVIDER_DEFAULTS[pid].label}
              </Button>
            ))}
          </div>
          <p className="text-muted-foreground text-xs">{currentMeta.hint}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="slop-model">Model ID</Label>
            <Input
              id="slop-model"
              onChange={(e) => setLlmConfig({ model: e.target.value })}
              placeholder={currentMeta.model}
              value={llmConfig.model}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="slop-apikey">
              API Key{" "}
              {llmConfig.provider === "openai-compatible"
                ? "(optional for local)"
                : "(stored locally only)"}
            </Label>
            <Input
              id="slop-apikey"
              onChange={(e) => setLlmConfig({ apiKey: e.target.value })}
              placeholder={
                llmConfig.provider === "openai-compatible"
                  ? "Optional bearer token"
                  : "sk-... / AIza..."
              }
              type="password"
              value={llmConfig.apiKey}
            />
          </div>
        </div>

        {llmConfig.provider === "openai-compatible" ? (
          <div className="space-y-4 rounded-lg border bg-muted/30 p-4">
            <div className="flex items-center gap-2 font-medium text-sm">
              <Cpu className="size-4 text-primary" />
              Tier 3 Local Sampler Presets (Ready When You Hook Up Ollama / vLLM
              / KoboldCpp)
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="slop-baseurl">OpenAI-Compatible Base URL</Label>
              <Input
                id="slop-baseurl"
                onChange={(e) => setLlmConfig({ baseUrl: e.target.value })}
                placeholder="http://localhost:11434/v1"
                value={llmConfig.baseUrl ?? ""}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label className="text-xs">Temperature (0.9–1.1)</Label>
                <Input
                  max={1.5}
                  min={0.1}
                  onChange={(e) =>
                    setLlmConfig({
                      localSampler: {
                        ...llmConfig.localSampler,
                        temperature: Number(e.target.value) || 0.95,
                      },
                    })
                  }
                  step={0.05}
                  type="number"
                  value={llmConfig.localSampler.temperature}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">min_p (0.05–0.10)</Label>
                <Input
                  max={0.5}
                  min={0}
                  onChange={(e) =>
                    setLlmConfig({
                      localSampler: {
                        ...llmConfig.localSampler,
                        minP: Number(e.target.value) || 0.07,
                      },
                    })
                  }
                  step={0.01}
                  type="number"
                  value={llmConfig.localSampler.minP}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">DRY Multiplier (0.8)</Label>
                <Input
                  max={2}
                  min={0}
                  onChange={(e) =>
                    setLlmConfig({
                      localSampler: {
                        ...llmConfig.localSampler,
                        dryMultiplier: Number(e.target.value) || 0,
                      },
                    })
                  }
                  step={0.1}
                  type="number"
                  value={llmConfig.localSampler.dryMultiplier}
                />
              </div>
            </div>
            <p className="text-muted-foreground text-xs">
              Tip from Layer 1: keep DRY disabled on code/math prompts (costs
              2.5–14.2 pts on GSM8K/MATH-500) and reserve XTC strictly for
              creative fiction.
            </p>
          </div>
        ) : null}

        {warnings.length > 0 ? (
          <div className="space-y-2">
            {warnings.map((w) => (
              <div
                className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                  w.severity === "critical"
                    ? "border-destructive/40 bg-destructive/10 text-destructive"
                    : "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                }`}
                key={w.code}
              >
                {w.severity === "critical" ? (
                  <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                ) : (
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                )}
                <span>{w.message}</span>
              </div>
            ))}
          </div>
        ) : null}

        <div className="flex justify-end">
          <Button
            onClick={() =>
              toast.success("LLM & Tier configuration saved locally.")
            }
            size="sm"
            variant="secondary"
          >
            Confirm Local Settings
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
