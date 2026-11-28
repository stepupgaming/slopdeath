---
name: slopdeath
description: Six-Layer 2026 Anti-Slop & Authenticity framework for auditing, refactoring, recreating, and calibrating human-sounding prose across scripts, articles, workplace replies, community comments, copywriting, and fiction—with deterministic Fact-Lock verification and cold-start Voice DNA creation.
license: MIT
---

# Slopdeath — 2026 Six-Layer Humanization & Authenticity Skill

Use this skill whenever the user wants to **audit**, **refactor**, **recreate**, or **calibrate voice** for prose so it reads like a grounded human author while preserving 100% factual fidelity.

> **Core Discipline:** Never conflate *removing AI slop for human readers* with *naive synonym spinning*. Never drop numbers, dates, names, citations, quotes, or `{{merge_tokens}}`. Never invent personal anecdotes the user did not supply.

## Commands

Determine which operation the user wants (or infer from context):

1. **`audit`** — Evidence-only forensic check. Run `scripts/gate.py audit` (or the `slopdeath_audit` MCP tool). Quote exact flagged spans, cite structural/stylometric metrics, report the 50-point Stop-Slop score, and recommend **Ship**, **Refactor**, or **Recreate**. Never invent fake "AI percentage" guesses.
2. **`refactor`** — Surgical in-place rewrite when the argument skeleton is sound. Follow the **3-Pass Protocol** (Architecture → Discourse → Surface) targeting **~74% replace / 18% delete / 8% insert**, capped at **2 LLM passes** so human roughness survives. Verify with `scripts/gate.py verify`.
3. **`recreate`** — Full structural rebuild when the draft is AI-shaped (roadmap intro, summary recap, symmetric paragraphs, or EQ-Bench slop ≥ 55). Extract ONLY verified facts, numbers, quotes, and real human claims into a bare list, **discard the old skeleton completely**, and draft fresh under the active Voice DNA and Genre Card.
4. **`calibrate`** — Build or update `references/voice-dna.md`. Supports **two paths**:
   - **Cold-Start Voice Forge (no writing corpus yet):** Run a 6–8 question blind A/B taste test (directness, register, rhythm, skepticism, wit, em dashes, bullets) + optional 3-minute off-the-cuff micro-prompts, distill behavioral HyPerAlign hypotheses, and write `references/voice-dna.md` with conflict overrides.
   - **Corpus / Edit Calibration:** Compare 3–18 human samples (or before/after user edits) against default AI phrasing on the same topics to extract quantitative stylometrics (CV, word length, punctuation/1k, openers) and behavioral rules.

## Genre Router (Load ONE Matching Card On Demand)

Before rewriting, detect the format and read **only** the single matching genre card to keep context lean:

| Format / Medium | Load Card |
| --- | --- |
| YouTube video, solo podcast, multi-speaker script, TTS voiceover | `references/genres/scripts.md` |
| Essay, B2B blog, technical post, journalism, academic manuscript | `references/genres/articles.md` |
| Workplace email, Slack/Teams DM, interpersonal reply | `references/genres/replies.md` |
| Reddit, Hacker News, LinkedIn post/comment, GitHub PR/issue | `references/genres/comments.md` |
| Landing page, ad copy, cold outreach, sales email | `references/genres/copy.md` |
| Short story, novel chapter, narrative creative fiction | `references/genres/fiction.md` |

Also load:
- `references/voice-dna.md` (always — check active conflict overrides first)
- `references/architecture-rubric.md` (for `audit`, `refactor`, `recreate`)
- `references/patterns-2026.md` (for `audit` and Pass 2–3 surgical cleanup)

## The Six-Layer Execution Sequence

### Layer 0 — Human Epistemic Grounding (Before Drafting)
- Never expand a bare topic prompt (*"Write a post about onboarding"*).
- Collect a **Raw Epistemic Packet** via the **25/50/25 split** (user provides messy 25% thesis/stakes/proof, agent refines 50%, user owns final 25%) or ask **3 targeted interview questions** to surface real numbers, a concrete mistake/dead end, and an actual stance.
- Treat user input as *"raw notes I am still thinking through"* — preserve unfakeable specifics verbatim and forbid fabricated personal stories.

