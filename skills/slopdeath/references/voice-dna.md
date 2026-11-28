# Voice DNA Profile — Starter Template & Cold-Start Forge Guide

> Status: **cold-start** (Edit directly, run `slopdeath forge` in the Workbench/CLI, or ask your agent to run `calibrate`.)

## How to Calibrate Without an Existing Writing Corpus (Cold-Start Voice Forge)

If you don't have 10–18 finished articles yet, build your initial Voice DNA in 3 minutes:

1. **Blind A/B Taste Test (Zero Writing Needed):** Have your agent show you 6–8 short A/B rewrites on everyday scenarios (claim-first vs. evidence-first, conversational vs. formal, staccato vs. flowing, sharp vs. diplomatic, dry wit vs. straight, em-dash pacing vs. periods, prose vs. compact bullets, hard stop vs. warm close). Pick whichever sounds closer to how you want to come across.
2. **4 Micro-Prompts (Optional, High Signal):** Answer 2–4 off-the-cuff prompts as if texting a sharp friend (a 60-second rant about a tool you hate, pushing back on a rushed Friday launch, explaining a lesson you learned the hard way, a 3-sentence spoken intro hook). Don't polish them—casual raw notes reveal your real sentence lengths, contractions, and openers.
3. **Evolve From Real Edits:** Every time you tweak an AI draft before publishing, run `learn-edit` (in the Slopdeath app, CLI, or MCP server) so the diff automatically updates your sliders and behavioral rules.

## 1. Behavioral Hypotheses (HyPerAlign Rules)

Replace or refine these executable rules as your voice sharpens (never use vague adjectives like "engaging" or "authentic"):

- Lead with the verdict or concrete failure mode in sentence one, then anchor with one verifiable number.
- Alternate short 4–8 word verdict sentences beside 18–28 word explanations (target burstiness CV 0.45–0.65).
- Prefer plain Germanic verbs (*is, has, broke, cut, built*) over Latinate inflation (*serves as, utilizes, facilitates*).
- Take an explicit stance on tradeoffs instead of synthetic "both sides" balance.
- Guardrail: Personal voice never authorizes invented anecdotes, altered facts, or metronomic cadence.

## 2. Trait Calibration (1–10)

| Dimension | Target | Notes |
| --- | --- | --- |
| Argument Direction | Claim-First | Switch to Evidence-First for research/postmortems |
| Directness | 8/10 | Zero throat-clearing or roadmap intros |
| Formality | 4/10 | Plainspoken; raises automatically in academic/exec venues |
| Rhythm Punch (Burstiness) | 7/10 | Target CV 0.45–0.65 |
| Skepticism / Stance | 7/10 | Call out unanchored claims directly |
| Warmth | 5/10 | Grounded warmth only; zero scripted empathy |
| Dry Humor / Asides | 5/10 | Occasional parenthetical irony permitted |
| Contractions | 8/10 | Use natural contractions (*don't, it's, we're*) |
| Em-Dash Tolerance | 5/10 | Raise to ≥6 to override generic em-dash bans |
| Bullet Tolerance | 4/10 | Raise to ≥7 for operational updates |

## 3. Quantitative Stylometric Fingerprint (JSON)

```json
{
  "sampleCount": 0,
  "totalWords": 0,
  "meanSentenceLength": 15.0,
  "burstinessCv": 0.52,
  "meanWordLength": 4.85,
  "oneSentenceParagraphRate": 22.0,
  "contractionRate": 1.6,
  "commaPer100": 5.2,
  "emDashPer1k": 3.0,
  "semicolonPer1k": 0.5,
  "colonPer1k": 2.0,
  "exclamationPer1k": 0.5,
  "topOpeners": ["the", "we", "if", "but", "it"]
}
```

## 4. Conflict-Resolution Overrides

List any generic anti-slop rule that clashes with your real habits so `gate.py` and the agent drop that ban:

- `voice-em-dash-cluster`: inactive (set to `active` if em dashes are a genuine personal habit)
- `voice-compact-bullets`: inactive
- `voice-formal-no-contractions`: inactive
