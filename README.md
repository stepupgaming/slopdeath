![Slopdeath — Stop shipping text that reads like ChatGPT.](apps/web/public/github-social-preview.png)

# Slopdeath

**The 2026 Six-Layer Humanization, Fact-Lock & Cold-Start Voice Forge Platform** — built on Catalyzer (**Tauri v2 × Next.js 16 × Bun**) with a shared TypeScript core engine, CLI, Claude Desktop MCP plugin (`.mcpb`), and portable Agent Skill (`SKILL.md` + zero-dependency `gate.py`).

## What's Inside

| Path | Description |
| --- | --- |
| `packages/engine` | Shared TypeScript core: late-2026 pattern scanner (Tier 1A/1B/2/3 + hard defects), EQ-Bench Slop Score (60/25/15), stylometrics (CV burstiness, word length, trailing `-ing`, triplets, MTLD), 5-invariant Fact-Lock verifier, all 6 genre playbooks, Cold-Start Voice Forge (A/B taste tests, sliders, micro-prompts, edit-delta learning, conflict resolver), cross-doc SlopTracker, multi-pass prompt builder, and hybrid BYO-key/local Best-of-N LLM runner with SynthID watermark hygiene warnings. |
| `apps/web` & `apps/native` + `packages/core` | Cross-platform **Slopdeath Workbench** (Next.js Web + Tauri v2 Desktop): 6-Layer Editor (`/home`), Cold-Start Voice Forge (`/dashboard/overview`), Deep Audit & Gate Inspector (`/dashboard/analytics`), Playbooks / SlopTracker / MCP Hub (`/dashboard/reports`), and Hybrid LLM + Tier 3 Sampler Settings (`/settings`). |
| `packages/cli` | Terminal CLI (`bun run cli ...`) for `audit`, `verify`, `lock`, `prompt`, `forge`, `learn-edit`, `tracker`, and `genres`. |
| `packages/mcp` | Stdio MCP server (`@modelcontextprotocol/sdk`) exposing 9 tools, 2 resources, and 2 slash prompts, plus 1-click **Claude Desktop `.mcpb` bundle** (`packages/mcp/release/slopdeath.mcpb`). |
| `skills/slopdeath` | Standalone `agentskills.io` / Claude Code / Codex / Cursor / Antigravity skill (`SKILL.md`, `references/voice-dna.md`, `architecture-rubric.md`, `patterns-2026.md`, all 6 `references/genres/*.md`, and zero-dependency Python stdlib `scripts/gate.py`). |

## Quick Start (Bun)

```bash
bun install

# Start Next.js Web Workbench (http://localhost:3000)
bun run web dev

# Start Tauri v2 Desktop Workbench
bun run tauri dev

# Run test suite (engine + CLI + MCP)
bun test

# Build & pack Claude Desktop .mcpb extension
bun run mcp:pack
```

## CLI & CI Gate Usage

```bash
# Audit prose (exit 1 on hard defects)
bun run cli audit draft.md --genre articles
python skills/slopdeath/scripts/gate.py audit draft.md --genre articles --sarif

# Verify 100% Fact-Lock + 5 Sloptrim invariants + <=1.25x word cap
bun run cli verify --orig original.md --revised final.md
python skills/slopdeath/scripts/gate.py verify --orig original.md --revised final.md

# Forge a cold-start Voice DNA from scratch
bun run cli forge --archetype field-engineer --pick tt-opening-direction=A,tt-punctuation-emdash=A
```

## Claude Desktop Installation

1. Run `bun run mcp:pack` to generate `packages/mcp/release/slopdeath.mcpb`.
2. In Claude Desktop, go to **Settings → Extensions → Advanced Settings → Install Extension...** and select `slopdeath.mcpb`.
3. Or add `packages/mcp/dist/index.mjs` directly to `claude_desktop_config.json`.