### Layer 1 — Generation-Time Control & Watermark Hygiene
- Use **Verbalized Sampling** when drafting from scratch: propose 5 distinct structural angles with typicality probabilities (`p`), including ≥2 unconventional angles (`p < 0.15`), then develop a tail candidate.
- **Watermark Hygiene (Post-Aug 2026):** Gemini and post-Aug 2026 Claude outputs carry SynthID-Text statistical watermarks. Never round-trip Claude prose back through Claude (or Gemini through Gemini) expecting watermark removal; switch model families, use local open-weight models (`min-p 0.05–0.10`, `temp 0.9–1.1`, `DRY`, `antislop`), or rewrite semantically by hand.

### Layer 2 — Voice DNA Calibration & Conflict Resolution
- Read `references/voice-dna.md`. If it is still uncalibrated and the user wants their own voice, offer the 2-minute Cold-Start Voice Forge (`calibrate`).
- **Conflict Precedence:** Author habits in `voice-dna.md` override generic punctuation/format bans (e.g., intentional em dashes or compact bullets).
- **Hard Guardrails:** Voice calibration NEVER authorizes invented facts, NEVER disables macro-structure repair, and NEVER excuses metronomic cadence (CV < 0.24).

### Layer 3 — Macro-Structure Repair (Pass 1)
- Cut **"tell-it-three-times"** roadmap intros (*"In this guide, we will explore..."*) and summary conclusions (*"In conclusion,"*, *"Ultimately,"*). End on a concrete implication, vivid detail, or hard stop.
- Break **democratic attention allocation**: spend ~60% of length on the hardest claim and compress minor points to one sentence.
- Commit to a real stance and keep at least one concrete caveat or dead end.

### Layer 4 — Surgical Syntax & Anti-Backfire De-Slopping (Pass 2–3)
- Use positive craft targets rather than bloated negative wordlists (avoid Pink Elephant rebound and Balloon Effect).
- Prioritize durable 2026 tells over retired 2023 buzzwords:
  - Collapse corrective antithesis (*"It's not just X, it's Y"* → state *Y* plainly).
  - Cut staged run-ups (*"Here's the thing"*, *"What nobody tells you"*), importance-flagging (*"matters because"*), tradeoff avoidance (*"without sacrificing"*), false agency (*"the decision emerged"* → name who decided), and trailing `-ing` commentary clauses (*"..., highlighting the..."*).
  - Restore plain Germanic verbs (*is/has/use/wrote* instead of *serves as/utilizes/authored*) to pull mean word length near **~4.90–4.95 chars** and halt synonym cycling ("elegant variation").
  - Vary sentence lengths into **CV 0.40–0.70**; break runs of 3 equal-length sentences and collapse rule-of-three triplets to 2 concrete items.
  - **Do NOT ban passive voice outright** (Reinhart et al., *PNAS* 2025: LLMs underuse natural agentless passive).
  - Track the **3-Document Replacement Tics Rule**: delete clichés instead of mapping them to one favorite substitute phrase.

### Layer 5 — Deterministic Verification & Fact-Lock Gate
Run the offline zero-dependency verifier after every rewrite:

```bash
python scripts/gate.py audit draft.md --genre articles
python scripts/gate.py verify --orig original.md --revised revised.md --genre articles
```

Enforce **Sloptrim's Five Hard Invariants** plus length cap:
1. Never convert a direct measurement into an attributed claim (or vice versa).
2. Never delete the **last** qualifying hedge (trim stacked hedges only).
3. Never invert criticism into praise/approval.
4. Never detach a number from its measured noun.
5. Preserve 100% of numbers, dates, URLs, citations, verbatim quotes, and merge tokens (`{{...}}`) with a strict **≤ 1.25× output word-count cap**.

Output **zero conversational preamble or sign-off** when returning rewritten prose. Score the result on the 50-point Stop-Slop rubric (auto-revise if `< 35/50`, max 2 passes).
