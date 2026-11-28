"use client";

import { useSlopdeathStore } from "@workspace/core/stores/slopdeath-store";
import { GENRE_LIST, getBoltzmannAvoidanceList } from "@workspace/engine";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs";
import { Textarea } from "@workspace/ui/components/textarea";
import {
  BookOpen,
  CheckCircle2,
  Copy,
  Layers,
  Plug,
  RotateCcw,
  Terminal,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const CLAUDE_DESKTOP_SNIPPET = `{
  "mcpServers": {
    "slopdeath": {
      "command": "node",
      "args": ["C:/Projects/slopdeath/packages/mcp/dist/index.mjs"]
    }
  }
}`;

export function ReportsPage() {
  const { tracker, trackDocument, resetTracker, loadGenreSample } =
    useSlopdeathStore();

  const [docName, setDocName] = useState("");
  const [docBody, setDocBody] = useState("");

  const avoidanceList = getBoltzmannAvoidanceList(tracker);

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied.`);
    } catch {
      toast.error("Clipboard copy blocked.");
    }
  };

  const handleTrackSample = () => {
    if (!docBody.trim()) {
      toast.error("Paste document text to log into SlopTracker.");
      return;
    }
    const id = docName.trim() || `doc-${tracker.documentsProcessed + 1}`;
    const alerts = trackDocument(id, docBody);
    setDocName("");
    setDocBody("");
    if (alerts > 0) {
      toast.warning(`Tracked "${id}" — ${alerts} new collision/tic alert(s).`);
    } else {
      toast.success(`Tracked "${id}" cleanly.`);
    }
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] w-full min-w-0 overflow-y-auto overflow-x-hidden">
      <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5 p-4 pb-24 md:p-6 md:pb-8">
        <div className="rounded-xl border bg-card p-5 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <BookOpen className="size-5 text-primary" />
            <h1 className="font-bold text-xl tracking-tight">
              Genre Playbooks, SlopTracker &amp; Claude Desktop MCP Hub
            </h1>
          </div>
          <p className="mt-1 text-muted-foreground text-sm">
            All 6 operational genre playbooks from Section 5, cross-document
            SlopTracker collision prevention, and plug-and-play Claude Desktop /
            CLI / Agent Skill setup.
          </p>
        </div>

        <Tabs defaultValue="genres">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger className="truncate text-xs" value="genres">
              6 Genre Playbooks
            </TabsTrigger>
            <TabsTrigger className="truncate text-xs" value="tracker">
              SlopTracker ({tracker.documentsProcessed} docs)
            </TabsTrigger>
            <TabsTrigger className="truncate text-xs" value="integrations">
              Claude Desktop &amp; CLI
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: All 6 Genre Playbooks */}
          <TabsContent className="mt-4 space-y-4" value="genres">
            <div className="grid gap-4 lg:grid-cols-2">
              {GENRE_LIST.map((g) => (
                <Card key={g.id}>
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="text-base">{g.name}</CardTitle>
                      <Button
                        onClick={() => {
                          loadGenreSample(g.id);
                          toast.success(
                            `Loaded ${g.shortName} playbook & sample into Workbench.`
                          );
                        }}
                        size="sm"
                        variant="outline"
                      >
                        Load in Workbench
                      </Button>
                    </div>
                    <CardDescription>{g.tagline}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <div className="grid gap-2 rounded-lg border bg-muted/30 p-3">
                      <div>
                        <strong className="text-foreground">
                          Failure Mode:
                        </strong>{" "}
                        <span className="text-muted-foreground">
                          {g.primaryFailureMode}
                        </span>
                      </div>
                      <div>
                        <strong className="text-foreground">
                          Target Cadence:
                        </strong>{" "}
                        <span className="text-muted-foreground">
                          {g.targetCadence}
                        </span>
                      </div>
                      <div>
                        <strong className="text-foreground">
                          Layer 0 Input:
                        </strong>{" "}
                        <span className="text-muted-foreground">
                          {g.mandatoryHumanInput}
                        </span>
                      </div>
                      <div>
                        <strong className="text-foreground">
                          Dominant Risk:
                        </strong>{" "}
                        <span className="text-muted-foreground">
                          {g.dominantRiskVector}
                        </span>
                      </div>
                    </div>

                    <ul className="space-y-1">
                      {g.hardRules.map((r) => (
                        <li className="flex items-start gap-1.5" key={r}>
                          <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-primary" />
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-2.5">
                        <div className="mb-1 font-semibold text-destructive">
                          Slop Pattern
                        </div>
                        <p className="text-muted-foreground leading-relaxed">
                          {g.sampleBad}
                        </p>
                      </div>
                      <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-2.5">
                        <div className="mb-1 font-semibold text-emerald-700 dark:text-emerald-400">
                          Humanized Target
                        </div>
                        <p className="text-foreground/90 leading-relaxed">
                          {g.sampleGood}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* TAB 2: SlopTracker */}
          <TabsContent
            className="mt-4 grid gap-4 lg:grid-cols-2"
            value="tracker"
          >
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Layers className="size-4 text-primary" />
                  Track Document in Cross-Doc SlopTracker
                </CardTitle>
                <CardDescription>
                  Prevents the static-banlist Balloon Effect (arXiv:2611.01284)
                  and enforces unslop&apos;s 3-Document Replacement Tics Rule by
                  logging recurring names, hooks, metaphors, and substitute
                  phrases across pieces.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  onChange={(e) => setDocName(e.target.value)}
                  placeholder="Document ID / title (e.g., newsletter-issue-14)"
                  value={docName}
                />
                <Textarea
                  className="min-h-36 text-sm"
                  onChange={(e) => setDocBody(e.target.value)}
                  placeholder="Paste finished prose to scan and record into SlopTracker..."
                  value={docBody}
                />
                <div className="flex gap-2">
                  <Button onClick={handleTrackSample} size="sm">
                    Track Document
                  </Button>
                  <Button
                    onClick={() => {
                      resetTracker();
                      toast.info("SlopTracker ledger cleared.");
                    }}
                    size="sm"
                    variant="outline"
                  >
                    <RotateCcw className="size-3.5" />
                    Reset Ledger
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  Active Boltzmann Avoidance &amp; Collision Ledger
                </CardTitle>
                <CardDescription>
                  {tracker.documentsProcessed} document(s) tracked ·{" "}
                  {avoidanceList.length} active avoidance token(s) injected into
                  Prompt Packets automatically.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {tracker.entries.length === 0 ? (
                  <div className="rounded-lg border border-dashed p-6 text-center text-muted-foreground text-xs">
                    No recurring tokens logged yet. Log drafts from the
                    Workbench or paste a piece on the left to start tracking
                    cross-document collisions.
                  </div>
                ) : (
                  tracker.entries.slice(0, 20).map((entry) => (
                    <div
                      className={`flex items-center justify-between border-l-2 py-2 pr-2 pl-3 text-xs ${
                        entry.flagged
                          ? "border-l-destructive bg-destructive/5"
                          : "border-l-border bg-muted/20"
                      }`}
                      key={`${entry.kind}-${entry.key}`}
                    >
                      <div className="flex min-w-0 items-baseline gap-2">
                        <span className="truncate font-semibold">
                          {entry.key}
                        </span>
                        <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                          · {entry.kind}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-3 font-mono text-[11px]">
                        <span className="text-muted-foreground tabular-nums">
                          {entry.docIds.length} doc(s) · {entry.count}×
                        </span>
                        {entry.flagged ? (
                          <span className="font-semibold text-destructive uppercase tracking-wider">
                            RETIRE
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: Claude Desktop .mcpb, CLI & Portable Agent Skill */}
          <TabsContent
            className="mt-4 grid gap-4 lg:grid-cols-2"
            value="integrations"
          >
            <Card className="min-w-0">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Plug className="size-4 text-primary" />
                  Claude Desktop Plugin (.mcpb + MCP Server)
                </CardTitle>
                <CardDescription>
                  Exposes 9 native tools (<code>slopdeath_audit</code>,{" "}
                  <code>slopdeath_verify_fact_lock</code>,{" "}
                  <code>slopdeath_voice_forge_*</code>,{" "}
                  <code>slopdeath_slop_tracker</code>), 2 resources, and 2 slash
                  prompts inside Claude Desktop.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="space-y-1.5 rounded-lg border bg-muted/30 p-3">
                  <div className="font-semibold">
                    Option A — 1-Click Extension Bundle (.mcpb)
                  </div>
                  <ol className="list-decimal space-y-1 pl-4 text-muted-foreground">
                    <li>
                      Run <code>bun run mcp:pack</code> from the repo root.
                    </li>
                    <li>
                      Open{" "}
                      <strong>
                        Claude Desktop → Settings → Extensions → Advanced
                        Settings → Install Extension...
                      </strong>
                    </li>
                    <li>
                      Select <code>packages/mcp/release/slopdeath.mcpb</code>.
                    </li>
                  </ol>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">
                      Option B — Manual <code>claude_desktop_config.json</code>
                    </span>
                    <Button
                      onClick={() =>
                        handleCopy(
                          CLAUDE_DESKTOP_SNIPPET,
                          "claude_desktop_config.json snippet"
                        )
                      }
                      size="sm"
                      variant="ghost"
                    >
                      <Copy className="size-3.5" />
                      Copy
                    </Button>
                  </div>
                  <pre className="whitespace-pre-wrap break-all rounded-lg border bg-muted/40 p-3 font-mono text-[11px]">
                    {CLAUDE_DESKTOP_SNIPPET}
                  </pre>
                </div>
              </CardContent>
            </Card>

            <Card className="min-w-0">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Terminal className="size-4 text-primary" />
                  CLI, Portable Agent Skill &amp; Python gate.py
                </CardTitle>
                <CardDescription>
                  Use the exact same Six-Layer engine from your terminal, CI/CD
                  pipeline, Claude Code, Cursor, Codex, or Antigravity.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="space-y-1.5">
                  <div className="font-semibold">Bun CLI Commands</div>
                  <pre className="whitespace-pre-wrap break-all rounded-lg border bg-muted/40 p-3 font-mono text-[11px]">{`bun run cli audit draft.md --genre articles
bun run cli verify --orig orig.md --revised final.md
bun run cli forge --archetype field-engineer
bun run cli learn-edit --ai ai.md --human edited.md
bun run cli prompt draft.md --mode recreate`}</pre>
                </div>

                <div className="space-y-1.5">
                  <div className="font-semibold">
                    Portable Agent Skill (<code>skills/slopdeath/</code>) &amp;
                    Python CI Gate
                  </div>
                  <pre className="whitespace-pre-wrap break-all rounded-lg border bg-muted/40 p-3 font-mono text-[11px]">{`python skills/slopdeath/scripts/gate.py audit draft.md --sarif
python skills/slopdeath/scripts/gate.py verify --orig orig.md --revised final.md`}</pre>
                  <p className="text-muted-foreground">
                    Drop <code>skills/slopdeath/</code> into any
                    agentskills.io-compatible agent for full 6-genre routing,
                    Cold-Start Voice Forge, and deterministic Fact-Lock
                    verification with zero external Python dependencies.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
